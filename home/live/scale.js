// ============================================================
// Production at scale: the packages really travel.
//
// The belts are empty in 5-plate.webp, and the packages are cut out of the
// picture (5-boxes.webp). Between two places on a belt a package moves, grows
// and turns into the next view of itself. Each is looked at as it passes, the
// way a model scores live traffic, and now and then one is flagged.
// ============================================================
import { AT, JOB, RESULT, WARM, bind, buffer, createGlows, createLines, createPatch, curve, image, mix, program, rand, smooth, spline, texture } from './gl.js';

const SPRITE = { b3: [0, 0, 65, 83], b2: [67, 0, 55, 52], b1: [124, 0, 56, 43], b0: [182, 0, 51, 42], a0: [235, 0, 56, 42], a1: [0, 85, 92, 61], a2: [94, 85, 100, 74], l2: [196, 85, 54, 42], l1: [252, 85, 55, 47], l0: [0, 161, 81, 74], u: [83, 161, 64, 60] };
// places along each belt, in order: middle, size, and the view of a package there
const BELTS = [
  { pace: 0.52, gap: 1, check: 7.25, at: [[1640, -150, 82, 104, 'b3'], [1580, -58, 74, 94, 'b3'], [1512, 21, 67, 86, 'b3'], [1448.5, 99.5, 65, 83, 'b3'], [1392.5, 157, 55, 52, 'b2'], [1337, 188.5, 56, 43, 'b1'], [1299.5, 221, 51, 42, 'b0'], [1269, 265, 56, 42, 'a0'], [1344, 289.5, 92, 61, 'a1'], [1449, 316, 100, 74, 'a2'], [1556, 381, 140, 104, 'a2'], [1720, 486, 190, 142, 'a2']] },
  { pace: 0.36, gap: 1, check: 4.6, at: [[1120, 296, 48, 37, 'l2'], [1062, 291, 50, 39, 'l2'], [1004, 292, 52, 41, 'l2'], [939, 305, 54, 42, 'l2'], [877.5, 331.5, 55, 47, 'l1'], [812, 392, 66, 60, 'l0'], [806.5, 484, 81, 74, 'l0'], [905, 580, 98, 90, 'l0'], [1010, 640, 100, 92, 'l0']] },
  { pace: 0.30, gap: 1.4, check: 99, at: [[800, 28, 46, 43, 'u'], [858, 48, 56, 52, 'u'], [925, 76, 64, 60, 'u'], [1000, 112, 68, 64, 'u'], [1080, 150, 70, 66, 'u']] },
];
const STREAMS = [                                               // light along the rails
  [[1536, 70], [1470, 131], [1405, 186], [1345, 222], [1310, 240], [1302, 262]], [[1252, 288], [1300, 312], [1356, 352], [1420, 400], [1480, 446], [1536, 496]],
  [[990, 314], [930, 326], [880, 350], [838, 392], [822, 440], [838, 490], [866, 522]], [[748, 440], [752, 482], [790, 540], [838, 592]], [[1252, 130], [1290, 82], [1330, 20], [1342, 0]],
];

