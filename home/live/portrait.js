// ============================================================
// The portrait: a cloud of points behind him that does what the page does.
//
// The points start as noise and noise is taken away until they are something:
// attention, a GPU, a globe of connected machines. Then noise goes back in and
// the next one forms. The same mixture as the pictures, in 3D:
// x = sqrt(1 - s²) · shape + s · noise.
// ============================================================
import { AT, JOB, RESULT, WARM, bind, buffer, image, program, rand, smooth, texture } from './gl.js';

const N = 7000, HOLD = 6.5, OUT = 1.8, IN = 3.2;

const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2831853 * Math.random());

// every shape gives N points [x, y, z, hue]; hue 0 blue, 1 cyan, 2 yellow (what he builds)
function attention() {                                           // words on a ring, and which of them look at which
  const out = [], on = (k, r = 1.12, z = 0) => { const a = k / 48 * 6.2831853; return [Math.cos(a) * r, Math.sin(a) * r, z]; };
  for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 48; k++) for (let i = 0; i < 16; i++) { const p = on(k, 1.12 + ring * 0.075, -ring * 0.16); out.push([p[0] + gauss() * 0.007, p[1] + gauss() * 0.007, p[2], ring ? 0 : k % 8 === 3 ? 2 : 1]); }
  const heads = Array.from({ length: 74 }, (_, i) => { const a = Math.floor(rand(48)); return [a, i % 4 ? (a + 4 + Math.floor(rand(14))) % 48 : (a + 24) % 48, i % 9 === 0 ? 2 : i % 3 === 0 ? 1 : 0]; });
  while (out.length < N) {                                       // each look is a curve bent towards the middle
    const [a, b, hue] = heads[Math.floor(rand(heads.length))], t = Math.random(), u = 1 - t, p = on(a), q = on(b), m = [(p[0] + q[0]) * 0.2, (p[1] + q[1]) * 0.2, 0.22];
    out.push([0, 1, 2].map((k) => u * u * p[k] + 2 * u * t * m[k] + t * t * q[k]).concat(hue));
  }
  return out;
}
function chip() {
  const out = [], rect = (n, x, y, w, h, z, hue, grid) => { for (let i = 0; i < n; i++) { let u = Math.random(), v = Math.random(); if (grid) { if (Math.random() < 0.5) u = Math.round(u * grid) / grid; else v = Math.round(v * grid) / grid; } out.push([x + (u - 0.5) * w, z + rand(-0.006, 0.006), y + (v - 0.5) * h, hue]); } };
  rect(2300, 0, 0, 0.95, 1.05, 0.06, 2, 14);                                                      // the die
  for (const x of [-0.74, 0.74]) for (const y of [-0.42, -0.14, 0.14, 0.42]) for (let k = 0; k < 4; k++) rect(75, x, y, 0.34, 0.22, 0.02 + k * 0.045, 1, 5);   // memory beside it, in stacks
  while (out.length < N) {                                                                        // the board: its edge, and traces running out
    const side = Math.floor(rand(4)), t = rand(-1, 1), r = Math.random() < 0.35 ? 1.28 : 1.02 + 0.26 * Math.random(), q = r > 1.27 ? t * 1.28 : Math.round(t * 16) / 16 * 1.1;
    const p = [[q, r], [q, -r], [r, q], [-r, q]][side]; out.push([p[0], -0.03, p[1], 0]);
  }
  return out;
}
function globe() {
  const out = [], on = (i, n) => { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.3999632; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  for (let i = 0; i < 3600; i++) out.push([...on(i, 3600).map((v) => v * 1.02), 0]);
  const hubs = Array.from({ length: 26 }, (_, i) => on(i, 26));
  while (out.length < N) {
    const i = out.length % 60, a = hubs[(i * 7) % 26], b = hubs[(i * 7 + 3 + (i % 5)) % 26], t = Math.random(), m = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t), l = Math.hypot(...m) || 1, h = 1.02 + 0.34 * Math.sin(Math.PI * t);
    out.push([...m.map((v) => v / l * h), i % 9 === 0 ? 2 : 1]);
  }
  return out;
}

