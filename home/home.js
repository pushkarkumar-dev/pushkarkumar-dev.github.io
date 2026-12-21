// ============================================================
// Home page behaviour.
//
//   nav, Lenis and anchors
//   the journey: scroll position -> a station number for the world
//   the world: loaded after first paint, with posters as the fallback
//   the rig: a Blender image sequence scrubbed by scroll
//   the film: the generated short, its shot chips and its score
//
// Query switches, for checks and captures:
//   ?t=<n>       freeze the journey at n (-1 hero, 0..9 stations, 10 dawn)
//   ?still=1     poster mode: never load the world
//   ?quality=    high | balanced | fast, passed to the world
//   ?webgl=1     ask the world for its WebGL 2 backend
//   ?clean=1     hide copy, labels and nav (a bare stage, for captures)
//   ?noavatar=1  hide the profile photo
// ============================================================

const root = document.documentElement;
const qs = new URLSearchParams(location.search);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

$('#year').textContent = new Date().getFullYear();

// ============================================================
// NAV: mobile menu and the Learn dropdown
// ============================================================
const nav = $('#nav');
const navToggle = $('#navToggle');
const navLinks = $('#navLinks');

const setMenu = (open) => {
  navLinks.classList.toggle('open', open);
  nav.classList.toggle('menu-open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.textContent = open ? 'Close' : 'Menu';
};
navToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));

const learnDropdown = $('#learnDropdown');
if (learnDropdown) {
  const trigger = $('.nav-dropdown__trigger', learnDropdown);
  const setOpen = (open) => {
    learnDropdown.classList.toggle('open', open);
    trigger.setAttribute('aria-expanded', String(open));
  };
  trigger.addEventListener('click', (e) => { e.stopPropagation(); setOpen(!learnDropdown.classList.contains('open')); });
  document.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setOpen(false); setMenu(false); } });
}

// ============================================================
// SMOOTH SCROLLING (Lenis), skipped for reduced motion
// ============================================================
let lenis = null;
if (!reduced && typeof window.Lenis === 'function') {
  lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
}
const jumpTo = (y) => {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
};

// ============================================================
// THE JOURNEY
// Every .step owns a stretch of the page and a station number.
// While the middle of the screen is inside a step's hold zone the
// journey sits on that number (the camera rests while the copy is
// read); between hold zones it moves on a monotone cubic, so the
// camera glides through the stations I did not build and comes to
// rest on the ones I did.
// ============================================================
const flow = $('#flow');
const stage = $('#stage');
const stepEls = $$('.step', flow);

// hold zone of each kind of step, as fractions of the step's height
const HOLD = { hero: [0, 0.5], pass: [0.5, 0.5], case: [0.3, 0.7], finale: [0.3, 1] };
const kindOf = (el) =>
  el.classList.contains('step--case') ? 'case' :
  el.classList.contains('step--hero') ? 'hero' :
  el.classList.contains('step--finale') ? 'finale' : 'pass';

let keys = [];
let flowBottom = 0;

// where on screen the framed station should sit, per kind of step
function focusOf(kind) {
  const wide = window.innerWidth >= 900 && window.innerHeight >= 700;
  if (kind === 'hero') return window.innerWidth >= 900 ? [0.64, 0.74] : [0.5, 0.8];    // clear of the copy, top left
  if (kind === 'case') return wide ? [0.68, 0.5] : [0.5, 0.25];    // narrow: the station sits above the panel
  if (kind === 'pass') return wide ? [0.56, 0.52] : [0.5, 0.42];
  return [0.5, 0.5];
}

