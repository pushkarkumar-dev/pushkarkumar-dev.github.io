// ============================================================
// The stage: one picture at a time, formed out of noise.
//
// A diffusion model makes a picture by removing noise in steps, broad
// shapes first and detail last. This shader runs the same mixture over
// finished pictures: x = sqrt(1 - s²) · picture + s · noise, with the
// picture also softened as s grows. Scroll sets s. One triangle, one
// draw call for a still picture.
//
// A picture can also be live (home/live): its scene draws moving things into
// the picture and light over it. This shader then turns the picture a little
// in 3D with the pointer (from its depth map) and lets the light fall on
// whatever is near it. It draws only while the stage is on screen. He blinks now and
// then (live/eyes.js).
//
// On a window wider than the picture, a second, small file continues the room on
// its left (home/media/me/<n>-left.webp). The scenes never notice: they keep
// drawing in the picture's own pixels.
//
//   const stage = createNoise(canvas, urls, faces, lefts)
//   stage.set(i, s)      picture i at noise level s (0 clean, 1 pure noise)
//   stage.live(i, make)  brings picture i to life: make(gl, picture) -> a scene (see live/gl.js)
//   stage.status()       what the live picture is doing, in words, or ''
//   stage.hear(fn)       fn(what, value) each time something happens in the live picture on screen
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
uniform sampler2D uLight, uDepth;   // a live picture: its light, and how near everything is
uniform vec3 uTurn;                 // where it is turned to, and the depth that stays put (his face)
uniform float uLive;
uniform sampler2D uLeft;            // more of the room, to the left of the picture, for wide windows
uniform float uWide, uDeep;         // how far left the picture and its depth reach, in picture widths
out vec4 o;

const float LAP = 64.0 / 1536.0;    // the piece on the left also holds the picture's first 64 pixels: they cross over there
vec3 look(vec2 uv, float lod) {
  vec3 c = textureLod(uPic, uv, lod).rgb;
  return uWide > 0.0 && uv.x < LAP ? mix(textureLod(uLeft, vec2((uv.x + uWide) / (uWide + LAP), uv.y), lod).rgb, c, smoothstep(0.0, LAP, uv.x)) : c;
}
float deep(vec2 uv) { return texture(uDepth, vec2((uv.x + uDeep) / (1.0 + uDeep), uv.y)).r; }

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