export default async function scale(gl, picture, tell) {
  const [plate, person, cut] = await Promise.all(['5-plate.webp', '5-person.webp', '5-boxes.webp'].map(image));
  const patch = createPatch(gl, texture(gl, plate), [700, 0, 1536, 560]), him = texture(gl, person), atlas = texture(gl, cut, { premultiply: true }), W = cut.naturalWidth, H = cut.naturalHeight;
  const glows = createGlows(gl, 160, { mask: him, picture }), lines = createLines(gl, 420, { mask: him });
  const prog = program(gl, `
    in vec4 aBox, aFrom, aTo; in vec3 aHow; out vec2 vA; out vec2 vB; out vec2 vUv; flat out vec3 vHow; ${AT}
    void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1), p = aBox.xy + (c - 0.5) * aBox.zw; vA = mix(aFrom.xy, aFrom.zw, c); vB = mix(aTo.xy, aTo.zw, c); vUv = p / vec2(1536.0, 1024.0); vHow = aHow; gl_Position = at(p); }`, `
    uniform sampler2D uTex, uHim; in vec2 vA; in vec2 vB; in vec2 vUv; flat in vec3 vHow; out vec4 o;
    void main() { o = mix(texture(uTex, vA), texture(uTex, vB), vHow.x) * (1.0 - texture(uHim, vUv).r); o.rgb *= vHow.y; o *= vHow.z; }`);
  const data = new Float32Array(40 * 15), buf = buffer(gl, prog, [['aBox', 4], ['aFrom', 4], ['aTo', 4], ['aHow', 3]], { floats: data.length, instanced: true });
  const uv = (name) => { const [x, y, w, h] = SPRITE[name]; return [(x + 0.5) / W, (y + 0.5) / H, (x + w - 0.5) / W, (y + h - 0.5) / H]; };
  let packs = [], t = 0, checked = 0, flagged = 0, force = 0;
  BELTS.forEach((b, i) => { for (let p = 0; p < b.at.length - 1; p += b.gap) packs.push({ b, i, p, bad: false, seen: p > b.check ? 9 : -1 }); });

  const place = ({ b, p }) => {
    const i = Math.min(b.at.length - 2, Math.floor(p)), f = p - i, q = (k) => b.at[Math.max(0, Math.min(b.at.length - 1, k))].slice(0, 4);
    return { box: spline(q(i - 1), q(i), q(i + 1), q(i + 2), f), from: b.at[i][4], to: b.at[i + 1][4], f };
  };
  const rails = STREAMS.map((p) => curve(p.flat(), 6)).map((pts) => { let s = 0; return pts.map((p, i) => { if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); return [...p, s]; }); });
  const along = (r, s) => { let i = 1; while (i < r.length - 1 && r[i][2] < s) i += 1; const a = r[i - 1], b = r[i], k = (s - a[2]) / (b[2] - a[2]); return [mix(a[0], b[0], k), mix(a[1], b[1], k)]; };

  return {
    step(dt) {
      t += dt;
      for (const k of packs) {
        k.p += dt * k.b.pace;
        if (k.seen < 0 && k.p > k.b.check) { k.seen = 0; checked += 1; k.bad = force > 0 || Math.random() < 0.13; if (k.bad) { flagged += 1; force = 0; } if (k.i < 2) tell(k.bad ? 'flagged' : 'scored'); }
        if (k.seen >= 0) k.seen += dt;
        const end = k.b.at.length - 1; if (k.p >= end) { k.p -= Math.ceil(end / k.b.gap) * k.b.gap; if (k.p < 0) k.p = 0; k.seen = -1; k.bad = false; }
      }
    },
    poke() { force = 1; },
    status: () => `Simulated traffic: ${checked} packages scored, ${flagged} flagged`,
    paint() {
      patch.draw();
      const list = packs.map((k) => ({ k, ...place(k) })).sort((a, b) => a.box[1] - b.box[1]);
      list.forEach(({ box, from, to, f, k }, i) => { const dark = k.i === 1 ? 0.55 + 0.45 * smooth(740, 850, box[0]) : 1, there = k.i === 2 ? smooth(800, 930, box[0]) : 1; data.set([...box, ...uv(from), ...uv(to), smooth(0, 1, f), dark, there], i * 15); });
      const u = prog.use(); bind(gl, u, { uTex: atlas, uHim: him });
      gl.bindVertexArray(buf.vao); buf.fill(data, list.length * 15); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length);
    },
    light() {
      rails.forEach((r, j) => {                                    // traffic along the rails
        const all = r[r.length - 1][2];
        for (let n = 0; n < 3; n++) {
          const head = ((t * (150 + j * 14) + n * (all + 160) / 3 + j * 70) % (all + 160));
          for (let i = 0; i < 9; i++) { const a = head - i * 11, b = a - 11; if (b > 0 && a < all) lines.add(...along(r, b), ...along(r, a), 1.5, n % 3 ? JOB : RESULT, 1.15 * (1 - i / 9) ** 1.5, { over: 1, cover: 0.3 }); }
          if (head < all) glows.add(...along(r, head), 9, RESULT, 0.8, { over: 1 });
        }
      });
      for (const k of packs) {
        if (k.seen < 0 || k.i === 2) continue;
        const { box: [x, y, w, h] } = place(k), pop = smooth(0, 0.25, k.seen), hold = k.bad ? 1 : 1 - smooth(1.5, 2.6, k.seen), hue = k.bad ? WARM : RESULT, on = pop * hold;
        if (on < 0.01) continue;
        const g = mix(16, 4, pop), l = x - w / 2 - g, r = x + w / 2 + g, a = y - h / 2 - g, b = y + h / 2 + g, c = Math.min(w, h) * 0.26;          // a frame closing on it
        for (const [px, py, sx, sy] of [[l, a, 1, 1], [r, a, -1, 1], [l, b, 1, -1], [r, b, -1, -1]]) { lines.add(px, py, px + c * sx, py, 1.35, hue, 1.1 * on, { over: 1 }); lines.add(px, py, px, py + c * sy, 1.35, hue, 1.1 * on, { over: 1 }); }
        if (k.seen < 0.9) { const sy = mix(a, b, k.seen / 0.9); lines.add(l, sy, r, sy, 1.1, hue, 1.2, { over: 1 }); glows.add(x, sy, w * 0.7, hue, 0.45, { ry: 13, over: 1, lit: 0.5 }); }
        if (k.bad) glows.add(x, y, w * 0.95, WARM, 0.34 + 0.16 * Math.sin(t * 9), { ry: h, over: 1, lit: 0.6 });
      }
      glows.draw(); lines.draw();
    },
  };
}