function measure() {
  const y0 = window.scrollY;
  keys = stepEls.map((el) => {
    const r = el.getBoundingClientRect();
    const kind = kindOf(el);
    const [lo, hi] = HOLD[kind];
    const top = r.top + y0;
    return {
      el, kind, v: parseFloat(el.dataset.step),
      top, h: r.height,
      a: top + r.height * lo, b: top + r.height * hi,
      hold: kind !== 'pass', m: 0, focus: focusOf(kind),
    };
  });
  // slope of the journey at each key: zero where the camera rests, the
  // Catmull-Rom slope where it only passes, capped so the curve cannot overshoot
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i], p = keys[i - 1], n = keys[i + 1];
    if (k.hold || !p || !n) { k.m = 0; continue; }
    const dPrev = (k.v - p.v) / Math.max(1, k.a - p.b);
    const dNext = (n.v - k.v) / Math.max(1, n.a - k.b);
    const m = (n.v - p.v) / Math.max(1, n.a - p.b);
    k.m = Math.max(0, Math.min(m, 3 * dPrev, 3 * dNext));
  }
  const fr = flow.getBoundingClientRect();
  flowBottom = fr.top + y0 + fr.height;
  dirty = true;
}

// journey state for a point (document y) at the middle of the screen
function journeyAt(yc) {
  const n = keys.length;
  if (!n) return { t: -1, fx: 0.5, fy: 0.62 };
  const first = keys[0], last = keys[n - 1];
  if (yc <= first.b) return { t: first.v, fx: first.focus[0], fy: first.focus[1] };
  for (let i = 0; i < n - 1; i++) {
    const k0 = keys[i], k1 = keys[i + 1];
    if (yc < k1.a) {
      const L = Math.max(1, k1.a - k0.b);
      const x = clamp((yc - k0.b) / L);
      const x2 = x * x, x3 = x2 * x;
      const t = (2 * x3 - 3 * x2 + 1) * k0.v + (x3 - 2 * x2 + x) * L * k0.m
              + (-2 * x3 + 3 * x2) * k1.v + (x3 - x2) * L * k1.m;
      const f = clamp((t - k0.v) / ((k1.v - k0.v) || 1));
      return {
        t,
        fx: k0.focus[0] + (k1.focus[0] - k0.focus[0]) * f,
        fy: k0.focus[1] + (k1.focus[1] - k0.focus[1]) * f,
      };
    }
    if (yc <= k1.b) return { t: k1.v, fx: k1.focus[0], fy: k1.focus[1] };
  }
  return { t: last.v, fx: last.focus[0], fy: last.focus[1] };
}

const nearestKey = (t) => keys.reduce((best, k) => (Math.abs(k.v - t) < Math.abs(best.v - t) ? k : best), keys[0]);

// the scroll position that puts a step where its copy reads best
function scrollYForStep(el) {
  const k = keys.find((key) => key.el === el);
  if (!k) return 0;
  if (k.kind === 'hero') return 0;
  const vh = window.innerHeight;
  const yc = k.kind === 'finale' ? k.a : k.top + k.h / 2;
  return Math.max(0, yc - vh / 2);
}

const frozenRaw = qs.has('t') ? parseFloat(qs.get('t')) : NaN;
const frozenT = Number.isFinite(frozenRaw) ? clamp(frozenRaw, -1, 10) : null;

// ============================================================
// THE WORLD, and posters when there is none
// ============================================================
const canvas = $('#world');
const posterA = $('#posterA');
const posterB = $('#posterB');
const wantStill = qs.get('still') === '1';
const saveData = !!(navigator.connection && navigator.connection.saveData);

let world = null;
let posterMode = wantStill;
// a phone held upright gets its own opening still (the same media query as the <picture> in index.html)
const heroPoster = () => (window.matchMedia('(max-width: 899.98px) and (orientation: portrait)').matches ? 'hero-m' : 'hero');
const poster = { ok: true, want: heroPoster(), shown: heroPoster(), front: posterA, back: posterB };

const posterName = (t) => (t < -0.5 ? heroPoster() : `station-${clamp(Math.round(t), 0, 9)}`);

function showPoster(name, visible) {
  // by day the stage itself is paper: let the last poster go
  poster.visible = visible;
  poster.front.classList.toggle('is-on', visible && !poster.front.hidden);
  if (!poster.ok || name === poster.want) return;
  poster.want = name;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    if (poster.want !== name) return;
    const { front, back } = poster;
    back.src = img.src;
    back.hidden = false;
    back.classList.toggle('is-on', poster.visible !== false);   // a still that arrives after dawn stays hidden
    front.classList.remove('is-on');
    poster.front = back; poster.back = front; poster.shown = name;
  };
  img.onerror = () => { poster.ok = false; };   // posters come as a set: stop asking
  img.src = `home/media/poster/${name}.webp`;
}

