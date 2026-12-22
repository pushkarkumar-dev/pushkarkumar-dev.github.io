// ============================================================
// The lab, live: two small demos on real, recorded numbers.
//
//   initGateway()  replays one batch of four jobs that ran through the gateway
//                  (home/media/lab/batch.json: queue answers, cards, start and end times)
//   initRace()     two servers read the same 32k-token prompt at their measured speeds,
//                  in real time (results: qwen3.8-flash-spark-opencode)
//
// Nothing here talks to the GPUs: the page only plays back what they did.
// ============================================================

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const secs = (s) => `${s < 10 ? s.toFixed(1) : Math.round(s)} s`;
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

// ------------------------------------------------------------
// the gateway replay
// ------------------------------------------------------------
export async function initGateway(root) {
  if (!root) return;
  let B;
  try {
    const r = await fetch('home/media/lab/batch.json');
    if (!r.ok) throw new Error(r.status);
    B = await r.json();
  } catch { return; }                                   // the plain list of workflows stays

  const total = Math.max(...B.jobs.map((j) => j.end));
  const PLAY = 7.5;                                     // seconds the whole batch takes to replay
  const lanesEl = $('.sim-lanes', root), why = $('.sim-why', root), clock = $('.sim-clock', root);
  const out = $('.sim-out', root), canvas = $('.sim-noise', root), media = $('.sim-media', root), cap = $('.sim-cap', root);
  const buttons = new Map();
  let picked = null, t0 = 0, raf = 0;

  // lanes: one per card, one bar per job
  for (const [g, name] of B.gpus.entries()) {
    const lane = el('div', 'sim-lane');
    const label = el('div', 'sim-gpu');
    label.append(el('strong', '', name[0]), el('span', '', name[1]));
    const track = el('div', 'sim-track');
    B.jobs.filter((j) => j.gpu === g).forEach((j) => {
      const bar = el('div', 'sim-bar');
      bar.style.left = `${(j.start / total) * 100}%`;
      bar.style.width = `${((j.end - j.start) / total) * 100}%`;
      bar.append(el('i'), el('span', '', j.name));
      track.append(bar); j.bar = bar;
    });
    lane.append(label, track); lanesEl.append(lane);
  }
  const head = el('div', 'sim-head'); lanesEl.append(head);

  const picks = $('.sim-jobs', root);
  for (const j of B.jobs) {
    const b = el('button', 'sim-job'); b.type = 'button';
    b.append(el('strong', '', j.name), el('span', '', j.ask));
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => run(j));
    picks.append(b); buttons.set(j, b);
  }

  // the result forms out of the same noise as the pictures above
  const cx = canvas.getContext('2d');
  const N = 120; canvas.width = canvas.height = N;
  const px = cx.createImageData(N, N);
  function noise(alpha) {
    for (let i = 0; i < px.data.length; i += 4) {
      const v = 14 + Math.random() * 74;
      px.data[i] = v; px.data[i + 1] = v + 3; px.data[i + 2] = v + 8;
      px.data[i + 3] = Math.random() < alpha ? 255 : 255 * alpha * 0.5;
    }
    cx.putImageData(px, 0, 0);
  }

  function show(j) {
    media.replaceChildren();
    if (j.type === 'image') {
      const im = el('img'); im.src = j.src; im.alt = j.alt; media.append(im);
    } else if (j.type === 'audio') {
      const a = el('audio'); a.src = j.src; a.preload = 'auto';
      const b = el('button', 'sim-play', 'Play the voice'); b.type = 'button';
      const wave = el('div', 'sim-wave');
      j.peaks.forEach((p) => { const i = el('i'); i.style.height = `${Math.max(3, p * 100)}%`; wave.append(i); });
      b.addEventListener('click', () => { if (a.paused) a.play(); else a.pause(); });
      a.addEventListener('play', () => { b.textContent = 'Pause'; });
      a.addEventListener('pause', () => { b.textContent = 'Play the voice'; });
      a.addEventListener('timeupdate', () => {
        const n = (a.currentTime / (a.duration || 1)) * j.peaks.length;
        [...wave.children].forEach((i, k) => i.classList.toggle('is-past', k < n));
      });
      media.append(wave, el('p', 'sim-quote', `“${j.text}”`), b, a);
    } else if (j.type === 'layers') {
      const s = el('div', 'sim-stack'), d = el('div');
      s.setAttribute('role', 'img'); s.setAttribute('aria-label', j.alt);
      j.src.forEach((u, k) => { const im = el('img'); im.src = u; im.alt = ''; im.style.setProperty('--k', k); d.append(im); });
      s.append(d); media.append(s);
    } else {
      const v = el('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.src = j.src; v.poster = j.poster;
      v.setAttribute('aria-label', j.alt);
      if (reduced) v.controls = true; else v.play().catch(() => { v.controls = true; });
      media.append(v);
    }
  }

  function paint(t) {
    head.style.setProperty('--t', clamp(t / total));
    clock.textContent = `${Math.round(Math.min(t, total))} s`;
    for (const j of B.jobs) {
      j.bar.firstChild.style.transform = `scaleX(${clamp((t - j.start) / (j.end - j.start))})`;
      j.bar.classList.toggle('is-done', t >= j.end);
    }
    const j = picked, p = clamp((t - j.start) / (j.end - j.start));
    root.dataset.state = t < j.start ? 'waiting' : p < 1 ? 'running' : 'done';
    canvas.style.opacity = p < 1 ? 1 : 0;
    if (p < 1) noise(1 - p * p * 0.75);
    cap.textContent = t < j.start ? `Waiting for the ${B.gpus[j.gpu][1]} card`
      : p < 1 ? `Running on the ${B.gpus[j.gpu][1]} card, ${secs(t - j.start)}`
      : `Finished in ${secs(j.end - j.start)}. ${j.model}`;
  }

  function run(j) {
    cancelAnimationFrame(raf);
    $$('audio, video', media).forEach((m) => m.pause());
    picked = j;
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === j)));
    B.jobs.forEach((k) => k.bar.classList.toggle('is-picked', k === j));
    why.textContent = j.why;
    root.classList.add('has-run');
    show(j);
    if (reduced) { paint(total); return; }
    t0 = performance.now();
    const tick = (now) => {
      const t = ((now - t0) / 1000) * (total / PLAY);
      paint(t);
      if (t < total) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  $('.sim-note', root).textContent = `A real batch: four jobs sent together on ${B.date}, replayed ${Math.round(total / PLAY)} times faster. All timings are the recorded ones; the queue's reasons are its own, in plain words.`;
  root.hidden = false;
  // the first job runs by itself when the demo comes into view
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting)) return;
      io.disconnect();
      if (!picked) run(B.jobs[0]);
    }, { threshold: 0.35 });
    io.observe(out);
  } else run(B.jobs[0]);
}

