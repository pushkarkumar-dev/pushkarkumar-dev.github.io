// ============================================================
// Home page behaviour.
//
//   nav, Lenis and anchors
//   the stage: scroll position -> which picture, and how much noise (home/noise.js draws it)
//   metric counters, the gateway diagram, the experience line, print
//
// Query switches, for checks and captures:
//   ?t=<n>      freeze the stage at n (0..5, n.5 is pure noise between two pictures)
//   ?still=1    plain pictures, no WebGL
//   ?clean=1    hide copy and nav
// ============================================================

import { createNoise } from './noise.js';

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
// THE STAGE
// Every .step owns a picture. While the middle of the screen is inside
// a step's hold zone the picture is clean and its copy is read. Between
// two hold zones t runs from one number to the next: the picture turns
// to noise, and at the halfway point the next one starts to form.
// ============================================================
const flow = $('#flow');
const stepEls = $$('.step', flow);
const PICTURES = stepEls.map((el) => `home/media/me/${el.dataset.step}.webp`);

// Where the face is across each picture, and where it goes across a wide screen, clear of the copy.
// A third number is the x to centre on a phone, where the face alone would crop out the subject.
// Measured with a face detector: measure again when a picture changes.
const FACES = [[0.728, 0.74], [0.713, 0.72, 0.75], [0.815, 0.815, 0.74], [0.634, 0.68, 0.7], [0.618, 0.68, 0.72], [0.73, 0.73]];

const HOLD = { hero: [0, 0.55], case: [0.3, 0.7] };       // fractions of the step's height
const kindOf = (el) => (el.classList.contains('step--hero') ? 'hero' : 'case');

let keys = [];
let flowBottom = 0;
let dirty = true;

function measure() {
  const y0 = window.scrollY;
  keys = stepEls.map((el) => {
    const r = el.getBoundingClientRect();
    const kind = kindOf(el);
    const top = r.top + y0;
    return { el, kind, v: Number(el.dataset.step), top, h: r.height,
      a: top + r.height * HOLD[kind][0], b: top + r.height * HOLD[kind][1] };
  });
  const fr = flow.getBoundingClientRect();
  flowBottom = fr.top + y0 + fr.height;
  dirty = true;
}

// yc: the document y at the middle of the screen
function journeyAt(yc) {
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i], n = keys[i + 1];
    if (yc <= k.b || !n) return k.v;
    if (yc < n.a) return k.v + (yc - k.b) / Math.max(1, n.a - k.b);
  }
  return 0;
}

// the scroll position that puts a step where its copy reads best
function scrollYForStep(el) {
  const k = keys.find((key) => key.el === el);
  if (!k || k.kind === 'hero') return 0;
  const vh = window.innerHeight;
  const pinned = window.matchMedia('(min-width: 900px) and (min-height: 700px)').matches;
  // where the copy is a card, stop as the picture comes clean, with the card still below the face
  return Math.max(0, (pinned ? k.top + k.h / 2 : k.a + vh * 0.05) - vh / 2);
}

const rawT = qs.has('t') ? parseFloat(qs.get('t')) : NaN;
const frozenT = Number.isFinite(rawT) ? clamp(rawT, 0, stepEls.length - 1) : null;

const saveData = !!(navigator.connection && navigator.connection.saveData);
let noise = null;
if (!reduced && !saveData && qs.get('still') !== '1') {
  try { noise = createNoise($('#noise'), PICTURES, FACES); } catch (err) { console.warn('noise stage unavailable:', err.message); }
}
root.classList.add(noise ? 'has-noise' : 'has-stills');

// Without the shader: two <img>, cross-faded.
const stills = { front: $('#stillA'), back: $('#stillB'), i: -1 };
function showStill(i) {
  if (i === stills.i) return;
  stills.i = i;
  const next = stills.back;
  next.src = PICTURES[i];
  next.style.setProperty('--face', `${(FACES[i][2] ?? FACES[i][0]) * 100}%`);
  next.style.setProperty('--shift', `${(FACES[i][1] - FACES[i][0]) * 100}%`);
  next.hidden = false;
  next.classList.add('is-on');
  stills.front.classList.remove('is-on');
  stills.back = stills.front; stills.front = next;
}

// The opening: the portrait forms by itself once it has loaded.
const OPENING = 2200;
let opening = noise && frozenT === null ? 1 : 0;
let openedAt = 0;
if (noise) {
  noise.load(0).then(() => { openedAt = performance.now(); dirty = true; root.classList.add('is-open'); window.__ready = true; });
  window.addEventListener('load', () => { for (let i = 1; i < PICTURES.length; i++) noise.load(i); });
} else {
  root.classList.add('is-open');
  window.__ready = true;
}

const meterBar = $('#meter .meter-bar i');
const meterValue = $('#meterValue');

function update(y, now) {
  const t = frozenT !== null ? frozenT : journeyAt(y + window.innerHeight / 2);
  const i = Math.min(PICTURES.length - 1, Math.round(t));
  let s = smooth(0, 1, 1 - Math.abs(2 * (t - Math.floor(t)) - 1));
  if (opening > 0) {
    const x = openedAt ? clamp((now - openedAt) / OPENING) : 0;
    opening = Math.pow(1 - x, 2.2);
    s = Math.max(s, opening);
    dirty = x < 1;
    if (x >= 1) opening = 0;
  }
  if (noise) noise.set(i, s); else showStill(i);
  window.__stage = { t, i, s };
  meterBar.style.transform = `scaleX(${(1 - s).toFixed(3)})`;
  meterValue.textContent = `${Math.round(s * 100)}%`;

  const theme = y + nav.offsetHeight >= flowBottom ? 'paper' : 'night';
  if (nav.dataset.theme !== theme) nav.dataset.theme = theme;
  nav.classList.toggle('scrolled', y > 8);
}

let lastY = -1;
function frame(time) {
  if (lenis) lenis.raf(time);
  const y = window.scrollY;
  if (y !== lastY || dirty) { lastY = y; dirty = false; update(y, performance.now()); }
  requestAnimationFrame(frame);
}

// ============================================================
// ANCHORS
// A case scrolls so its step sits mid-screen (its picture is then
// clean) and its title is flagged for a moment.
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
      $$('.metrics dd:not(.grow):not(.dots)', entry.target).forEach(countUp);
      entry.target.classList.add('is-seen');
    }
  }, { threshold: 0.35 });
  $$('.panel, .paper-case').forEach((p) => seen.observe(p));
}

// ============================================================
// THE LAB DEMOS: loaded when the lab is close
// ============================================================
(() => {
  const sim = $('#sim'), race = $('#race');
  const load = () => import('./lab.js').then((m) => { m.initRace(race); return m.initGateway(sim); }).catch(() => {});
  if (!('IntersectionObserver' in window)) { load(); return; }
  const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '1200px 0px' });
  io.observe($('#lab'));
})();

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
window.addEventListener('resize', measure);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
window.addEventListener('load', () => { measure(); settleHash(); });
if (frozenT !== null) jumpTo(scrollYForStep(stepEls[Math.round(frozenT)]));
requestAnimationFrame(frame);
