// ============================================================
// The academy: the network drawn on the glass is a real one.
//
// Four inputs, two hidden layers of three, one output: the drawing, with the
// node under his hand. It starts with random weights and learns, here in the
// page, to say whether its last two inputs differ. A line is as bright as the
// signal its weight carries. Blue is the answer being worked out; the warm
// light going back is the correction. When it has learnt, it starts again.
// ============================================================
import { JOB, RESULT, WARM, createGlows, createLines, image, smooth, texture } from './gl.js';

const NODES = [                                                 // each node's middle in the picture
  [[1179, 139], [1178, 234], [1177, 326], [1178, 423]],
  [[1279, 201], [1279, 300], [1281, 397]],
  [[1376, 199], [1379, 295], [1377, 392]],
  [[1474, 290]],
];
// every line as it is drawn: layer, from, to, and its two ends (and where it bends). These are all the connections it has.
const LINES = [
  [0,0,0,1195.5,141.3,1258.5,198.7], [0,0,1,1194.8,138.4,1259.2,296.1], [0,1,0,1198.9,232.3,1262.1,207.7], [0,1,2,1197.3,239,1266,380,1235.5,293], [0,2,0,1193.1,324.8,1262.9,216.2],
  [0,2,1,1193.9,325.4,1262.1,305.6], [0,2,2,1193.4,326.4,1264.6,395.1], [0,3,0,1197.6,418.1,1263.4,216.9], [0,3,1,1198.1,421.3,1262.9,318.2], [0,3,2,1194.9,422.9,1264.1,402.1],
  [1,0,0,1296,201,1359,201], [1,0,1,1295.3,207.1,1362.7,289.9], [1,1,0,1295.2,293.4,1359.8,204.6], [1,1,1,1300,299.9,1362,297.1], [1,1,2,1295.3,303,1360.7,378.5],
  [1,2,0,1296.7,395.1,1360.3,212.9], [1,2,1,1297.2,395.4,1362.8,307.1], [2,0,0,1392.3,203,1457.7,282], [2,1,0,1396,293.9,1457,291.1], [2,2,0,1397.1,400.3,1457.9,310.7],
];
const RX = 19, RY = 29, CYCLE = 1.9;

function createNet() {
  const sizes = NODES.map((l) => l.length), has = (l, k, j) => LINES.some((e) => e[0] === l && e[1] === k && e[2] === j), w = [], b = [], vw = [], vb = [];
  for (let l = 0; l < 3; l++) { w.push(Array.from({ length: sizes[l + 1] }, (_, j) => Array.from({ length: sizes[l] }, (_, k) => (has(l, k, j) ? (Math.random() * 2 - 1) * 1.1 : 0)))); b.push(Array(sizes[l + 1]).fill(0)); vw.push(w[l].map((r) => r.map(() => 0))); vb.push(b[l].map(() => 0)); }
  const all = Array.from({ length: 16 }, (_, i) => { const x = [0, 1, 2, 3].map((k) => ((i >> k) & 1 ? 1 : -1)); return { x, y: x[2] !== x[3] ? 1 : 0 }; });
  const forward = (x) => { const a = [x]; for (let l = 0; l < 3; l++) a.push(w[l].map((row, j) => { const z = row.reduce((s, v, k) => s + v * a[l][k], b[l][j]); return l < 2 ? Math.tanh(z) : 1 / (1 + Math.exp(-z)); })); return a; };
  const net = {
    step: 0, error: 0.5, w, all, forward,
    back(a, y) { const d = [null, null, null, [a[3][0] - y]]; for (let l = 2; l > 0; l--) d[l] = a[l].map((v, k) => (1 - v * v) * w[l].reduce((s, row, j) => s + row[k] * d[l + 1][j], 0)); return d; },
    train() {                                                  // one step of gradient descent on all sixteen examples
      const gw = w.map((m) => m.map((r) => r.map(() => 0))), gb = b.map((r) => r.map(() => 0)); let e = 0;
      for (const { x, y } of all) { const a = forward(x), d = net.back(a, y); e += (a[3][0] - y) ** 2 / 16; for (let l = 0; l < 3; l++) d[l + 1].forEach((dj, j) => { gb[l][j] += dj / 16; a[l].forEach((v, k) => { gw[l][j][k] += dj * v / 16; }); }); }
      for (let l = 0; l < 3; l++) w[l].forEach((row, j) => { vb[l][j] = 0.9 * vb[l][j] - 0.02 * gb[l][j]; b[l][j] += vb[l][j]; row.forEach((_, k) => { vw[l][j][k] = 0.9 * vw[l][j][k] - 0.02 * gw[l][j][k]; if (has(l, k, j)) row[k] += vw[l][j][k]; }); });
      net.step += 1; net.error = e;
    },
  };
  return net;
}

