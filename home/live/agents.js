// ============================================================
// Agents: the robots really move.
//
// The arms are cut out of the picture (3-arms.webp) and laid over the empty
// workshop (3-plate.webp). Each is a two-link arm: say where the tool should
// be, and inverse kinematics finds the two joint angles. The yellow arm works
// through one agent run: it does a step itself, or sends the step to a black
// arm (a tool call), waits for the result, and checks it.
// ============================================================
import { AT, JOB, RESULT, WARM, bind, buffer, clamp, createGlows, createLines, createPatch, image, mix, program, rand, smooth, texture } from './gl.js';

// where each arm is cut from, where it sits in 3-arms.webp; its shoulder, elbow and tool in the picture
const ARMS = [
  { at: [1208, 131, 1298, 203], uv: [412, 360], s: [1286, 160], e: [1256, 138], t: [1229, 182] },
  { at: [1344, 119, 1454, 224], uv: [300, 360], s: [1441, 166], e: [1397, 131], t: [1358, 200], lamp: [1364, 197] },
  { at: [1195, 210, 1358, 297], uv: [135, 360], s: [1342, 262], e: [1270, 226], t: [1205, 292], lamp: [1206, 340] },
  { at: [1242, 281, 1398, 433], uv: [238, 0], s: [1379, 334], e: [1318, 302], t: [1284, 404], lamp: [1284, 414] },
  { at: [1403, 250, 1536, 395], uv: [0, 360], s: [1548, 296], e: [1508, 268], t: [1420, 386], lamp: [1420, 420] },
  { at: [1300, 495, 1536, 853], uv: [0, 0], s: [1501, 538], e: [1365, 666], t: [1313, 828], lead: true },
];
const LEAD = 5, WORKERS = [3, 4, 2, 1], SPOTS = [[0, 0], [15, 3], [-13, 2], [4, -5], [24, 6]];   // places on the gear, from where the tool rests
const COLS = 16, ROWS = 24;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = (a) => Math.hypot(a[0], a[1]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };

function solve(arm, target) {          // the two joint angles that put the tool on the target, as turns from the pose in the picture
  const { s, e, t } = arm, l1 = len(sub(e, s)), l2 = len(sub(t, e)), d = sub(target, s), r = clamp(len(d), Math.abs(l1 - l2) + 1, l1 + l2 - 0.5);
  const bend = Math.sign((e[0] - s[0]) * (t[1] - s[1]) - (e[1] - s[1]) * (t[0] - s[0])) || 1;
  const a1 = Math.atan2(d[1], d[0]) - bend * Math.acos(clamp((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r), -1, 1));
  const elbow = [s[0] + Math.cos(a1) * l1, s[1] + Math.sin(a1) * l1], a2 = Math.atan2(target[1] - elbow[1], target[0] - elbow[0]);
  return { a: a1 - Math.atan2(e[1] - s[1], e[0] - s[0]), b: a2 - Math.atan2(t[1] - e[1], t[0] - e[0]), elbow };
}

