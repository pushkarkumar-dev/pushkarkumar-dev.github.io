// ============================================================
// Home page behaviour.
//
//   nav, Lenis and anchors
//   the stage: a topic or a question -> which picture, and how much noise (home/noise.js draws it)
//   the question box (home/ask: engine, search, drawing), and the same search as a tool for agents
//   sound (home/sound.js), off until it is asked for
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

// ============================================================
// THE STAGE: one screen
// Every .step owns a picture. go() dissolves the picture on screen into
// noise, swaps the copy at the noisiest moment, and lets the next one form.
// ============================================================
const flow = $('#flow');
const stepEls = $$('.step', flow).filter((el) => el.id !== 'answer');
const answerEl = $('#answer');
const PICTURES = stepEls.map((el) => `home/media/me/${el.dataset.step}.webp`);
const LEFTS = PICTURES.map((url, i) => (i ? url.replace('.webp', '-left.webp') : null));     // the room goes on to the left, for wide windows; the portrait fills them by itself

// Where the face is across each picture, and where it goes across a wide screen, clear of the copy.
// A third number is the x to centre on a phone, where the face alone would crop out the subject.
// Measured with a face detector: measure again when a picture changes.
const FACES = [[0.728, 0.74], [0.713, 0.72, 0.75], [0.815, 0.815, 0.74], [0.634, 0.68, 0.7], [0.618, 0.68, 0.72], [0.73, 0.73]];

const rawT = qs.has('t') ? parseFloat(qs.get('t')) : NaN;
const frozenT = Number.isFinite(rawT) ? clamp(rawT, 0, stepEls.length - 1) : null;

const saveData = !!(navigator.connection && navigator.connection.saveData);
let noise = null;
if (!reduced && !saveData && qs.get('still') !== '1') {
  try { noise = createNoise($('#noise'), PICTURES, FACES, LEFTS); } catch (err) { console.warn('noise stage unavailable:', err.message); }
}
root.classList.add(noise ? 'has-noise' : 'has-stills');

// Without the shader: two <img>, cross-faded.
const stills = { front: $('#stillA'), back: $('#stillB'), i: -1 };
function showStill(i) {
  if (i === stills.i) return;
  stills.i = i;
  const next = stills.back;
  next.src = PICTURES[i];
  next.style.setProperty('--left', LEFTS[i] ? `url("${new URL(LEFTS[i], document.baseURI)}")` : 'none');
  next.style.setProperty('--face', `${(FACES[i][2] ?? FACES[i][0]) * 100}%`);
  next.style.setProperty('--shift', `${(FACES[i][1] - FACES[i][0]) * 100}%`);
  next.classList.toggle('is-whole', i > 0);
  next.hidden = false;
  next.classList.add('is-on');
  stills.front.classList.remove('is-on');
  stills.back = stills.front; stills.front = next;
}

const meterBar = $('#meter .meter-bar i');
const meterValue = $('#meterValue');
const meterLive = $('#meterLive');
const topics = $$('#topics button');

let mind = null, sound = null;
const stage = { i: 0, s: noise ? 1 : 0, live: stepEls[0], turn: 0 };
function show(i, s) {
  stage.i = i; stage.s = s;
  if (noise) noise.set(i, s); else showStill(i);
  sound?.noise(i, s);
  window.__stage = { t: i, i, s };
  meterBar.style.transform = `scaleX(${(1 - s).toFixed(3)})`;
  meterValue.textContent = `${Math.round(s * 100)}%`;
}

// noise level from where it is to `to`; a newer change takes over (resolves false)
function fade(to, ms, turn) {
  if (!noise) { show(stage.i, 0); return Promise.resolve(turn === stage.turn); }
  const from = stage.s, t0 = performance.now();
  return new Promise((done) => {
    const tick = (now) => {
      if (turn !== stage.turn) { done(false); return; }
      const x = clamp((now - t0) / ms);
      show(stage.i, from + (to - from) * (to > from ? smooth(0, 1, x) : 1 - Math.pow(1 - x, 2.2)));
      if (x < 1) requestAnimationFrame(tick); else done(true);
    };
    requestAnimationFrame(tick);
  });
}