export default async function academy(gl, picture, tell) {
  const mask = texture(gl, await image('4-person.webp')), glows = createGlows(gl, 120, { mask, picture }), lines = createLines(gl, 260, { mask });
  let net = createNet(), at = 0, shown = null, owed = 0, rest = 0, t = 0;
  const ask = () => { const { x, y } = net.all[Math.floor(Math.random() * 16)], a = net.forward(x); shown = { a, y, d: net.back(a, y), w: net.w.map((m) => m.map((r) => [...r])) }; };
  ask();
  const edges = LINES.map(([l, k, j, ax, ay, bx, by, mx = (ax + bx) / 2, my = (ay + by) / 2]) => ({ l, k, j, a: [ax, ay], b: [bx, by], m: [mx, my] }));
  const wave = (x) => Math.exp(-x * x);
  return {
    step(dt) {
      const before = at, busy = rest === 0;
      t += dt; at += dt;
      if (net.error > 0.004 && net.step < 1500) { owed += dt * 15; while (owed >= 1) { owed -= 1; net.train(); } } else rest += dt;
      if (before < 0.85 && at >= 0.85) tell('answer', 1 - Math.abs(shown.a[3][0] - shown.y));     // the signal reaches the last node
      if (busy && rest > 0 && net.error <= 0.004) tell('learnt');
      if (rest > 7) { rest = 0; net = createNet(); at = CYCLE; }
      if (at >= CYCLE) { at %= CYCLE; ask(); }
    },
    poke() { net = createNet(); rest = 0; ask(); at = 0; },
    status: () => (rest > 0 && net.error > 0.004 ? 'Those weights got stuck. Starting again with new ones' : rest > 0 ? `Learnt it in ${net.step.toLocaleString('en-US')} steps, in your browser. Starting again soon` : `Really training, in your browser: step ${net.step.toLocaleString('en-US')}, error ${net.error.toFixed(3)}`),
    light() {
      const go = at / 0.9 * 3.4 - 0.2, back = 3.3 - (at - 0.95) / 0.75 * 3.6, blame = Math.min(1, Math.abs(shown.a[3][0] - shown.y) * 2.2);
      for (const { l, k, j, a, b, m: bend } of edges) {
        const w = shown.w[l][j][k], signal = Math.min(1, Math.abs(w * shown.a[l][k]) * 0.75), strength = Math.min(1, Math.abs(w) * 0.42), hue = w > 0 ? RESULT : JOB;
        for (const [c, d] of [[a, bend], [bend, b]]) lines.add(...c, ...d, 2.3, hue, 0.12 + 0.34 * strength, { over: 1, cover: 0.86 });      // the drawn line, dimmed to its weight
        for (let i = 0; i < 6; i++) {                             // the signal, then the correction, as light moving along the line
          const u0 = i / 6, u1 = (i + 1) / 6, m = l + (u0 + u1) / 2, p = (q) => { const [c, d, f] = q < 0.5 ? [a, bend, q * 2] : [bend, b, q * 2 - 1]; return [c[0] + (d[0] - c[0]) * f, c[1] + (d[1] - c[1]) * f]; };
          const f = wave((m - go) * 2.6) * (0.25 + signal) * 1.9, r = at > 0.9 ? wave((m - back) * 2.4) * blame * (0.3 + Math.min(1, Math.abs(shown.d[l + 1][j]) * 3)) * 1.7 : 0;
          if (f > 0.03) lines.add(...p(u0), ...p(u1), 2.1, hue, f, { over: 1, cover: 0.4 });
          if (r > 0.03) lines.add(...p(u0), ...p(u1), 2.1, WARM, r, { over: 1, cover: 0.5 });
        }
      }
      NODES.forEach((list, l) => list.forEach(([x, y], k) => {
        const v = shown.a[l][k], reached = smooth(l - 0.35, l + 0.15, go), level = (l === 3 ? v : Math.abs(v)) * reached, hue = l === 3 || v > 0 ? RESULT : JOB;
        glows.add(x, y, RX - 2.5, hue, 0.05 + 0.5 * level, { ry: RY - 3, over: 1, solid: 1 });
        glows.add(x, y, RX * 2.4, hue, 0.16 * level + 0.7 * wave((l - go) * 3) * level, { ry: RY * 2, over: 1 });
        if (at > 0.9 && l) glows.add(x, y, RX * 2.1, WARM, 0.6 * blame * wave((l - back) * 2.4), { ry: RY * 1.7, over: 1 });
      }));
      glows.draw(); lines.draw();
    },
  };
}
