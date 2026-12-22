// ============================================================
// Model serving: the big cube of weights runs down into one small box.
//
// The loose cubes in the picture are gone (2-plate.webp is the picture
// without them) and these are real 3D cubes falling in their place. They
// land at the speed he measured on the box: 51 tokens a second, one cube
// for each.
// ============================================================
import { AT, JOB, RESULT, WARM, bind, buffer, clamp, createGlows, createPatch, image, mix, program, rand, smooth, texture } from './gl.js';

const RATE = 51, FALL = 5.6, MAX = 360;                         // cubes a second, seconds on the way
const UNDER = [[742, 214], [975, 62], [1330, 176], [1090, 262]];  // the underside of the big cube
const NECK = [1004, 566], INTO = [1046, 742];

export default async function serving(gl, picture, tell) {
  const [plate, person, box] = await Promise.all(['2-plate.webp', '2-person.webp', '2-box.webp'].map(image));
  const patch = createPatch(gl, texture(gl, plate), [690, 0, 1500, 760]), head = texture(gl, person), edge = texture(gl, box);
  const glows = createGlows(gl, 260, { mask: head, picture });
  const prog = program(gl, `
    in vec4 aAt; in vec4 aSpin; out vec3 vN; out vec2 vFace; out vec2 vUv; flat out float vHot; ${AT}
    const vec3 T[3] = vec3[3](vec3(1, 0, 0), vec3(0, 1, 0), vec3(0, 0, 1));
    void main() {
      int f = gl_VertexID / 6, k = gl_VertexID % 6, ax = f / 2; float sgn = float(f % 2) * 2.0 - 1.0;
      vec2 c = vec2[6](vec2(-1, -1), vec2(1, -1), vec2(-1, 1), vec2(-1, 1), vec2(1, -1), vec2(1, 1))[k];
      vec3 n = T[ax] * sgn, p = n + T[(ax + 1) % 3] * c.x + T[(ax + 2) % 3] * c.y;
      float a = aSpin.x, b = aSpin.y, g = aSpin.z;
      mat3 R = mat3(cos(a), 0, -sin(a), 0, 1, 0, sin(a), 0, cos(a)) * mat3(1, 0, 0, 0, cos(b), sin(b), 0, -sin(b), cos(b)) * mat3(cos(g), sin(g), 0, -sin(g), cos(g), 0, 0, 0, 1);
      p = R * p; vN = R * n; vFace = c; vHot = aSpin.w;
      vec2 q = aAt.xy + p.xy * vec2(1.0, -1.0) * aAt.w * (1.0 + p.z * 0.08); vUv = q / vec2(1536.0, 1024.0);
      gl_Position = at(q); gl_Position.z = clamp(-(aAt.z + p.z * aAt.w) / 400.0, -0.99, 0.99);
    }`, `
    uniform sampler2D uHead, uBox; uniform float uLight; in vec3 vN; in vec2 vFace; in vec2 vUv; flat in float vHot; out vec4 o;
    void main() {
      if (max(texture(uHead, vUv).r, texture(uBox, vUv).r) > 0.5) discard;
      vec3 n = normalize(vN); if (n.z < 0.0) discard;
      float e = max(abs(vFace.x), abs(vFace.y)), rim = smoothstep(0.66, 0.98, e), glass = 0.5 + 0.5 * vFace.x * vFace.y;
      vec3 warm = vec3(1.0, 0.70, 0.42) * max(0.0, dot(n, normalize(vec3(-0.8, 0.35, 0.5)))), cool = vec3(0.30, 0.48, 0.72) * max(0.0, dot(n, normalize(vec3(0.8, 0.3, 0.45))));
      vec3 lit = (warm + cool) * (0.20 + 0.16 * glass) + rim * (warm * 0.95 + cool * 0.75 + 0.05) + vec3(0.012, 0.018, 0.026);
      vec3 hot = mix(vec3(${JOB.map((v) => v.toFixed(2))}), vec3(${RESULT.map((v) => v.toFixed(2))}), vHot) * vHot * (0.42 + 0.85 * rim);
      o = uLight > 0.5 ? vec4(hot, 0.0) : vec4(lit, 1.0);
    }`);
  const data = new Float32Array(MAX * 8), buf = buffer(gl, prog, [['aAt', 4], ['aSpin', 4]], { floats: data.length, instanced: true });
  let cubes = [], owed = 0, t = 0, glow = 0, landed = 0, sweep = 0, n = 0, burst = 0, extra = 0;

  function cube(age = 0) {
    const u = Math.random(), v = Math.random(), [a, b, c, d] = UNDER;
    const x = mix(mix(a[0], b[0], u), mix(d[0], c[0], u), v), y = mix(mix(a[1], b[1], u), mix(d[1], c[1], u), v), away = Math.abs(x - NECK[0]) / 330;
    return { x, y, z: rand(-60, 60), age, life: FALL * rand(0.86, 1.14) * (0.9 + away * 0.2), r: rand(5.2, 8.4), a: 0.5, b: 0.35, g: 0, va: rand(-1.6, 1.6), vb: rand(-1.6, 1.6), vg: rand(-1.2, 1.2), side: rand(-1, 1), hot: Math.random() < 0.16 };
  }
  for (let i = 0; i < RATE * FALL; i++) cubes.push(cube((i / RATE)));

  function place(c) {
    const p = c.age / c.life, loose = smooth(0.02, 0.4, p);
    const fall = p < 0.80 ? Math.pow(p / 0.80, 1.7) : 1, in2 = clamp((p - 0.80) / 0.20);
    const pull = 1 - Math.pow(1 - smooth(0, 1, fall), 1.35), spread = c.side * 26 * (1 - in2) + (1 - in2) * 5 * Math.sin(c.age * 3 + c.side * 9);
    const x = in2 ? mix(NECK[0], INTO[0], in2 * in2) + spread * (1 - in2 * 0.6) : mix(c.x, NECK[0] + spread, pull), y = in2 ? mix(NECK[1], INTO[1], 0.35 * in2 + 0.65 * in2 * in2) : mix(c.y, NECK[1], fall);
    const small = mix(1, 0.52, smooth(0.35, 0.9, p));                // it ends up smaller than it began
    return [x, y, c.z * (1 - p), c.r * small, c.a + c.va * c.age * loose, c.b + c.vb * c.age * loose, c.g + c.vg * c.age * loose, Math.max(c.hot ? 0.85 : 0, 0.9 * smooth(0.55, 0.95, p))];
  }
  return {
    step(dt) {
      t += dt; sweep = (t * 0.33) % 1.6;
      owed += dt * (RATE + burst); burst = Math.max(0, burst - dt * 60); extra = Math.max(0, extra - dt);
      while (owed >= 1) { owed -= 1; if (cubes.length < MAX) cubes.push(cube()); }
      let hits = 0;
      cubes = cubes.filter((c) => { c.age += dt; if (c.age < c.life) return true; hits += 1; return false; });
      if (hits) tell('token', hits);
      landed += hits; glow += (Math.min(1.5, hits * 0.12 + 0.75) - glow) * Math.min(1, dt * 9);
      n = 0; for (const c of cubes) data.set(place(c), n++ * 8);
    },
    poke() { burst = 90; extra = FALL + 1.5; },
    status: () => (extra ? `Extra tokens from your click. The box really runs at ${RATE} a second` : `Each cube is a token, at the ${RATE} a second I measured`),
    paint() {
      patch.draw();
      gl.enable(gl.DEPTH_TEST);
      const u = prog.use(); bind(gl, u, { uHead: head, uBox: edge }); gl.uniform1f(u.uLight, 0);
      gl.bindVertexArray(buf.vao); buf.fill(data, n * 8); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, n);
      gl.disable(gl.DEPTH_TEST);
    },
    light() {
      // reading the weights: a wave of light through the big cube, towards the way out
      for (let i = 0; i < 150; i++) {
        const u = (i * 0.618034) % 1, v = (i * 0.754878) % 1, left = i % 5 < 2;
        const x = left ? mix(725, 985, u) : mix(985, 1440, u), y = left ? mix(0, mix(205, 48, u), v) : mix(0, mix(45, 140, u), v);
        const d = Math.abs(x - 1000) / 440, wave = Math.exp(-(((d + sweep - 1.05) * 6) ** 2)), blink = Math.max(0, Math.sin(t * (1.2 + (i % 7) * 0.35) + i * 2.4)) ** 14;
        glows.add(x, y, 15 + 9 * v, i % 6 ? JOB : RESULT, wave * 1.25 + blink * 1.5, { lit: 1, over: 1 });
      }
      glows.add(1052, 712, 74, JOB, 0.42 * glow, { ry: 34 }); glows.add(1050, 716, 34, RESULT, 0.40 * glow, { ry: 13 });
      glows.add(990, 690, 46, WARM, 0.10 * glow);
      glows.draw();
      const u = prog.use(); bind(gl, u, { uHead: head, uBox: edge }); gl.uniform1f(u.uLight, 1);
      gl.bindVertexArray(buf.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, n);
    },
  };
}
