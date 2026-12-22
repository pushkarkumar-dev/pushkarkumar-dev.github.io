// ============================================================
// What the live pictures share. Everything is drawn in the picture's own
// pixels (1536 x 1024), so a light sits on the thing it belongs to however
// the window crops the picture or the pointer turns it.
//
// A scene is { step(dt, pointer), light(), paint?(), status?() }. `paint`
// draws solid things into the picture itself; `light` draws light, which
// noise.js also lets fall on whatever is near it.
// ============================================================
export const PIC = [1536, 1024];
export const JOB = [0.04, 0.34, 1.0], RESULT = [0.12, 0.74, 1.0], WARM = [1.0, 0.6, 0.18];
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = (list) => list[Math.floor(Math.random() * list.length)];

export async function image(name) {
  const img = new Image();
  img.src = `home/media/live/${name}`;
  await img.decode();
  return img;
}

export function texture(gl, img, { premultiply = false } = {}) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
  if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return t;
}

export const AT = 'vec4 at(vec2 p) { return vec4(p.x / 768.0 - 1.0, p.y / 512.0 - 1.0, 0.0, 1.0); }';

export function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, `#version 300 es\nprecision highp float;\n${src}`); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'a live shader did not compile');
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'a live shader did not link');
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, u, use() { gl.useProgram(p); return u; } };
}

// textures by unit, for the samplers of a program
export function bind(gl, u, map) {
  Object.entries(map).forEach(([name, tex], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u[name], i); });
  gl.activeTexture(gl.TEXTURE0);
}

// an array of floats per vertex or per instance; layout: [['aName', size], ...]
export function buffer(gl, prog, layout, { data = null, floats = 0, instanced = false } = {}) {
  const vao = gl.createVertexArray(), vbo = gl.createBuffer(), stride = layout.reduce((n, [, s]) => n + s, 0);
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, data || floats * 4, data ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW);
  let at = 0;
  for (const [name, size] of layout) {
    const loc = gl.getAttribLocation(prog.p, name);
    if (loc >= 0) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, at * 4); if (instanced) gl.vertexAttribDivisor(loc, 1); }
    at += size;
  }
  return { vao, stride, fill(d, n) { gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, n); } };
}

const CORNER = 'vec2 corner() { return vec2(gl_VertexID & 1, gl_VertexID >> 1); }';

// soft points of light and lit ellipses. `over` hides them behind the mask (his outline); `lit` makes
// them light up what the picture shows there instead of covering it.
export function createGlows(gl, max, { mask, picture } = {}) {
  const none = texture(gl, null), prog = program(gl, `
    in vec4 aBox; in vec4 aHue; in vec3 aHow; out vec2 vQ; out vec2 vUv; flat out vec4 vHue; flat out vec3 vHow; ${AT} ${CORNER}
    void main() { vQ = corner() * 2.0 - 1.0; vec2 p = aBox.xy + vQ * aBox.zw; vUv = p / vec2(1536.0, 1024.0); vHue = aHue; vHow = aHow; gl_Position = at(p); }`, `
    uniform sampler2D uMask, uPic; in vec2 vQ; in vec2 vUv; flat in vec4 vHue; flat in vec3 vHow; out vec4 o;
    void main() {
      float d = dot(vQ, vQ); if (d > 1.0) discard;
      float g = mix(exp(-d * 4.5) - 0.011, smoothstep(1.0, 0.82, d), vHow.z);            // a glow, or a filled shape
      g *= 1.0 - vHow.x * texture(uMask, vUv).r;
      vec3 c = vHue.rgb * vHue.a * g;
      if (vHow.y > 0.0) { vec3 p = texture(uPic, vUv).rgb; c *= mix(1.0, 3.2 * max(p.r, max(p.g, p.b)), vHow.y); }
      o = vec4(c, vHow.z * g * min(1.0, vHue.a) * 0.75);
    }`);
  const data = new Float32Array(max * 11), buf = buffer(gl, prog, [['aBox', 4], ['aHue', 4], ['aHow', 3]], { floats: data.length, instanced: true });
  let n = 0;
  return {
    add(x, y, r, hue, power = 1, { ry = r, over = 0, lit = 0, solid = 0 } = {}) { if (n < max && power > 0.004) data.set([x, y, r, ry, hue[0], hue[1], hue[2], power, over, lit, solid], n++ * 11); },
    draw() {
      if (!n) return;
      const u = prog.use(); bind(gl, u, { uMask: mask || none, uPic: picture || none });
      gl.bindVertexArray(buf.vao); buf.fill(data, n * 11); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); n = 0;
    },
  };
}