function enterPosterMode() {
  posterMode = true;
  sent.t = null;
  root.classList.add('poster-mode');
  if (posterA.dataset.missing) poster.ok = false;
  posterA.addEventListener('error', () => { poster.ok = false; });
  dirty = true;
  window.__ready = true;      // nothing more will load: tools that wait for the page need not wait for a world
}

async function bootWorld() {
  if (wantStill || saveData) return enterPosterMode();
  try {
    const { createWorld } = await import('./world/index.js');
    const w = await createWorld({
      canvas,
      labels: document.querySelectorAll('.w-label'),
      avoid: document.querySelectorAll('.step--hero .hero-head, .step--hero .lede, .step--hero .hero-key'),
      reducedMotion: reduced,
      quality: qs.get('quality') || 'auto',
      forceWebGL: qs.get('webgl') === '1',
    });
    world = w;
    window.__world = w;
    sent.t = sent.fx = sent.fy = null;      // push the current journey and focus to it
    dirty = true;
    root.classList.add('world-on');
    setTimeout(() => { posterA.hidden = true; posterB.hidden = true; }, 1400);
  } catch (err) {
    console.info('[home] The 3D world did not start; staying on still images.', err);
    enterPosterMode();
  }
}

// ============================================================
// PER-FRAME UPDATE
// ============================================================
const sent = { t: null, fx: null, fy: null };
let dirty = true;
let lastY = -1;
let navTheme = 'night';

function update(y) {
  const vh = window.innerHeight;
  let J;
  if (frozenT !== null) {
    const k = nearestKey(frozenT);
    J = { t: frozenT, fx: k ? k.focus[0] : 0.5, fy: k ? k.focus[1] : 0.5 };
  } else {
    J = journeyAt(y + vh / 2);
  }
  const t = J.t;
  window.__journey = t;

  if (t !== sent.t) {
    sent.t = t;
    if (world) world.setJourney(t);
    root.style.setProperty('--dawn', smooth(9.05, 9.85, t).toFixed(3));   // same two numbers as DAWN in world/camera.js
    root.style.setProperty('--hero', (1 - smooth(-1, -0.35, t)).toFixed(3));
    if (posterMode) showPoster(posterName(t), t < 9.5);
  }
  if (world && (J.fx !== sent.fx || J.fy !== sent.fy)) {
    sent.fx = J.fx; sent.fy = J.fy;
    world.setFocus(J.fx, J.fy);
  }

  // nav: paper text over the night world, ink on paper once it is day or behind us
  const theme = (t > 9.3 || y + nav.offsetHeight >= flowBottom) ? 'paper' : 'night';
  if (theme !== navTheme) { navTheme = theme; nav.dataset.theme = theme; }
  nav.classList.toggle('scrolled', y > 8);

  rig.update(vh);
}

function frame(time) {
  if (lenis) lenis.raf(time);
  const y = window.scrollY;
  if (y !== lastY || dirty) { lastY = y; dirty = false; update(y); }
  requestAnimationFrame(frame);
}

// ============================================================
// ANCHORS
// A case scrolls so its step sits mid-screen (the camera is then
// resting on its station) and its title is flagged for a moment.
// ============================================================
let navTarget = null;       // where an anchor or Tab is taking the page right now
let userScrolled = false;
window.addEventListener('wheel', () => { userScrolled = true; }, { passive: true, once: true });
window.addEventListener('touchmove', () => { userScrolled = true; }, { passive: true, once: true });
window.addEventListener('keydown', () => { userScrolled = true; }, { once: true });

const flag = (el) => {
  if (!el.classList.contains('case')) return;
  el.classList.add('is-flagged');
  setTimeout(() => el.classList.remove('is-flagged'), 1800);
};

function targetY(target, id) {
  if (id === '#top') return 0;
  if (target.classList.contains('step')) return scrollYForStep(target);
  return Math.max(0, target.getBoundingClientRect().top + window.scrollY - (nav.offsetHeight + 16));
}