export default async function portrait(gl, picture, tell) {
  const mask = texture(gl, await image('0-person.webp')), shapes = [attention(), chip(), globe()];
  const data = new Float32Array(N * 16);
  for (let i = 0; i < N; i++) data.set([...shapes[0][i], ...shapes[1][i], ...shapes[2][i], gauss(), gauss(), gauss(), Math.random()], i * 16);
  const prog = program(gl, `
    in vec4 aA, aB, aC, aNoise; uniform vec3 uMix; uniform float uS, uT; uniform vec2 uLook;
    out vec2 vQ; out vec2 vUv; out vec4 vHue; ${AT}
    void main() {
      vec3 shape = aA.xyz * uMix.x + aB.xyz * uMix.y + aC.xyz * uMix.z; float hue = dot(vec3(aA.w, aB.w, aC.w), uMix);
      float s = clamp(uS * 1.3 - aNoise.w * 0.3, 0.0, 1.0);                                   // not all of them at once
      vec3 n = aNoise.xyz + 0.10 * sin(uT * 0.6 + aNoise.yzx * 5.0);
      vec3 p = sqrt(1.0 - s * s) * shape + s * n * 0.85;
      float a = mix(0.42 * sin(uT * 0.35), uT * 0.22, uMix.z) + uLook.x * 0.5, b = dot(uMix, vec3(0.12, 0.86, 0.36)) + uLook.y * 0.25;
      if (uMix.x > 0.5) p.xy = mat2(cos(uT * 0.07), sin(uT * 0.07), -sin(uT * 0.07), cos(uT * 0.07)) * p.xy;
      p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz; p.yz = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.yz;
      float near = 3.4 / (3.4 - p.z);
      vec2 at2 = vec2(1112.0, 400.0) + p.xy * vec2(425.0, -425.0) * near;
      vQ = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
      float r = (1.5 + aNoise.w * 1.3) * near * near;
      vec2 q = at2 + vQ * r; vUv = q / vec2(1536.0, 1024.0);
      vec3 c = hue < 1.0 ? mix(vec3(${JOB}), vec3(${RESULT}), hue) : mix(vec3(${RESULT}), vec3(${WARM}), hue - 1.0);
      float power = mix(0.95, 0.42, s) * smoothstep(-1.5, 1.2, p.z) * (0.75 + 0.35 * sin(uT * 2.0 + aNoise.w * 40.0));
      vHue = vec4(c, power * smoothstep(600.0, 800.0, at2.x));                                // quiet where the words are
      gl_Position = at(q);
    }`.replace(/vec3\(([\d.,]+)\)/g, (_, v) => `vec3(${v.split(',').map((n) => (n.includes('.') ? n : `${n}.0`))})`), `
    uniform sampler2D uMask; in vec2 vQ; in vec2 vUv; in vec4 vHue; out vec4 o;
    void main() { float d = dot(vQ, vQ); if (d > 1.0) discard; o = vec4(vHue.rgb * vHue.a * exp(-d * 2.2) * 1.5 * (1.0 - texture(uMask, vUv).r), 0.0); }`);
  const buf = buffer(gl, prog, [['aA', 4], ['aB', 4], ['aC', 4], ['aNoise', 4]], { data, instanced: true });
  let t = 0, at = 0, i = 0, look = [0, 0];
  let s = 1;
  return {
    step(dt, pointer) {
      const before = at;
      t += dt; at += dt;
      if (before < IN && at >= IN) tell('formed', i);
      const span = IN + HOLD + OUT;
      if (at > span) { at -= span; i = (i + 1) % 3; }
      s = at < IN ? 1 - smooth(0, 1, at / IN) : at < IN + HOLD ? 0 : smooth(0, 1, (at - IN - HOLD) / OUT);
      look = [pointer.x, pointer.y];
    },
    poke() { if (at < IN + HOLD) at = IN + HOLD; },
    status: () => (s > 0.02 ? `Points behind me: ${Math.round(s * 100)}% noise` : `Points behind me: ${['attention, word to word', 'a GPU', 'machines, connected'][i]}`),
    light() {
      const u = prog.use(); bind(gl, u, { uMask: mask });
      gl.uniform3f(u.uMix, +(i === 0), +(i === 1), +(i === 2)); gl.uniform1f(u.uS, s); gl.uniform1f(u.uT, t); gl.uniform2f(u.uLook, ...look);
      gl.bindVertexArray(buf.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
    },
  };
}
