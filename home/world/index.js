// The flow world: a night-shift logistics network from port to doorstep, drawn with three.js
// on WebGPU (WebGL 2 where WebGPU is missing). The page drives it with one number, the
// journey; see PLAN.md for the contract.
import * as THREE from 'three/webgpu';
import * as tsl from 'three/tsl';
import { pass, mrt, output, emissive, uniform, screenUV, mix, float, smoothstep, max, vec4 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { U, PALETTE, makeMaterials, signalMaterial, G, rng } from './kit.js';
import { STATIONS, placement, buildStrip, buildParcels, buildGround, buildPool, buildFarLights } from './route.js';
import { buildKeys, sampleJourney, dawnAt } from './camera.js';

// Parcels are seeded in route order (instance i sits at i / count along the route), so drawing fewer
// of them does not thin the stream: it empties the end of the route (delay detection and the
// doorstep) for the first minutes. Every tier therefore draws them all; 820 boxes cost next to nothing.
const TIERS = {
  high:     { dpr: 2,    shadow: 2048, parcels: 820, pointLights: true },
  balanced: { dpr: 1.5,  shadow: 2048, parcels: 820, pointLights: true },
  fast:     { dpr: 1,    shadow: 1024, parcels: 820, pointLights: false },
};
const ORDER = ['high', 'balanced', 'fast'];

const NIGHT = {
  bg: new THREE.Color(PALETTE.night), sky: new THREE.Color(0x6D90BC), floor: new THREE.Color(0x18222E),
  hemi: 2.4, key: new THREE.Color(0xA9C6FF), keyI: 2.6, fill: 0.9, dir: new THREE.Vector3(0.55, 1, 0.3).normalize(),
  fogNear: 70, fogFar: 300, bloom: 0.6,
};
const DAY = {
  bg: new THREE.Color(PALETTE.paper), sky: new THREE.Color(0xFFFFFF), floor: new THREE.Color(0xC9CFD5),
  hemi: 3.4, key: new THREE.Color(0xFFF2E0), keyI: 3.6, fill: 0.5, dir: new THREE.Vector3(0.86, 0.36, 0.3).normalize(),
  fogNear: 90, fogFar: 380, bloom: 0.12,
};

function placeholder(ctx) {
  // Stands in for a station whose module is missing: a plain block, so the world still reads.
  const { THREE: T, M, G: g, built } = ctx;
  const group = new T.Group();
  const b = new g.Batch(M);
  b.box('clay', 9, 5, 7, 0, 0, -3.5);
  b.box('clayLight', 4, 2.4, 4, 2, 5, -3.5);
  if (built) b.box('signal', 9.2, 0.5, 0.3, 0, 4.2, 0.1);
  b.build(group);
  return { group, anchor: new T.Vector3(0, 9, -3) };
}

export async function createWorld(opts = {}) {
  const { canvas, labels = [], reducedMotion = false, forceWebGL = false } = opts;
  if (!canvas) throw new Error('createWorld needs a canvas');

  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL, powerPreference: 'high-performance' });
  await renderer.init();
  const backend = renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2';
  renderer.toneMapping = THREE.NoToneMapping;     // authored colours reach the screen unchanged: the page's paper and yellow stay exact
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  let tierName = ORDER.includes(opts.quality) ? opts.quality : (backend === 'webgpu' ? 'high' : 'balanced');
  const autoQuality = !ORDER.includes(opts.quality);
  if (autoQuality && matchMedia('(pointer: coarse)').matches) tierName = 'balanced';
  let tier = TIERS[tierName];

  /* ------------------------------------------------------------------ scene */
  const scene = new THREE.Scene();
  scene.background = NIGHT.bg.clone();
  scene.fog = new THREE.Fog(NIGHT.bg.clone(), NIGHT.fogNear, NIGHT.fogFar);

  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 1, 900);

  const hemi = new THREE.HemisphereLight(NIGHT.sky.clone(), NIGHT.floor.clone(), NIGHT.hemi);
  const key = new THREE.DirectionalLight(NIGHT.key.clone(), NIGHT.keyI);
  key.castShadow = true;
  key.shadow.mapSize.set(tier.shadow, tier.shadow);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.06;
  const fill = new THREE.DirectionalLight(0xDCE8F5, NIGHT.fill);     // rides with the camera so station fronts always read
  scene.add(hemi, key, key.target, fill, fill.target);

  scene.add(buildGround());
  scene.add(buildStrip());
  const farLights = buildFarLights();
  scene.add(farLights);
  const parcels = buildParcels(TIERS.high.parcels);
  parcels.count = tier.parcels;
  scene.add(parcels);

  /* --------------------------------------------------------------- stations */
  const M = makeMaterials();
  const stations = [];
  await Promise.all(STATIONS.map(async (st, i) => {
    const glow = uniform(1);
    const Mi = { ...M, signal: st.built ? signalMaterial(glow) : null };
    const ctx = { THREE, tsl, M: Mi, U, G, rng: rng(101 + i * 17), built: st.built, glow };
    let made;
    try {
      if (opts.only && opts.only !== st.id) throw new Error('skipped by ?only');
      // two more tries on a dropped connection, a moment apart (with a new URL: a failed import can be remembered)
      const load = (n) => import(`./stations/${st.id}.js${n ? `?again=${n}` : ''}`).catch(async (err) => {
        if (n >= 2) throw err;
        await new Promise((r) => setTimeout(r, 400 * (n + 1)));
        return load(n + 1);
      });
      const mod = await load(0);
      made = mod.default(ctx);
    } catch (err) {
      if (!opts.only) console.warn(`[world] station "${st.id}" is using a placeholder:`, err.message);
      made = opts.only ? { group: new THREE.Group() } : placeholder(ctx);
    }
    const p = placement(i);
    made.group.position.set(p.x, 0, p.z);
    made.group.rotation.y = p.ry;
    made.group.updateMatrixWorld(true);
    scene.add(made.group);
    const anchor = (made.anchor || new THREE.Vector3(0, 9, 0)).clone().applyMatrix4(made.group.matrixWorld);
    const entry = { ...st, index: i, group: made.group, update: made.update, anchor, glow, light: null };
    if (st.built) {
      const pool = buildPool(glow);
      pool.position.set(p.x, 0.05, p.z);
      scene.add(pool);
      const light = new THREE.PointLight(PALETTE.signal, 0, 34, 2);
      light.position.copy(new THREE.Vector3(0, 7.5, 6.5).applyMatrix4(made.group.matrixWorld));
      scene.add(light);
      entry.light = light;
    }
    stations[i] = entry;
  }));

  /* ------------------------------------------------------------ post stack */
  const pipeline = new THREE.RenderPipeline(renderer);
  const scenePass = pass(scene, camera);
  scenePass.setMRT(mrt({ output, emissive }));
  const sceneColor = scenePass.getTextureNode('output');
  const glowOnly = scenePass.getTextureNode('emissive');     // only emissive surfaces bloom; words never do (they are HTML)
  const bloomNode = bloom(glowOnly, NIGHT.bloom, 0.6, 0.0);
  const sum = sceneColor.add(bloomNode);
  // Colours brighter than the screen can show are scaled back by their largest channel, which keeps
  // their hue (glowing yellow stays yellow, it does not clip to lemon). Anything in range is untouched.
  const peak = max(sum.r, max(sum.g, sum.b));
  const lit = vec4(sum.rgb.div(max(peak, 1.0)), 1);
  // A soft vignette by night only; by day the frame edge must equal the page's paper exactly.
  const vig = smoothstep(1.25, 0.35, screenUV.sub(0.5).length().mul(1.6));
  pipeline.outputNode = mix(lit, lit.mul(mix(float(0.62), float(1), vig)), U.night);

  /* ------------------------------------------------------------- state */
  let width = 1, height = 1, tall = 0;
  let keys = buildKeys(0);
  let journeyTarget = Number.isFinite(opts.t) ? opts.t : -1, journey = journeyTarget;
  const focusTarget = new THREE.Vector2(0.5, 0.5), focus = new THREE.Vector2(0.5, 0.5);
  const sway = new THREE.Vector2(), swayTarget = new THREE.Vector2();
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  const _v = new THREE.Vector3(), _right = new THREE.Vector3(), _up = new THREE.Vector3(), _dir = new THREE.Vector3();
  const _c = new THREE.Color();
  let disposed = false, visible = true, running = false, firstFrame = true;
  if (reducedMotion) U.time.value = 31.7;          // a still moment with parcels spread along the whole route
  if (Number.isFinite(opts.time)) U.time.value = opts.time;   // dev harness: a repeatable frame

  function resize() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (w === width && h === height) return;
    width = w; height = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tier.dpr));
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    // Long lens on wide screens. On tall screens widen the vertical field so a station still fits across.
    const needH = THREE.MathUtils.degToRad(41);
    const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(15)) * aspect);
    camera.fov = hfov >= needH ? 30 : Math.min(THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(needH / 2) / aspect)), 74);
    tall = THREE.MathUtils.clamp((1.25 - aspect) / 0.7, 0, 1);
    keys = buildKeys(tall);
    applyFocus(true);
  }

  function applyFocus(now) {
    if (now) focus.copy(focusTarget);
    // Shift the frustum so the look-at point lands at (focus.x, focus.y) on screen.
    camera.setViewOffset(width, height, (0.5 - focus.x) * width, (0.5 - focus.y) * height, width, height);
  }

  function setTier(name) {
    tierName = name; tier = TIERS[name];
    parcels.count = tier.parcels;
    if (key.shadow.mapSize.x !== tier.shadow) {
      key.shadow.mapSize.set(tier.shadow, tier.shadow);
      if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; }
    }
    width = 0; resize();
  }

  /* ------------------------------------------------------------- frame */
  const timer = new THREE.Timer();
  timer.connect(document);
  let slowFrames = 0, counted = 0, acc = 0;

  function frame() {
    if (disposed) return;
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.1);
    resize();
    if (!reducedMotion) U.time.value += dt;

    // journey and focus ease toward their targets; reduced motion jumps
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 5.5);
    journey += (journeyTarget - journey) * k;
    if (Math.abs(journeyTarget - journey) < 1e-4) journey = journeyTarget;
    focus.lerp(focusTarget, reducedMotion ? 1 : 1 - Math.exp(-dt * 4));
    sway.lerp(swayTarget, 1 - Math.exp(-dt * 2.5));

    const dawn = Number.isFinite(opts.dawn) ? opts.dawn : dawnAt(journey);
    U.dawn.value = dawn;

    // camera
    sampleJourney(keys, journey, camPos, camLook);
    const dist = camPos.distanceTo(camLook);
    _dir.subVectors(camLook, camPos).normalize();
    _right.crossVectors(_dir, camera.up).normalize();
    _up.crossVectors(_right, _dir);
    camPos.addScaledVector(_right, sway.x * dist * 0.03).addScaledVector(_up, sway.y * dist * 0.016);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    applyFocus(false);
    camera.updateProjectionMatrix();

    // light: night to day
    scene.background.lerpColors(NIGHT.bg, DAY.bg, dawn);
    scene.fog.color.copy(scene.background);
    scene.fog.near = THREE.MathUtils.lerp(NIGHT.fogNear, DAY.fogNear, dawn);
    scene.fog.far = THREE.MathUtils.lerp(NIGHT.fogFar, DAY.fogFar, dawn);
    hemi.color.lerpColors(NIGHT.sky, DAY.sky, dawn);
    hemi.groundColor.lerpColors(NIGHT.floor, DAY.floor, dawn);
    hemi.intensity = THREE.MathUtils.lerp(NIGHT.hemi, DAY.hemi, dawn);
    key.color.lerpColors(NIGHT.key, DAY.key, dawn);
    key.intensity = THREE.MathUtils.lerp(NIGHT.keyI, DAY.keyI, dawn);
    fill.intensity = THREE.MathUtils.lerp(NIGHT.fill, DAY.fill, dawn);
    bloomNode.strength.value = THREE.MathUtils.lerp(NIGHT.bloom, DAY.bloom, dawn);
    farLights.visible = dawn < 0.995;
    _v.lerpVectors(NIGHT.dir, DAY.dir, dawn).normalize();

    // one shadow frustum sized to what the camera sees, snapped to whole texels so edges do not shimmer
    const half = THREE.MathUtils.clamp(dist * 0.8, 30, 170);
    const sc = key.shadow.camera;
    if (sc.right !== half) { sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 1; sc.far = 620; sc.updateProjectionMatrix(); }
    const texel = (half * 2) / tier.shadow;
    const cx = Math.round(camLook.x / texel) * texel, cz = Math.round(camLook.z / texel) * texel;
    key.target.position.set(cx, 0, cz);
    key.position.set(cx, 0, cz).addScaledVector(_v, 300);
    fill.target.position.copy(camLook);
    fill.position.copy(camPos);

    // stations: glow, their own little animations, and the yellow lamps
    for (const st of stations) {
      if (st.built) {
        const near = Math.max(0, 1 - Math.abs(journey - st.index));
        const breathe = reducedMotion ? 1 : 0.94 + 0.06 * Math.sin(U.time.value * 1.3 + st.index);
        st.glow.value = (0.86 + 0.14 * near) * breathe;
        // Never switched off at dawn (intensity already falls to zero): a change in the set of lights
        // makes the renderer rebuild every lit material's shader, a freeze of about 0.45 s as day arrives.
        st.light.visible = tier.pointLights;
        st.light.intensity = 300 * (1 - dawn) * st.glow.value;
      }
      if (st.update) st.update(U.time.value, dt);     // a pure function of the clock: a frozen clock gives a still pose
    }

    placeLabels();
    pipeline.render();

    if (firstFrame) { firstFrame = false; window.__ready = true; canvas.dispatchEvent(new CustomEvent('world:ready', { bubbles: true })); }

    // drop a quality tier by itself after a run of slow frames
    if (autoQuality && tierName !== 'fast') {
      counted++; acc += dt;
      if (counted === 120) {
        const avg = acc / counted;
        slowFrames = avg > 0.024 ? slowFrames + 1 : 0;
        counted = 0; acc = 0;
        if (slowFrames >= 2) { slowFrames = 0; setTier(ORDER[ORDER.indexOf(tierName) + 1]); }
      }
    }
  }

  /* ------------------------------------------------------------ labels */
  const labelEls = Array.from(labels);
  const labelW = new Map();
  let labelTick = 0;
  // In the opening wide shot the page's headline sits over the world. A label that would land on
  // those words is hidden instead (opts.avoid: the elements to keep clear of).
  const avoidEls = opts.avoid ? Array.from(opts.avoid) : [];
  const avoidRects = [];
  function placeLabels() {
    avoidRects.length = 0;
    if (avoidEls.length && journey < -0.45) {
      const c = canvas.getBoundingClientRect();
      for (const el of avoidEls) {
        const r = el.getBoundingClientRect();
        if (r.width) avoidRects.push([r.left - c.left - 12, r.top - c.top - 8, r.right - c.left + 12, r.bottom - c.top + 8]);
      }
    }
    // Widths are read rarely (layout reads are not free) and used to keep labels inside the frame.
    if (labelTick++ % 45 === 0) for (const el of labelEls) labelW.set(el, (el.firstElementChild || el).offsetWidth || labelW.get(el) || 120);
    for (const el of labelEls) {
      const st = stations[Number(el.dataset.station)];
      if (!st) continue;
      _v.copy(st.anchor).project(camera);
      const near = Math.abs(journey - st.index);
      // The four built systems are named in the wide shots; every station is named as the camera reaches it.
      const wide = journey < -0.45 || journey > 9.55;
      const show = _v.z < 1 && Math.abs(_v.x) < 0.96 && _v.y < 0.9 && _v.y > -0.9 && (near < 0.62 || (wide && st.built));
      const half = (labelW.get(el) || 120) / 2 + 8;
      const x = Math.min(Math.max((_v.x * 0.5 + 0.5) * width, half), width - half);
      const y = Math.max((-_v.y * 0.5 + 0.5) * height, 112);     // never under the page's nav bar
      let clear = true;
      for (const r of avoidRects) if (x + half > r[0] && x - half < r[2] && y > r[1] && y - 44 < r[3]) { clear = false; break; }
      el.classList.toggle('is-off', !(show && clear));
      el.classList.toggle('is-near', near < 0.5);
      if (show && clear) {
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;   // the anchor point; the page's CSS centres and lifts the chip
      }
    }
  }

  /* ------------------------------------------------------- run / pause */
  function setRunning(on) {
    if (on === running || disposed) return;
    running = on;
    renderer.setAnimationLoop(on ? frame : null);
  }
  const io = new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; setRunning(visible && !document.hidden); }, { rootMargin: '10% 0px' });
  io.observe(canvas);
  const onVis = () => setRunning(visible && !document.hidden);
  document.addEventListener('visibilitychange', onVis);
  const onPointer = (e) => {
    if (reducedMotion || e.pointerType === 'touch') return;
    swayTarget.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  resize();
  setRunning(true);

  const world = {
    backend,
    get quality() { return tierName; },
    get journey() { return journey; },
    setJourney(t) { journeyTarget = Math.min(Math.max(Number(t) || 0, -1), 10); if (reducedMotion) journey = journeyTarget; },
    jumpJourney(t) { world.setJourney(t); journey = journeyTarget; },
    setFocus(fx, fy) { focusTarget.set(fx, fy); },
    stations: stations.map((s) => ({ id: s.id, index: s.index, built: s.built })),
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pointermove', onPointer);
      scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material ?? []].flat()) m.dispose?.(); });
      renderer.dispose();
    },
  };
  window.__app = { renderer, world, scene, camera };
  return world;
}