function goTo(target, id, { instant = false } = {}) {
  const y = targetY(target, id);
  navTarget = target;
  const done = () => { if (navTarget === target) navTarget = null; flag(target); };
  if (lenis && !instant) {
    const dist = Math.abs(y - window.scrollY);
    lenis.scrollTo(y, { duration: clamp(0.9 + dist / 9000, 1.2, 2.6), onComplete: done });
  } else {
    jumpTo(y);
    done();
  }
}

$$('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const target = $(id);
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    userScrolled = true;
    goTo(target, id);
    history.replaceState(null, '', id);
    if (id === '#top') return;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
});

// Tab onto a case: bring its step into view
$$('.step--case').forEach((el) => {
  el.addEventListener('focus', () => {
    if (navTarget === el || !el.matches(':focus-visible')) return;
    userScrolled = true;
    goTo(el, `#${el.id}`);
  });
});

// Arriving with a hash (other pages link to #work, #lab, …): land on it once the layout has settled
function settleHash() {
  if (userScrolled || frozenT !== null || location.hash.length < 2) return;
  let target = null;
  try { target = $(location.hash); } catch { /* not a selector */ }
  if (target) jumpTo(targetY(target, location.hash));
}

// ============================================================
// METRICS: count up once, the first time a panel is in view
// ============================================================
// A number caught mid-count must never reach paper: printing settles every
// counter on its real value and stops new ones from starting.
const counting = new Map();     // dd -> the string it must end on
let printing = false;
function settleCounts() {
  printing = true;
  for (const [dd, final] of counting) dd.textContent = final;
  counting.clear();
}
window.addEventListener('beforeprint', settleCounts);
window.addEventListener('afterprint', () => { printing = false; });
if (window.matchMedia) {
  const mq = window.matchMedia('print');
  const onPrint = (e) => { if (e.matches) settleCounts(); else printing = false; };
  if (mq.addEventListener) mq.addEventListener('change', onPrint); else if (mq.addListener) mq.addListener(onPrint);
}

function countUp(dd) {
  const final = dd.textContent;
  if (printing || counting.has(dd)) return;
  if (/[⁰¹²³⁴-⁹]/.test(final)) return;                 // 10⁹+ stays as written
  const nums = [...final.matchAll(/\d+/g)];
  if (!nums.length) return;
  const last = nums[nums.length - 1];
  const to = parseInt(last[0], 10);
  const from = final.includes('→') && nums.length > 1 ? parseInt(nums[0][0], 10) : 0;
  const head = final.slice(0, last.index), tail = final.slice(last.index + last[0].length);
  dd.style.minWidth = `${Math.ceil(dd.getBoundingClientRect().width)}px`;   // no reflow while digits change
  counting.set(dd, final);
  const t0 = performance.now(), dur = 900;
  const tick = (now) => {
    if (!counting.has(dd)) return;                       // settled for print
    const x = clamp((now - t0) / dur);
    const e = 1 - Math.pow(1 - x, 3);
    if (x >= 1) { dd.textContent = final; counting.delete(dd); return; }
    dd.textContent = head + Math.round(from + (to - from) * e) + tail;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

if (!reduced && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      seen.unobserve(entry.target);
      $$('.metrics dd', entry.target).forEach(countUp);
    }
  }, { threshold: 0.35 });
  $$('.panel').forEach((p) => seen.observe(p));
}

