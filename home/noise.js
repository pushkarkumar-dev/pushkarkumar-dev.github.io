// ============================================================
// The stage: one picture at a time, formed out of noise.
//
// A diffusion model makes a picture by removing noise in steps, broad
// shapes first and detail last. This shader runs the same mixture over
// finished pictures: x = sqrt(1 - s²) · picture + s · noise, with the
// picture also softened as s grows. Scroll sets s. One triangle, one
// draw call, and nothing is drawn while nothing changes, except over a
// picture with a live layer (the light on the gateway's cables).
//
//   const stage = createNoise(canvas, urls, faces)
//   stage.set(i, s)      picture i at noise level s (0 clean, 1 pure noise)
//   stage.layer(i, make)  something moving over picture i: make(gl) -> { setup, draw(view, dt, alpha) }
//   stage.ready(i)       true once picture i can be shown
// ============================================================

const VS = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
uniform sampler2D uPic;
uniform vec2 uRes;      // canvas, device pixels
uniform vec2 uPicRes;   // picture, pixels
uniform float uFocus;   // the picture's x where the face is
uniform float uAnchor;  // where across the screen the face goes
uniform float uBand;    // how much of the canvas height the picture covers, from the top
uniform float uWhole;   // 1: fit the height, so nothing is cut off the bottom of a wide window
uniform float uS;       // noise level
uniform float uPx;      // device pixels per noise grain
uniform float uSeed;
out vec4 o;