function reveal(el) {
  for (const s of [...stepEls, answerEl]) s.classList.toggle('is-live', s === el);
  answerEl.hidden = el !== answerEl;
  stage.live = el;
  topics.forEach((b) => b.setAttribute('aria-pressed', String(el !== answerEl && b.dataset.go === (el.id || 'top'))));
  if (!reduced && !el.dataset.counted && el !== answerEl) { el.dataset.counted = '1'; $$('.metrics dd', el).forEach(countUp); }
}

async function go(el, { picture = Number(el.dataset.step), instant = false } = {}) {
  const turn = ++stage.turn;
  mindOff();
  if (noise) noise.load(picture);
  if (instant) { reveal(el); show(picture, 0); return; }
  if (stage.live === el && stage.i === picture && el !== answerEl) { await fade(0, 500, turn); return; }
  if (!(await fade(1, 420, turn))) return;
  reveal(el);
  if (noise) await noise.load(picture);
  if (turn !== stage.turn) return;
  show(picture, noise ? 1 : 0);
  await fade(0, 1500, turn);
}

// once the noise is gone, the corner says what the live picture is doing
setInterval(() => {
  const text = noise && stage.s < 0.01 && !root.classList.contains('is-reading') ? noise.status() : '';
  meterLive.hidden = !text; meterBar.parentElement.hidden = meterValue.parentElement.hidden = !!text;
  if (text && meterLive.textContent !== text) meterLive.textContent = text;
}, 200);
$('#noise').addEventListener('click', () => { if (stage.s < 0.2) { sound?.touched(); noise?.poke(); } });

// The opening: the portrait forms by itself once it has loaded.
reveal(stepEls[0]);
if (noise) {
  noise.load(0).then(() => {
    root.classList.add('is-open'); window.__ready = true;
    if (frozenT !== null || stage.turn) return;
    fade(0, 2200, stage.turn);
  });
  window.addEventListener('load', () => { for (let i = 1; i < PICTURES.length; i++) noise.load(i); });
  // the Sound button appears once its code is here, so the first press works at once
  window.addEventListener('load', async () => {
    try { sound = (await import('./sound.js')).createStageSound($('#sound'), flow); } catch (err) { console.warn('no sound:', err.message); return; }
    noise.hear(sound.scene); $('#sound').hidden = false; root.classList.add('has-sound'); window.__sound = sound;
  });
  // every picture is live (home/live). The numbers are how near his face is in each: that depth stays still.
  const LIVE = [['portrait', 0.996], ['gateway', 0.894], ['serving', 0.933], ['agents', 0.902], ['academy', 0.922], ['scale', 0.965]];
  const wake = async (i) => { try { await noise.live(i, (await import(`./live/${LIVE[i][0]}.js`)).default, LIVE[i][1]); } catch (err) { console.warn(`${LIVE[i][0]} stays still:`, err.message); } };
  noise.load(0).then(async () => { const left = new Set(LIVE.keys()); while (left.size) { const i = left.has(stage.i) ? stage.i : Math.min(...left); left.delete(i); await wake(i); } });   // the one on screen first
} else {
  show(0, 0);
  root.classList.add('is-open');
  window.__ready = true;
}
if (frozenT !== null) {                                     // ?t=2 shows a picture, ?t=2.5 its noise (check-only)
  const i = Math.round(frozenT - 0.01), s = smooth(0, 1, 1 - Math.abs(2 * (frozenT % 1) - 1));
  stage.turn++; reveal(stepEls[i]);
  Promise.resolve(noise?.load(i)).then(() => show(i, s));
}

topics.forEach((b) => b.addEventListener('click', () => {
  const el = b.dataset.go === 'top' ? stepEls[0] : $(`#${b.dataset.go}`);
  go(el);
  history.replaceState(null, '', b.dataset.go === 'top' ? location.pathname + location.search : `#${b.dataset.go}`);
  toStage();
}));
// on a phone the picture is above the copy: bring it back into view
function toStage() { if (window.scrollY > 40 || matchMedia('(max-width: 899.98px)').matches) { if (lenis) lenis.scrollTo(0, { duration: 0.8 }); else window.scrollTo(0, 0); } }