// ------------------------------------------------------------
// the race
// ------------------------------------------------------------
const PROMPT = 32768;                                    // tokens
const COLS = 64, ROWS = 16;                              // one cell = 32 tokens

export function initRace(root) {
  if (!root) return;
  const ink = '#15202B', empty = '#D3D8DC', signal = '#FFC628';
  const runs = $$('.race-row', root).map((row) => {
    const c = $('canvas', row);
    const cell = 10, gap = 3;
    c.width = COLS * (cell + gap) - gap; c.height = ROWS * (cell + gap) - gap;
    return { row, cx: c.getContext('2d'), read: Number(row.dataset.read), write: Number(row.dataset.write),
      time: $('.race-time', row), state: $('.race-state', row), fill: row.dataset.mine ? signal : ink, n: -1, cell, gap };
  });
  const btn = $('.race-go', root), skip = $('.race-skip', root), say = $('.race-say', root);
  const last = PROMPT / Math.min(...runs.map((r) => r.read));
  let raf = 0;

  function paint(t) {
    for (const r of runs) {
      const done = PROMPT / r.read;
      const n = Math.floor(clamp(t / done) * COLS * ROWS);
      if (n !== r.n) {
        if (n < r.n || r.n < 0) { r.n = 0; r.cx.fillStyle = empty; cells(r, 0, COLS * ROWS); }
        r.cx.fillStyle = r.fill; cells(r, r.n, n); r.n = n;
      }
      r.time.textContent = `${Math.min(t, done).toFixed(1)} s`;
      r.row.classList.toggle('is-done', t >= done);
      r.state.textContent = t <= 0 ? 'Ready' : t < done ? `Reading, ${Math.round(clamp(t / done) * 100)}%`
        : `First word at ${done.toFixed(1)} s, ${Math.floor((Math.min(t, last) - done) * r.write).toLocaleString('en-US')} tokens written since`;
    }
  }
  function cells(r, a, b) {
    const s = r.cell + r.gap;
    for (let i = a; i < b; i++) r.cx.fillRect((i % COLS) * s, Math.floor(i / COLS) * s, r.cell, r.cell);
  }
  function finish() {
    cancelAnimationFrame(raf); paint(last);
    btn.textContent = 'Run it again'; skip.hidden = true;
    say.textContent = root.dataset.end;
  }
  btn.addEventListener('click', () => {
    if (reduced) { finish(); return; }
    cancelAnimationFrame(raf);
    say.textContent = ''; skip.hidden = false; btn.textContent = 'Restart';
    const t0 = performance.now();
    const tick = (now) => {
      const t = (now - t0) / 1000;
      if (t >= last) { finish(); return; }
      paint(t); raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
  skip.addEventListener('click', finish);
  paint(0);
  root.hidden = false;
}