// ============================================================
// THE GATEWAY DIAGRAM: its jobs move only while it is on screen
// ============================================================
(() => {
  const gw = $('#gw');
  if (!gw || reduced || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(([e]) => gw.classList.toggle('is-live', e.isIntersecting), { threshold: 0.1 }).observe(gw);
})();

// ============================================================
// THE RIG: a Blender sequence on a canvas, frame = scroll progress
// ============================================================
const rig = (() => {
  const box = $('#rig');
  const track = $('#rigTrack');
  const frameBox = $('#rigFrame');
  const cv = $('#rigCanvas');
  const posterImg = $('#rigPoster');
  const calloutBox = $('#rigCallouts');
  const callouts = $$('li', calloutBox);
  const base = 'home/media/rig/';
  let live = false, manifest = null, frames = [], started = false;
  let ctx = null, drawn = -1, lastP = -1, cssW = 0, cssH = 0;

  // one still beside the copy; with no still either, the copy stands alone
  const usePoster = () => {
    live = false;
    box.classList.remove('rig--live');
    posterImg.onload = () => { posterImg.hidden = false; box.classList.add('rig--poster'); dirty = true; };
    posterImg.src = `${base}poster.webp`;
  };

  const url = (i) => {
    const small = window.innerWidth < 700 && manifest.mobilePattern;
    const pattern = small ? manifest.mobilePattern : manifest.pattern;
    return base + pattern.replace(/%0(\d)d/, (_, w) => String(i + 1).padStart(+w, '0'));
  };

  function load() {
    if (started) return;
    started = true;
    const n = manifest.count;
    // first frame, then every eighth, then the rest: a coarse film at once, a smooth one soon after
    const order = [0];
    for (let i = 8; i < n; i += 8) order.push(i);
    if (!order.includes(n - 1)) order.push(n - 1);
    for (let i = 1; i < n; i++) if (!order.includes(i)) order.push(i);
    let next = 0;
    const pump = () => {
      if (next >= order.length) return;
      const i = order[next++];
      const img = new Image();
      img.decoding = 'async';
      const done = (ok) => { if (ok) { frames[i] = img; lastP = -1; dirty = true; } pump(); };
      img.onload = () => done(true);
      img.onerror = () => done(false);
      img.src = url(i);
    };
    for (let k = 0; k < 6; k++) pump();
  }

  function nearest(i) {
    if (frames[i]) return i;
    for (let d = 1; d < manifest.count; d++) {
      if (frames[i - d]) return i - d;
      if (frames[i + d]) return i + d;
    }
    return -1;
  }

  function resize() {
    if (!live) return;
    const r = frameBox.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cssW = r.width; cssH = r.height;
    const w = Math.max(1, Math.round(cssW * dpr)), h = Math.max(1, Math.round(cssH * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; drawn = -1; lastP = -1; }
  }

  function update(vh) {
    if (!live) return;
    const r = track.getBoundingClientRect();
    if (r.bottom < -vh || r.top > vh * 2) return;
    if (r.top < vh * 1.6) load();
    const p = clamp(-r.top / Math.max(1, r.height - vh));
    if (p === lastP) return;
    lastP = p;
    const want = Math.round(p * (manifest.count - 1));
    const have = nearest(want);
    if (have >= 0 && have !== drawn) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(frames[have], 0, 0, cv.width, cv.height);
      drawn = have;
    }
    // labels ride the parts, and arrive once the rig has come apart
    const a = manifest.anchors || {};
    const f = have >= 0 ? have : want;
    for (const li of callouts) {
      const pt = a[li.dataset.anchor] && a[li.dataset.anchor][f];
      if (!pt) { li.hidden = true; continue; }
      li.hidden = false;
      li.style.transform = `translate3d(${(pt[0] * cssW).toFixed(1)}px, ${(pt[1] * cssH).toFixed(1)}px, 0)`;
    }
    calloutBox.style.opacity = smooth(0.6, 0.74, p).toFixed(3);
  }

  async function init() {
    // data-rig="off" on #rig: the Blender frames are not rendered yet (see PLAN.md), so ask for nothing
    if (box.dataset.rig === 'off') { box.classList.remove('rig--live'); return; }
    if (reduced) return usePoster();
    try {
      const res = await fetch(`${base}manifest.json`);
      if (!res.ok) { if (res.body) res.body.cancel(); throw new Error(String(res.status)); }
      manifest = await res.json();
      if (!manifest.count || !manifest.pattern) throw new Error('manifest');
    } catch {
      return usePoster();
    }
    frames = new Array(manifest.count);
    ctx = cv.getContext('2d');
    live = true;
    resize();
    if ('ResizeObserver' in window) new ResizeObserver(() => { resize(); dirty = true; }).observe(frameBox);
    dirty = true;
  }

  return { init, update, resize };
})();

// ============================================================
// THE FILM: one video, five shots, an optional score
// ============================================================
async function initFilm() {
  const box = $('#film');
  const video = $('#filmVideo');
  const shotsEl = $('#filmShots');
  const caption = $('#filmCaption');
  const soundBtn = $('#filmSound');
  const base = 'home/media/film/';
  const hide = () => { box.hidden = true; };

  let m = null;
  try {
    const res = await fetch(`${base}manifest.json`);
    if (!res.ok) { if (res.body) res.body.cancel(); return hide(); }
    m = await res.json();
  } catch { return hide(); }
  if (!m || !Array.isArray(m.shots) || !m.shots.length) return hide();

  const file = `${base}${window.innerWidth < 700 ? 'film-540.mp4' : 'film-720.mp4'}`;
  try {
    const head = await fetch(file, { method: 'HEAD' });
    if (!head.ok) return hide();
  } catch { return hide(); }

  const duration = Number(m.duration) || m.shots.length * 5;
  const starts = m.shots.map((s, i) => (Number.isFinite(s.start) ? s.start : (i * duration) / m.shots.length));
  video.poster = `${base}poster.webp`;
  video.src = file;
  video.addEventListener('error', hide, { once: true });

  const fmt = (sec) => {
    const s = Math.round(sec);
    if (s < 60) return `${s} s`;
    const min = Math.floor(s / 60), rest = s % 60;
    return rest ? `${min} min ${rest} s` : `${min} min`;
  };
  const models = m.models || {};
  const made = models.still && models.clip
    ? `Stills from ${models.still}, motion from ${models.clip}${m.score && models.score ? `, score from ${models.score}` : ''}, all generated on the three GPUs.`
    : `Stills${m.score ? ', motion and score' : ' and motion'} generated on the three GPUs.`;
  // how long each shot took to generate, as the filmstrip says it: "still 18 s, motion 2 min 13 s"
  const shotTimes = (s) => {
    const parts = [];
    if (s.still && Number.isFinite(s.still.seconds)) parts.push(`still ${fmt(s.still.seconds)}`);
    if (s.clip && Number.isFinite(s.clip.seconds)) parts.push(`motion ${fmt(s.clip.seconds)}`);
    return parts;
  };

  // the filmstrip: one button per shot (its still, its title, its two generation times)
  const buttons = m.shots.map((s, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    const img = new Image();
    img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.width = 320; img.height = 180;
    img.onerror = () => img.remove();           // no still: the button is its words alone
    img.src = `${base}shot-${Number.isFinite(s.n) ? s.n : i + 1}.webp`;
    const title = document.createElement('span');
    title.className = 'film-shot-title';
    title.textContent = s.title || `Shot ${i + 1}`;
    b.append(img, title);
    const parts = shotTimes(s);
    if (parts.length) {
      const line = document.createElement('span');
      line.className = 'film-shot-times';
      parts.forEach((p, k) => {
        const part = document.createElement('span');
        part.textContent = k < parts.length - 1 ? `${p},` : p;
        if (k) line.append(' ');
        line.append(part);
      });
      b.append(line);
    }
    b.addEventListener('click', () => {
      video.currentTime = starts[i] + 0.01;
      mark(i);
      paint();
      if (!reduced) video.play().catch(() => {});
    });
    li.append(b);
    shotsEl.append(li);
    return b;
  });
  caption.textContent = made;

  // on a narrow screen the strip scrolls sideways; leave it alone while a finger is on it
  let handled = -1e9;
  for (const type of ['pointerdown', 'touchstart', 'wheel']) {
    shotsEl.addEventListener(type, () => { handled = performance.now(); }, { passive: true });
  }

  let current = -1;
  function mark(i) {
    if (i === current) return;
    current = i;
    buttons.forEach((b, k) => {
      if (k === i) b.setAttribute('aria-current', 'true');
      else { b.removeAttribute('aria-current'); b.style.removeProperty('--p'); }
    });
    // keep the playing shot inside the strip (this moves the strip, never the page)
    if (shotsEl.scrollWidth > shotsEl.clientWidth + 4 && performance.now() - handled > 4000) {
      const li = buttons[i].parentElement;
      const x = li.getBoundingClientRect().left - shotsEl.getBoundingClientRect().left + shotsEl.scrollLeft;
      shotsEl.scrollTo({ left: x - (shotsEl.clientWidth - li.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  const shotAt = (time) => { let i = 0; for (let k = 0; k < starts.length; k++) if (time >= starts[k] - 0.02) i = k; return i; };

  // the yellow rule over the playing shot fills as the shot plays
  function paint() {
    mark(shotAt(video.currentTime));
    const t0 = starts[current];
    const t1 = current + 1 < starts.length ? starts[current + 1] : duration;
    buttons[current].style.setProperty('--p', clamp((video.currentTime - t0) / Math.max(0.1, t1 - t0)).toFixed(3));
  }
  let raf = 0;
  const tick = () => { paint(); raf = requestAnimationFrame(tick); };
  video.addEventListener('play', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); });
  video.addEventListener('pause', () => { cancelAnimationFrame(raf); paint(); });
  video.addEventListener('seeked', paint);
  mark(0);

  // score: a separate audio file kept in step with the picture
  let audio = null, soundOn = false, lastTime = 0;
  const sync = () => { if (audio && Math.abs(audio.currentTime - video.currentTime) > 0.3) audio.currentTime = video.currentTime; };
  if (m.score) {
    try {
      const head = await fetch(`${base}score.m4a`, { method: 'HEAD' });
      if (head.ok) {
        audio = new Audio();
        audio.preload = 'none';
        audio.src = `${base}score.m4a`;
        soundBtn.hidden = false;
        soundBtn.addEventListener('click', () => {
          soundOn = !soundOn;
          soundBtn.setAttribute('aria-pressed', String(soundOn));
          soundBtn.textContent = soundOn ? 'Sound off' : 'Sound on';
          if (soundOn) {
            audio.currentTime = video.currentTime;
            video.play().catch(() => {});
            audio.play().catch(() => {});
          } else {
            audio.pause();
          }
        });
      }
    } catch { /* no score: the film stays silent */ }
  }

  video.addEventListener('timeupdate', () => {
    const now = video.currentTime;
    mark(shotAt(now));
    if (audio && soundOn) { if (now < lastTime - 1) audio.currentTime = now; else sync(); }
    lastTime = now;
  });
  video.addEventListener('pause', () => { if (audio) audio.pause(); });
  video.addEventListener('play', () => { if (audio && soundOn) { audio.currentTime = video.currentTime; audio.play().catch(() => {}); } });
  video.addEventListener('seeked', () => { if (audio && soundOn) audio.currentTime = video.currentTime; });

  if (reduced) {
    video.controls = true;       // never plays by itself
  } else if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      }
    }, { threshold: 0.5 }).observe(video);
  }
}