// the light a few sizes softer: what falls on the things around it
vec3 soft(vec2 uv, float lod) {
  vec2 e = exp2(lod) / vec2(1536.0, 1024.0) * 0.5;
  return 0.25 * (textureLod(uLight, uv + e, lod).rgb + textureLod(uLight, uv - e, lod).rgb
    + textureLod(uLight, uv + vec2(e.x, -e.y), lod).rgb + textureLod(uLight, uv + vec2(-e.x, e.y), lod).rgb);
}
float sum(vec3 c) { return c.r + c.g + c.b; }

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
  vec2 uv = (px - vec2(ox, (area.y - size.y) * (side > 0.0 ? 0.0 : 0.1))) / size;   // ultrawide crops more: keep the head

  vec2 edge = smoothstep(vec2(-uWide, 0.0), vec2(0.05 - uWide, 0.05), uv) * smoothstep(vec2(0.0), vec2(0.05), 1.0 - uv), at = uv;
  if (uLive > 0.0) {
    for (int i = 0; i < 3; i++) uv = at + uTurn.xy * edge * (deep(uv) - uTurn.z);
    // What is behind may never borrow a piece of what stands in front of it (it showed a second edge of his face beside
    // him): walk to that spot, and stop where something nearer begins.
    vec2 go = uv - at;
    float top = deep(at) + 0.05, was = top - 0.05, far = 1.0;
    for (int i = 1; i <= 8; i++) {
      float d = deep(at + go * float(i) / 8.0);
      if (d > top) { far = (float(i) - 1.0 + clamp((top - was) / (d - was), 0.0, 1.0)) / 8.0; break; }
      was = d;
    }
    uv = at + go * far;
  }

  float s = clamp(uS, 0.0, 1.0);
  bool clean = s < 0.0005;                                  // no noise to work out
  float lod = 7.0 * pow(s, 0.75);
  vec3 pic = look(uv, lod);
  if (lod > 0.5) {                        // hide the mip grid: four more taps, one texel out
    vec2 e = exp2(lod) / uPicRes * 0.75;
    pic = 0.2 * (pic + look(uv + e, lod) + look(uv - e, lod) + look(uv + vec2(e.x, -e.y), lod) + look(uv + vec2(-e.x, e.y), lod));
  }
  float lit = uLive * (uWide > 0.0 ? smoothstep(0.0, LAP, uv.x) : 1.0);
  if (lit > 0.0 && uv.x > 0.0) {
    vec4 l = textureLod(uLight, uv, lod * 0.6) * lit;
    vec3 near = soft(uv, 4.0), wide = soft(uv, 6.0);
    vec2 d = vec2(1.0 / 96.0, 1.0 / 64.0);                                                   // which way the light comes from,
    vec2 to = vec2(sum(textureLod(uLight, uv + vec2(d.x, 0.0), 5.0).rgb) - sum(textureLod(uLight, uv - vec2(d.x, 0.0), 5.0).rgb),
                   sum(textureLod(uLight, uv + vec2(0.0, d.y), 5.0).rgb) - sum(textureLod(uLight, uv - vec2(0.0, d.y), 5.0).rgb));
    vec2 e = vec2(1.0 / 256.0, 1.0 / 170.0);                                                 // and which way the surface faces
    vec2 face = vec2(deep(uv - vec2(e.x, 0.0)) - deep(uv + vec2(e.x, 0.0)), deep(uv - vec2(0.0, e.y)) - deep(uv + vec2(0.0, e.y))) * 9.0;
    float turned = clamp(1.0 + dot(face, to / (length(to) + 0.02)), 0.25, 2.2);
    pic += (pic * 3.2 + 0.012) * (near * 0.85 + wide * 1.5) * turned * lit;
    pic = pic * (1.0 - l.a) + l.rgb;
  }
  vec3 night = vec3(0.043, 0.067, 0.094);
  if (uWide > 0.0) pic = mix(night, pic, smoothstep(0.0, min(0.2, 3.0 * side / size.x + 0.0001), uv.x + uWide));   // wide enough for a 2:1 frame: only ultrawide sees its edge
  else pic = mix(night, pic, ox > 0.0 || side > 0.0 ? smoothstep(0.0, uWhole > 0.5 ? 0.3 : 0.16, uv.x) : 1.0);   // the gap, and the edge beside it, fade to night
  if (side > 0.0) pic = mix(pic, night, smoothstep(0.87, 1.0, uv.x));
  if (uBand < 0.999) pic = mix(pic, night, smoothstep(0.88, 1.0, px.y / area.y));

  if (clean) { o = vec4(pic, 1.0); return; }
  vec2 a = gauss(cell, 1.0), b = gauss(cell, 2.0);
  vec3 n = vec3(a.x) * 0.82 + vec3(a.y, b.x, b.y) * 0.34;      // mostly luminance, a little colour
  float mean = 0.17;                                           // pure noise is dark enough to read over
  vec3 x = mean + sqrt(1.0 - s * s) * (pic - mean) + s * n * 0.15;
  o = vec4(clamp(x, 0.0, 1.0), 1.0);
}`;

// faces: [x in the picture, x on a wide screen, x to centre on a phone]. lefts: the piece that belongs on the left of a picture, or null
export function createNoise(canvas, urls, faces, lefts = []) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  };
  let u, tex, prog, vao;
  const pics = urls.map(() => ({ img: null, tex: null, make: null, scene: null, depth: null, shown: 0, left: null, more: null }));

  function setup() {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog); gl.useProgram(prog);
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    u = Object.fromEntries(['Res', 'PicRes', 'Focus', 'Anchor', 'Band', 'Whole', 'S', 'Px', 'Seed', 'Pic', 'Light', 'Depth', 'Turn', 'Live', 'Left', 'Wide', 'Deep']
      .map((n) => [n, gl.getUniformLocation(prog, `u${n}`)]));
    tex = gl.createTexture();                                  // stands in until a picture has loaded
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([11, 17, 24, 255]));
    pics.forEach((p) => { p.tex = null; p.more = null; p.scene = null; if (p.img) p.tex = upload(p.img); if (p.left) p.more = upload(p.left); });
    room = null; eyes = null;
    import('./live/eyes.js').then((m) => m.createEyes(gl)).then((e) => { eyes = e; draw(); }, (err) => console.warn('no blinking:', err.message));
    pics.forEach((p, i) => { if (p.make) wake(i); });
  }
  function upload(img) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  // the two drawings a live scene makes, in the picture's own pixels: the picture with its moving things, and the light
  let room = null, eyes = null;
  function makeRoom() {
    const target = (depth) => {
      const t = gl.createTexture(), f = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA8, 1536, 1024);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      if (depth) { const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, 1536, 1024); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); }
      return { t, f };
    };
    room = { paint: target(true), light: target(false), read: gl.createFramebuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  const now = { i: 0, s: 1 }, pointer = { x: 0, y: 0, tx: 0, ty: 0, seen: -1e9 };
  let dead = false, clock = 0, heard = null;
  function draw(dt = 0) {
    if (dead) return;
    const p = pics[now.i], has = !!(p && p.tex), live = has && p.scene && now.s < 0.97 && !tired;
    let picture = has ? p.tex : tex;
    const awake = has && eyes && now.s < 0.97 && !tired, shut = awake ? eyes.step(dt, now.s) : 0;       // how closed his eyes are
    const scene = live ? p.scene : null;
    if (scene) { clock += dt; p.shown = Math.min(1, p.shown + dt * 1.6); scene.step(dt, pointer); }
    if (scene || shut > 0) {
      if (!room) makeRoom();
      gl.viewport(0, 0, 1536, 1024); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (scene?.paint || shut > 0) {                       // the picture again, with what moves in it
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, room.read); gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, p.tex, 0);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, room.paint.f); gl.blitFramebuffer(0, 0, p.img.naturalWidth, p.img.naturalHeight, 0, 0, 1536, 1024, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, room.paint.f);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        scene?.paint?.();
        if (shut > 0) eyes.draw(now.i, shut);               // last: nothing passes in front of his face
        picture = room.paint.t;
        if (now.s > 0.0005) { gl.bindTexture(gl.TEXTURE_2D, picture); gl.generateMipmap(gl.TEXTURE_2D); }
      }
      if (scene) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, room.light.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); scene.light();
        gl.bindTexture(gl.TEXTURE_2D, room.light.t); gl.generateMipmap(gl.TEXTURE_2D);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND);
    }
    gl.useProgram(prog); gl.bindVertexArray(vao);
    gl.viewport(0, 0, canvas.width, canvas.height);
    [picture, live ? room.light.t : tex, live ? p.depth : tex, p?.more || tex].forEach((t, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); });
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.Pic, 0); gl.uniform1i(u.Light, 1); gl.uniform1i(u.Depth, 2); gl.uniform1i(u.Left, 3);
    const narrow = isNarrow();
    const calm = Math.max(0, Math.min(1, (performance.now() - pointer.seen) / 1500 - 1));    // with no pointer it sways by itself
    pointer.x += (pointer.tx * (1 - calm) - pointer.x) * Math.min(1, dt * 4); pointer.y += (pointer.ty * (1 - calm) - pointer.y) * Math.min(1, dt * 4);
    const k = live ? p.shown * (1 - now.s) : 0;
    gl.uniform3f(u.Turn, k * (-0.020 * pointer.x + 0.0075 * Math.sin(clock * 0.45)), k * (-0.013 * pointer.y + 0.004 * Math.sin(clock * 0.31 + 1)), p?.focus ?? 0);
    gl.uniform1f(u.Live, live ? p.shown * (1 - now.s) ** 2 : 0);
    gl.uniform1f(u.Wide, has && p.more && !narrow ? 1 / 3 : 0); gl.uniform1f(u.Deep, lefts[now.i] ? 1 / 3 : 0);
    gl.uniform2f(u.Res, canvas.width, canvas.height);
    gl.uniform2f(u.PicRes, has ? p.img.naturalWidth : 16, has ? p.img.naturalHeight : 9);
    gl.uniform1f(u.Focus, narrow ? faces[now.i][2] ?? faces[now.i][0] : faces[now.i][0]);
    gl.uniform1f(u.Anchor, narrow ? 0.5 : faces[now.i][1]);
    gl.uniform1f(u.Band, narrow ? 0.54 : 1);
    gl.uniform1f(u.Whole, now.i > 0 ? 1 : 0);              // the portrait may be cropped; the systems may not
    gl.uniform1f(u.S, has ? now.s : 1);
    gl.uniform1f(u.Px, Math.max(1, Math.round((canvas.width / canvas.clientWidth) * 1.5)));
    gl.uniform1f(u.Seed, now.i + 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (live || awake) run();
  }

  // a live picture keeps drawing, at most 60 times a second, while it is on screen.
  // A computer that cannot keep up gets the still picture.
  let raf = 0, last = 0, onScreen = true, slow = 0, tired = false;
  function run() {
    if (raf || !onScreen) return;
    raf = requestAnimationFrame(function tick(t) {
      raf = 0;
      const gap = t - last;
      if (gap < 12) { run(); return; }
      last = t;
      if (gap < 400) { slow = Math.max(0, slow + (gap > 40 ? 1 : -0.5)); if (slow > 60) tired = true; }
      draw(Math.min(0.05, gap / 1000));
    });
  }
  new IntersectionObserver((es) => { onScreen = es[es.length - 1].isIntersecting; if (onScreen) draw(); }).observe(canvas);
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1; pointer.ty = (e.clientY / window.innerHeight) * 2 - 1; pointer.seen = performance.now();
  }, { passive: true });

  async function wake(i) {
    const p = pics[i];
    const img = new Image(); img.src = `home/media/live/${i}-depth.webp`;
    await Promise.all([img.decode(), load(i)]);
    if (dead || p.scene) return;
    const scene = await p.make(gl, p.tex, (what, v) => { if (heard && p.scene && now.i === i && now.s < 0.05) heard(what, v); });
    if (dead) return;
    p.depth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, p.depth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    p.scene = scene; p.shown = 0;
    if (now.i === i) draw();
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    pics.forEach((p, i) => { if (p.img) more(i); });          // a window that was narrow until now
    draw();
  }

  const isNarrow = () => canvas.clientWidth < 900;            // the same breakpoint as home.css
  const asked = new Map();
  function more(i) {                                          // the piece on the left: a phone never needs it
    if (!lefts[i] || isNarrow()) return Promise.resolve();
    if (!asked.has(i)) {
      const img = new Image(); img.src = lefts[i];
      asked.set(i, img.decode().then(() => { pics[i].left = img; if (!dead) pics[i].more = upload(img); if (now.i === i) draw(); }, () => {}));
    }
    return asked.get(i);
  }

  const loading = new Map();
  function load(i) {
    if (i < 0 || i >= urls.length) return Promise.resolve(false);
    if (!loading.has(i)) {
      loading.set(i, new Promise((done) => {
        const img = new Image();
        img.decoding = 'async';
        const left = more(i);
        img.onload = async () => {
          await Promise.race([left, new Promise((go) => setTimeout(go, 2000))]);     // both together, so the room does not grow in view
          pics[i].img = img;
          if (!dead) pics[i].tex = upload(img);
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
    live(i, make, focus) { pics[i].make = make; pics[i].focus = focus; return wake(i); },
    poke() { pics[now.i].scene?.poke?.(); eyes?.now(); },                // a click on the picture
    status: () => (tired ? '' : pics[now.i].scene?.status?.() || ''),
    hear(fn) { heard = fn; },
    ready: (i) => !!(pics[i] && pics[i].tex),
    set(i, s) {
      if (i === now.i && Math.abs(s - now.s) < 0.0005) return;
      now.i = i; now.s = s;
      draw();
    },
  };
}