export default async function agents(gl, picture, tell) {
  const [plate, cut] = await Promise.all(['3-plate.webp', '3-arms.webp'].map(image));
  const patch = createPatch(gl, texture(gl, plate), [1120, 100, 1536, 880]), atlas = texture(gl, cut, { premultiply: true }), size = [cut.naturalWidth, cut.naturalHeight];
  const glows = createGlows(gl, 420, { picture }), lines = createLines(gl, 160);
  const prog = program(gl, `
    in vec2 aGrid; uniform vec4 uRect; uniform vec4 uCut; uniform vec2 uS, uE, uTo, uNs, uNe, uTurn; uniform float uSoft; out vec2 vUv; ${AT}
    vec2 spin(vec2 v, float a) { return vec2(cos(a) * v.x - sin(a) * v.y, sin(a) * v.x + cos(a) * v.y); }
    void main() {
      vec2 p = mix(uRect.xy, uRect.zw, aGrid); vUv = mix(uCut.xy, uCut.zw, aGrid);
      float arm = smoothstep(-uSoft, uSoft, dot(p - uS, uNs)), hand = smoothstep(-uSoft, uSoft, dot(p - uE, uNe));      // which link it belongs to
      vec2 a = uS + spin(p - uS, uTurn.x), b = uTo + spin(p - uE, uTurn.y);
      gl_Position = at(mix(p, mix(a, b, hand), arm));
    }`, 'uniform sampler2D uTex; in vec2 vUv; out vec4 o; void main() { o = texture(uTex, vUv); }');
  const grid = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) grid.push((x + i) / COLS, (y + j) / ROWS);
  const mesh = buffer(gl, prog, [['aGrid', 2]], { data: new Float32Array(grid) });

  const arms = ARMS.map((a, i) => {
    const back = unit(sub(a.s, a.e)), on = unit(sub(a.t, a.e)), ne = unit([on[0] - back[0], on[1] - back[1]]), out = unit(sub(a.e, a.s)), ns = unit([out[0] - 0.1, out[1] - 1]);
    return { ...a, ne, ns, tool: [...a.t], want: [...a.t], pose: solve(a, a.t), busy: 0, heat: 0, seed: i * 1.7 };
  });
  const lead = arms[LEAD];
  let t = 0, sparks = [], calls = [], plan = { kind: 'work', until: 1.6, spot: 0 }, said = 'working', step = 1, flash = 0, turn = 0, order = 0;

  const spray = (from, count, hue, force = 1) => { for (let i = 0; i < count && sparks.length < 260; i++) { const a = rand(-2.9, -0.25), v = rand(60, 330) * force; sparks.push({ x: from[0] + rand(-2, 2), y: from[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.25, 0.95), age: 0, hue, floor: from[1] + rand(12, 74) }); } };

  function next() {
    step += 1; turn += 1;
    if (turn % 3 === 2) { const w = WORKERS[order++ % WORKERS.length]; calls.push({ worker: w, at: 0, stage: 'go' }); tell('call'); plan = { kind: 'wait', until: Infinity, spot: plan.spot }; said = 'calling a tool'; } else if (turn % 3 === 0) { plan = { kind: 'check', until: t + 1.5, spot: 0 }; said = 'checking the result'; } else { plan = { kind: 'work', until: t + rand(1.5, 2.3), spot: (plan.spot + 1 + Math.floor(rand(3))) % SPOTS.length }; said = 'working'; }
  }

  return {
    step(dt) {
      t += dt;
      const [sx, sy] = SPOTS[plan.spot], rest = lead.t;
      if (plan.kind === 'work') lead.want = [rest[0] + sx + 1.6 * Math.sin(t * 31), rest[1] + sy + 1.2 * Math.sin(t * 43)];
      else if (plan.kind === 'wait') lead.want = [rest[0] + 34, rest[1] - 62 + 4 * Math.sin(t * 1.8)];
      else lead.want = [rest[0] + 6 + 34 * Math.sin((plan.until - t) * 4.2), rest[1] - 24];
      if (t > plan.until) next();

      for (const c of calls) {                                    // a tool call: out to a black arm, its work, and back
        c.at += dt; const w = arms[c.worker];
        if (c.stage === 'go' && c.at > 0.75) { c.stage = 'do'; c.at = 0; w.busy = 1; } else if (c.stage === 'do' && c.at > 1.7) { c.stage = 'back'; c.at = 0; w.busy = 0; } else if (c.stage === 'back' && c.at > 0.75) { c.stage = 'done'; plan.until = 0; tell('back'); }
      }
      calls = calls.filter((c) => c.stage !== 'done');

      arms.forEach((a, i) => {
        if (i !== LEAD) {
          const reach = len(sub(a.t, a.s)) / 125, k = a.busy ? 1 : 0.4, h = a.busy ? 9 : 1.1;
          a.want = [a.t[0] + reach * k * 15 * Math.sin(t * h * 0.5 + a.seed), a.t[1] - reach * k * 12 * (1 + Math.sin(t * h + a.seed * 2)) * 0.8];
        }
        const quick = i === LEAD ? 9 : 6;
        a.tool = [mix(a.tool[0], a.want[0], Math.min(1, dt * quick)), mix(a.tool[1], a.want[1], Math.min(1, dt * quick))];
        a.pose = solve(a, a.tool); a.heat += (a.busy - a.heat) * Math.min(1, dt * 6);
      });
      const down = plan.kind === 'work' && len(sub(lead.tool, lead.want)) < 7;
      if (down && Math.random() < dt * 62) spray(lead.tool, 1 + Math.floor(rand(4)), WARM);
      flash += ((down ? rand(0.55, 1.35) : 0) - flash) * Math.min(1, dt * 26);
      sparks = sparks.filter((p) => { p.age += dt; p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > p.floor && p.vy > 0) { p.vy *= -0.38; p.vx *= 0.6; p.y = p.floor; } return p.age < p.life; });
    },
    poke() { spray(lead.tool, 90, WARM, 1.35); flash = 2.2; tell('sparks'); },
    status: () => `Simulated agent run, step ${step}: ${said}`,
    paint() {
      patch.draw();
      const u = prog.use(); bind(gl, u, { uTex: atlas }); gl.bindVertexArray(mesh.vao);
      for (const a of arms) {
        const [x0, y0, x1, y1] = a.at, [cx, cy] = a.uv;
        gl.uniform4f(u.uRect, x0, y0, x1, y1); gl.uniform4f(u.uCut, (cx + 0.5) / size[0], (cy + 0.5) / size[1], (cx + x1 - x0 - 0.5) / size[0], (cy + y1 - y0 - 0.5) / size[1]);
        gl.uniform2f(u.uS, ...a.s); gl.uniform2f(u.uE, ...a.e); gl.uniform2f(u.uTo, ...a.pose.elbow); gl.uniform2f(u.uNs, ...a.ns); gl.uniform2f(u.uNe, ...a.ne);
        gl.uniform2f(u.uTurn, a.pose.a, a.pose.b); gl.uniform1f(u.uSoft, a.lead ? 20 : 9);
        gl.drawArrays(gl.TRIANGLES, 0, grid.length / 2);
      }
    },
    light() {
      const [x, y] = lead.tool;
      glows.add(x, y, 13, [1, 0.86, 0.62], flash * 1.5); glows.add(x, y, 70, WARM, flash * 0.5); glows.add(x, y + 8, 120, WARM, flash * 0.55, { ry: 44, lit: 1 });
      for (const p of sparks) { const k = 1 - p.age / p.life, s = 0.018; lines.add(p.x, p.y, p.x - p.vx * s, p.y - p.vy * s, 0.85, [1, 0.45 + 0.4 * k, 0.12 + 0.4 * k * k], 1.35 * k, { cover: 0 }); }
      // the lead's joints carry a little light: blue while it waits, cyan while it checks
      const calm = plan.kind === 'work' ? 0.12 : 0.55 + 0.25 * Math.sin(t * 6), hue = plan.kind === 'check' ? RESULT : JOB;
      glows.add(lead.pose.elbow[0], lead.pose.elbow[1], 34, hue, calm * 0.34); glows.add(mix(lead.pose.elbow[0], x, 0.8), mix(lead.pose.elbow[1], y, 0.8), 30, hue, calm * 0.75);
      if (plan.kind === 'check') lines.add(x - 40, 812 + 14 * Math.sin(t * 5), x + 52, 812 + 14 * Math.sin(t * 5), 1.1, RESULT, 0.9, { cover: 0 });
      arms.forEach((a) => { if (a.heat > 0.02) { const [lx, ly] = a.lamp || a.t; glows.add(a.tool[0], a.tool[1], 26, JOB, a.heat * 0.9); glows.add(lx, ly, 62, JOB, a.heat * (0.8 + 0.3 * Math.sin(t * 22)), { ry: 26, lit: 0.6 }); glows.add(a.tool[0], a.tool[1], 7, RESULT, a.heat * 1.4); } });
      for (const c of calls) {                                     // the message, on an arc between the two arms
        if (c.stage === 'do') continue;
        const w = arms[c.worker], a = [lead.pose.elbow[0], lead.pose.elbow[1] - 24], b = w.tool, m = [Math.min(a[0], b[0]) - 34, (a[1] + b[1]) / 2 - 30], back = c.stage === 'back', p = c.at / 0.75;
        const on = (q) => { const k = clamp(back ? 1 - q : q), i = 1 - k; return [i * i * a[0] + 2 * i * k * m[0] + k * k * b[0], i * i * a[1] + 2 * i * k * m[1] + k * k * b[1]]; };
        for (let i = 0; i < 22; i++) { const q0 = p - (i + 1) * 0.022, q1 = p - i * 0.022; if (q1 > 0 && q0 < 1) lines.add(...on(q0), ...on(q1), 1.9 - i * 0.05, back ? RESULT : JOB, 1.5 * (1 - i / 22) ** 1.4, { cover: 0.2 }); }
        glows.add(...on(Math.min(1, p)), 15, back ? RESULT : [0.35, 0.65, 1], 1.5);
      }
      glows.draw(); lines.draw();
    },
  };
}