// ============================================================
// THE QUESTION BOX: home/ask holds the model, the search and the drawing.
// Nothing of it loads before the first question.
// ============================================================
const askForm = $('#ask'), askInput = $('#askInput'), askNote = $('#askNote');
function mindOff() { root.classList.remove('is-reading'); mind?.cancel(); }
$('#dock').hidden = false;

const gpuHere = 'gpu' in navigator && !saveData;
const NOTE = gpuHere ? 'A small AI model reads your question on your own graphics card. It downloads once (23 MB), and your question never leaves this page.'
  : 'Finds the answer in my own words. Your question never leaves this page.';
askNote.textContent = NOTE;

const mindArea = (W, H) => (W < 900 ? { x: 20, y: 64, w: W - 40, h: window.innerHeight * 0.39 - 84 } : (() => {
  const side = Math.max(0, (W - 2 * H) / 2), f = W - 2 * side;
  return { x: side + f * 0.6, y: H * 0.14, w: f * 0.36, h: H * 0.7 };
})());

let plain = !gpuHere, busy = 0;
async function ask(question) {
  const id = ++busy, turn = ++stage.turn;
  mindOff(); toStage();
  askForm.classList.add('is-busy');
  fade(1, 420, turn);
  const { search } = await import('./ask/ask.js');
  const late = () => id !== busy;
  let a;
  try {
    let skip;
    const skipped = new Promise((r) => { skip = r; });
    const said = document.createTextNode(''), b = document.createElement('button');
    b.type = 'button'; b.className = 'link'; b.textContent = 'Use plain search instead';
    b.addEventListener('click', () => { plain = true; skip(); });
    const note = (p) => {
      if (late() || plain) return;
      said.data = p < 1 ? `Getting the model, ${Math.round(p * 100)}%. ` : 'Starting the model on your graphics card. ';
      if (!b.isConnected) askNote.replaceChildren(said, b);
    };
    const model = plain ? null : search(question, { onProgress: note }).catch((err) => { console.info('plain search:', err.message); return null; });
    a = (model && await Promise.race([model, skipped])) || await search(question, { model: false });
  } catch {
    if (!late()) { askNote.textContent = 'The search could not load. My email is at the end of the page.'; askForm.classList.remove('is-busy'); go(stepEls[0]); }
    return;
  }
  if (late()) return;
  askNote.textContent = NOTE;
  if (a.run && turn === stage.turn) {
    const m = await import('./ask/mind.js');
    mind ??= m.createMind($('#mind'));
    if (late() || turn !== stage.turn) { askForm.classList.remove('is-busy'); return; }
    root.classList.add('is-reading');
    await mind.play(a.run, { area: mindArea, still: reduced });
    if (reduced) await new Promise((r) => setTimeout(r, 1200));
  }
  askForm.classList.remove('is-busy');
  if (late() || turn !== stage.turn) return;
  fill(question, a);
  if (a.best) sound?.found();
  await go(answerEl, { picture: a.best ? a.best.scene : 0 });
}

function fill(question, a) {
  const link = (p, text) => { const l = document.createElement('a'); l.href = p.href; l.textContent = text; if (/^http/.test(p.href)) { l.target = '_blank'; l.rel = 'noopener'; } else l.addEventListener('click', follow); return l; };
  $('#answerAsked').textContent = question;
  $('#answerText').textContent = a.best ? a.best.text : "That isn't on this page, and I won't guess. Email me and I'll answer it myself.";
  $('#answerText').classList.toggle('is-long', !!a.best && a.best.text.length > 260);
  $('#answerFacts').replaceChildren(...(a.best?.facts || []).map((f) => { const li = document.createElement('li'); li.textContent = f; if (f === a.best.fact) li.className = 'is-hit'; return li; }));
  $('#answerFrom').replaceChildren(a.best ? link(a.best, `From ${a.best.from}`) : Object.assign(document.createElement('a'), { href: 'mailto:pushkarkumar1005@gmail.com', textContent: 'Email me' }));
  $('#answerRun').textContent = a.run
    ? `Read by a 22.7 million parameter model on your ${a.gpu ? `${a.gpu} ` : ''}GPU in ${a.run.ms.toFixed(1)} ms. The engine is WebGPU code written for this page, with no AI library.`
    : 'Found by plain word search.';
  $('#answerMore').replaceChildren(...a.more.map((p) => { const li = document.createElement('li'); li.append(link(p, `Also close: ${p.from}`)); return li; }));
}

askForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = askInput.value.trim() || askInput.placeholder;
  askInput.value = q; askInput.blur();
  ask(q);
});

// For AI agents in the browser (WebMCP, window.toolManager): the same search, as a tool.
if (window.toolManager?.registerTool) {
  window.toolManager.registerTool({
    name: 'search_pushkar_kumar',
    naturalLanguageProperties: {
      description: 'Search the experience, projects and skills of Pushkar Kumar, AI infrastructure engineer. Returns passages from this page, word for word, with their links.',
      inputSchema: { type: 'object', properties: { question: { type: 'string', description: 'What you want to know' } }, required: ['question'] },
    },
    execute: async ({ question }) => {
      const a = await (await import('./ask/ask.js')).search(String(question).slice(0, 300), { model: false });
      return JSON.stringify([a.best, ...a.more].filter(Boolean).map((p) => ({ text: p.text, numbers: p.facts, source: p.from, link: new URL(p.href, location.href).href })));
    },
  }).catch((err) => console.info('agent tool not registered:', err.message));
}

// ============================================================
// THE FRAME LOOP: smooth scrolling, and the nav's colours
// ============================================================
const lab = $('#lab');                                       // night runs on through the lab
let lastY = -1;
function frame(time) {
  if (lenis) lenis.raf(time);
  const y = window.scrollY;
  if (y !== lastY) {
    lastY = y;
    const theme = y + nav.offsetHeight >= lab.offsetTop + lab.offsetHeight ? 'paper' : 'night';
    if (nav.dataset.theme !== theme) nav.dataset.theme = theme;
    nav.classList.toggle('scrolled', y > 8);
  }
  requestAnimationFrame(frame);
}

// ============================================================
// ANCHORS
// A topic opens on the stage; a case further down is flagged for a moment.
// ============================================================
let userScrolled = false;
for (const ev of ['wheel', 'touchmove', 'keydown']) window.addEventListener(ev, () => { userScrolled = true; }, { passive: true, once: true });

const flag = (el) => {
  if (!el.classList.contains('case')) return;
  el.classList.add('is-flagged');
  setTimeout(() => el.classList.remove('is-flagged'), 1800);
};
const targetY = (target) => Math.max(0, target.getBoundingClientRect().top + window.scrollY - nav.offsetHeight - (target.matches('.section') ? -1 : 16));   // a section starts right under the nav

function goTo(target, { instant = false } = {}) {
  const pane = target.closest('[data-tab][hidden]');
  if (pane) $(`#tab-${pane.id}`).click();
  if (target.matches('.paper-case')) { showCase(target); target = $('#work'); } else if (target.id === 'experience') target = $('#work');
  const onStage = target.id === 'top' ? stepEls[0] : stepEls.includes(target) ? target : null;
  if (onStage) go(onStage, { instant });
  const y = onStage ? 0 : targetY(target);
  if (lenis && !instant) lenis.scrollTo(y, { duration: clamp(0.9 + Math.abs(y - window.scrollY) / 9000, 1.2, 2.6), onComplete: () => { if (onStage) return; flag(target); const now = targetY(target); if (Math.abs(now - y) > 6) lenis.scrollTo(now, { duration: 0.5 }); } });   // a part above may have loaded on the way
  else { jumpTo(y); if (!onStage) flag(target); }
  return y;
}