// glowing line segments
export function createLines(gl, max, { mask } = {}) {
  const none = texture(gl, null), prog = program(gl, `
    in vec4 aEnds; in vec4 aHue; in vec3 aHow; out vec2 vP; out vec2 vUv; flat out vec4 vEnds; flat out vec4 vHue; flat out vec3 vHow; ${AT} ${CORNER}
    void main() {
      vec2 a = aEnds.xy, b = aEnds.zw, d = normalize(b - a + vec2(1e-4)), n = vec2(-d.y, d.x), c = corner(); float r = aHow.x * 5.0 + 2.0;
      vP = mix(a - d * r, b + d * r, c.x) + n * r * (c.y * 2.0 - 1.0); vUv = vP / vec2(1536.0, 1024.0); vEnds = aEnds; vHue = aHue; vHow = aHow; gl_Position = at(vP);
    }`, `
    uniform sampler2D uMask; in vec2 vP; in vec2 vUv; flat in vec4 vEnds; flat in vec4 vHue; flat in vec3 vHow; out vec4 o;
    void main() {
      vec2 e = vEnds.zw - vEnds.xy, q = vP - vEnds.xy; float t = clamp(dot(q, e) / max(dot(e, e), 1e-4), 0.0, 1.0), d = length(q - e * t) / vHow.x;
      float core = smoothstep(1.0, 0.45, d), halo = exp(-d * d * 0.22) * 0.30 * smoothstep(5.0, 3.0, d);
      float seen = 1.0 - vHow.y * texture(uMask, vUv).r;
      o = vec4(vHue.rgb * vHue.a * (core + halo), core * vHow.z * min(1.0, vHue.a * 5.0)) * seen;
    }`);
  const data = new Float32Array(max * 11), buf = buffer(gl, prog, [['aEnds', 4], ['aHue', 4], ['aHow', 3]], { floats: data.length, instanced: true });
  let n = 0;
  return {
    add(x0, y0, x1, y1, w, hue, power = 1, { over = 0, cover = 0.8 } = {}) { if (n < max && power > 0.004) data.set([x0, y0, x1, y1, hue[0], hue[1], hue[2], power, w, over, cover], n++ * 11); },
    draw() {
      if (!n) return;
      const u = prog.use(); bind(gl, u, { uMask: mask || none });
      gl.bindVertexArray(buf.vao); buf.fill(data, n * 11); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); n = 0;
    },
  };
}

// a piece of one image laid over the picture, for the empty backgrounds behind moving things
export function createPatch(gl, tex, [x0, y0, x1, y1]) {
  const prog = program(gl, `out vec2 vUv; ${AT} ${CORNER} void main() { vUv = corner(); gl_Position = at(mix(vec2(${x0}.0, ${y0}.0), vec2(${x1}.0, ${y1}.0), vUv)); }`,
    'uniform sampler2D uTex; in vec2 vUv; out vec4 o; void main() { o = vec4(texture(uTex, vUv).rgb, 1.0); }');
  const vao = gl.createVertexArray();
  return { draw() { const u = prog.use(); bind(gl, u, { uTex: tex }); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } };
}

// points along a smooth curve through [x, y, x, y, ...]
export function curve(p, steps = 4) {
  const n = p.length / 2, out = [], at = (i) => { const k = clamp(i, 0, n - 1) * 2; return [p[k], p[k + 1]]; };
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < steps; j++) out.push(spline(at(i - 1), at(i), at(i + 1), at(i + 2), j / steps));
  out.push(at(n - 1));
  return out;
}
export const spline = (a, b, c, d, t) => b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