// integer hash (pcg3d): the same noise on every GPU
uvec3 pcg(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec2 gauss(vec2 cell, float k) {
  vec3 u = vec3(pcg(uvec3(cell, uSeed * 16.0 + k))) / 4294967295.0;
  return sqrt(-2.0 * log(max(u.x, 1e-6))) * vec2(cos(6.2831853 * u.y), sin(6.2831853 * u.y));
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float side = max(0.0, uRes.x - 2.0 * uRes.y) * 0.5;       // ultrawide: the picture keeps a 2:1 frame in the middle
  vec2 cell = floor(px / uPx);                              // from the real screen position: never negative
  px.x -= side;
  vec2 area = vec2(uRes.x - 2.0 * side, uRes.y * uBand);
  float k = area.y / uPicRes.y;
  if (uWhole < 0.5) k = max(k, area.x / uPicRes.x);
  vec2 size = uPicRes * k;
  float ox = max(uAnchor * area.x - uFocus * size.x, area.x - size.x);   // may leave a gap on the left
  vec2 uv = (px - vec2(ox, (area.y - size.y) * (side > 0.0 ? 0.0 : 0.35))) / size;   // ultrawide crops more: keep the head

  float s = clamp(uS, 0.0, 1.0);
  bool clean = s < 0.0005;                                  // no noise to work out
  float lod = 7.0 * pow(s, 0.75);
  vec3 pic = textureLod(uPic, uv, lod).rgb;
  if (lod > 0.5) {                        // hide the mip grid: four more taps, one texel out
    vec2 e = exp2(lod) / uPicRes * 0.75;
    pic = 0.2 * (pic + textureLod(uPic, uv + e, lod).rgb + textureLod(uPic, uv - e, lod).rgb
        + textureLod(uPic, uv + vec2(e.x, -e.y), lod).rgb + textureLod(uPic, uv + vec2(-e.x, e.y), lod).rgb);
  }
  vec3 night = vec3(0.043, 0.067, 0.094);
  pic = mix(night, pic, ox > 0.0 || side > 0.0 ? smoothstep(0.0, uWhole > 0.5 ? 0.3 : 0.16, uv.x) : 1.0);   // the gap, and the edge beside it, fade to night
  if (side > 0.0) pic = mix(pic, night, smoothstep(0.87, 1.0, uv.x));
  if (uBand < 0.999) pic = mix(pic, night, smoothstep(0.88, 1.0, px.y / area.y));

  if (clean) { o = vec4(pic, 1.0); return; }
  vec2 a = gauss(cell, 1.0), b = gauss(cell, 2.0);
  vec3 n = vec3(a.x) * 0.82 + vec3(a.y, b.x, b.y) * 0.34;      // mostly luminance, a little colour
  float mean = 0.17;                                           // pure noise is dark enough to read over
  vec3 x = mean + sqrt(1.0 - s * s) * (pic - mean) + s * n * 0.15;
  o = vec4(clamp(x, 0.0, 1.0), 1.0);
}`;

export function createNoise(canvas, urls, faces) {      // faces: [x in the picture, x on a wide screen, x to centre on a phone]
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  };
  let u, tex, prog, vao;
  const pics = urls.map(() => ({ img: null, tex: null }));

  function setup() {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog); gl.useProgram(prog);
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    u = Object.fromEntries(['Res', 'PicRes', 'Focus', 'Anchor', 'Band', 'Whole', 'S', 'Px', 'Seed']
      .map((n) => [n, gl.getUniformLocation(prog, `u${n}`)]));
    tex = gl.createTexture();                                  // stands in until a picture has loaded
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([11, 17, 24, 255]));
    pics.forEach((p) => { p.tex = null; if (p.img) upload(p); p.layer?.setup(); });
  }
  function upload(p) {
    p.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, p.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  const now = { i: 0, s: 1 };
  let dead = false;
  function draw(dt = 0) {
    if (dead) return;
    gl.useProgram(prog); gl.bindVertexArray(vao);
    const p = pics[now.i];
    const has = !!(p && p.tex);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, has ? p.tex : tex);
    const narrow = canvas.clientWidth < 900;             // the same breakpoint as home.css
    gl.uniform2f(u.Res, canvas.width, canvas.height);
    gl.uniform2f(u.PicRes, has ? p.img.naturalWidth : 16, has ? p.img.naturalHeight : 9);
    gl.uniform1f(u.Focus, narrow ? faces[now.i][2] ?? faces[now.i][0] : faces[now.i][0]);
    gl.uniform1f(u.Anchor, narrow ? 0.5 : faces[now.i][1]);
    gl.uniform1f(u.Band, narrow ? 0.54 : 1);
    gl.uniform1f(u.Whole, now.i > 0 ? 1 : 0);   // the portrait may be cropped; the systems may not
    gl.uniform1f(u.S, has ? now.s : 1);
    gl.uniform1f(u.Px, Math.max(1, Math.round((canvas.width / canvas.clientWidth) * 1.5)));
    gl.uniform1f(u.Seed, now.i + 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (has && p.layer && now.s < 0.95) {                  // the same framing as the shader's, for a whole picture
      const W = canvas.width, H = canvas.height, side = Math.max(0, W - 2 * H) / 2, w = W - 2 * side;
      const scale = (H * (narrow ? 0.54 : 1)) / p.img.naturalHeight, size = p.img.naturalWidth * scale;
      const x = side + Math.max((narrow ? 0.5 : faces[now.i][1]) * w - (narrow ? faces[now.i][2] ?? faces[now.i][0] : faces[now.i][0]) * size, w - size);
      p.layer.draw({ width: W, height: H, x, y: 0, scale, fadeRight: side > 0, fadeBottom: narrow }, dt, (1 - now.s) ** 2);
      run();
    }
  }

  // a live layer keeps drawing, at most 60 times a second, while its picture is on screen
  let raf = 0, last = 0, onScreen = true;
  function run() {
    if (raf || !onScreen) return;
    raf = requestAnimationFrame(function tick(t) {
      raf = 0;
      if (t - last < 12) { run(); return; }
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t; draw(dt);
    });
  }
  new IntersectionObserver((es) => { onScreen = es[es.length - 1].isIntersecting; if (onScreen) draw(); }).observe(canvas);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    draw();
  }

  const loading = new Map();
  function load(i) {
    if (i < 0 || i >= urls.length) return Promise.resolve(false);
    if (!loading.has(i)) {
      loading.set(i, new Promise((done) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          pics[i].img = img;
          if (!dead) upload(pics[i]);
          if (now.i === i) draw();
          done(true);
        };
        img.onerror = () => { loading.delete(i); done(false); };
        img.src = urls[i];
      }));
    }
    return loading.get(i);
  }

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; });
  canvas.addEventListener('webglcontextrestored', () => { dead = false; setup(); draw(); });

  setup();
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  return {
    load,
    async layer(i, make) { pics[i].layer = await make(gl); if (now.i === i) draw(); },
    ready: (i) => !!(pics[i] && pics[i].tex),
    set(i, s) {
      if (i === now.i && Math.abs(s - now.s) < 0.0005) return;
      now.i = i; now.s = s;
      draw();
    },
  };
}