function follow(e) {
  const id = e.currentTarget.getAttribute('href');
  if (id.length < 2) return;
  const target = $(id);
  if (!target) return;
  e.preventDefault();
  setMenu(false);
  userScrolled = true;
  goTo(target);
  history.replaceState(null, '', id === '#top' ? location.pathname + location.search : id);
  if (id === '#top') return;
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', follow));

// Arriving with a hash (other pages link to #work, #lab, …): land on it once the layout has settled
let lastHash = -1;                                           // and again as the parts above it load, unless the visitor has moved
function settleHash() {
  if (userScrolled || frozenT !== null || location.hash.length < 2) return;
  let target = null;
  try { target = $(location.hash); } catch { /* not a selector */ }
  if (target && target !== answerEl) { lastHash = goTo(target, { instant: true }); }
}

// ============================================================
// PRODUCTION SYSTEMS: a role on the left picks its case and its running system
// ============================================================
const cases = $$('.paper-case'), roles = $$('#experience h3 a[href^="#case-"]');
let systems = null;
function showCase(c) {
  cases.forEach((x) => x.classList.toggle('is-on', x === c));
  roles.forEach((a) => { const on = a.hash === `#${c.id}`; a.closest('li').classList.toggle('is-on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  if (!reduced && !c.dataset.counted && systems) { c.dataset.counted = '1'; $$('.metrics dd:not(.grow):not(.dots)', c).forEach(countUp); requestAnimationFrame(() => c.classList.add('is-seen')); }
  systems?.show(c);
  const li = $('#experience li.is-on'), list = li.parentElement;                 // on a phone the roles are a row that slides
  if (list.scrollWidth > list.clientWidth + 4) list.scrollTo({ left: li.offsetLeft - 24, behavior: reduced || !systems ? 'auto' : 'smooth' });
}
showCase($('#case-fraud'));                                // live ML first
roles.forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault(); e.stopImmediatePropagation();
  showCase($(a.hash)); history.replaceState(null, '', a.hash);
}, true));

// ============================================================
// THE PARTS BELOW THE STAGE: each loads when it is close
// ============================================================
// one lab demo at a time: every [data-tab] block becomes a tab
(() => {
  const host = $('#labTabs'), panes = $$('[data-tab]', lab);
  const pick = (k, focus) => panes.forEach((p, i) => { p.hidden = i !== k; tabs[i].setAttribute('aria-selected', String(i === k)); tabs[i].tabIndex = i === k ? 0 : -1; if (focus && i === k) tabs[i].focus(); });
  const tabs = panes.map((p, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = p.dataset.tab; b.id = `tab-${p.id}`;
    b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', p.id); p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id);
    b.addEventListener('click', () => pick(i));
    b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + panes.length) % panes.length, true); } });
    return b;
  });
  host.setAttribute('role', 'tablist'); host.setAttribute('aria-label', 'AI lab'); host.append(...tabs); host.hidden = false; pick(0);
})();

function near(el, load) {
  const go = () => load().catch((err) => { console.warn('part not loaded:', err.message); el.classList.add('is-missing'); });
  if (!('IntersectionObserver' in window)) { go(); return; }
  const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '1200px 0px' });
  io.observe(el);
}
near(lab, () => import('./lab.js').then((m) => { m.initRace($('#race')); return m.initGateway($('#sim')); }));
near($('#work'), () => import('./systems.js').then((m) => { systems = m.initSystems($('.paper-cases')); showCase($('.paper-case.is-on')); }));
near($('#teaching'), () => import('./fit.js').then((m) => m.initFit($('#fit'))));

// ============================================================
// PRINT
// ============================================================
const printBtn = $('#printBtn');
if (printBtn) printBtn.addEventListener('click', () => { settleCounts(); window.print(); });

// ============================================================
// START
// ============================================================
window.addEventListener('load', () => { settleHash(); for (const ms of [500, 1300, 2600]) setTimeout(() => { if (Math.abs(window.scrollY - lastHash) < 24) settleHash(); }, ms); });
requestAnimationFrame(frame);