// ============================================================
// PRINT
// ============================================================
// The experience route draws its line once, as the list comes into view (styles: .timeline in home.css).
// Armed only when it can be seen to happen: with motion allowed and an observer to say when.
const routeList = $('#experience .timeline');
if (routeList && !reduced && 'IntersectionObserver' in window) {
  routeList.classList.add('is-armed');
  const routeSeen = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    routeList.classList.add('is-drawn');
    routeSeen.disconnect();
  }, { rootMargin: '0px 0px -25% 0px' });
  routeSeen.observe(routeList);
}

const printBtn = $('#printBtn');
if (printBtn) printBtn.addEventListener('click', () => { settleCounts(); window.print(); });

// ============================================================
// START
// ============================================================
measure();
if ('ResizeObserver' in window) new ResizeObserver(() => measure()).observe($('.steps', flow));
window.addEventListener('resize', () => { measure(); rig.resize(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
window.addEventListener('load', measure);

if (frozenT !== null && keys.length) jumpTo(scrollYForStep(nearestKey(frozenT).el));

requestAnimationFrame(frame);

// the lab's media change the page's height once: settle on the hash after both have reported
Promise.allSettled([rig.init(), initFilm()]).then(() => {
  measure();
  if (frozenT !== null) jumpTo(scrollYForStep(nearestKey(frozenT).el));
  else settleHash();
});

// the world comes after first paint; the poster holds the stage until then
const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
requestAnimationFrame(() => idle(() => bootWorld(), { timeout: 1200 }));

window.__home = { journeyAt, get keys() { return keys; }, get world() { return world; } };
