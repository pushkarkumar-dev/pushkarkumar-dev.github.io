/* The DSA page: a wall of patterns, all running, and a bench where one problem runs step by step. */
import { parse, format, run, signature, toJava, toPlain } from './java.js';
import { createScene, createPainter } from './scene.js';
import { say } from './say.js';
import { CASES } from './cases.js';
import { questions, pitches } from './guess.js';
import { missionTab, fetchMission, solved, TICK } from './mission-tab.js';
import { createSound } from './sound.js';

const $ = (id) => document.getElementById(id), P = window.PROBLEMS, byId = new Map(P.map((p) => [p.id, p]));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
/* pattern: [when to reach for it, the problem on its tile, which part of the picture, name in the menu] */
const WALL = [
  ['Arrays & Hashing', 'You keep asking "have I seen this?"', 1, 'nums'],
  ['Two Pointers', 'Two ends that move toward each other', 11, 'height'],
  ['Sliding Window', 'The longest or shortest stretch that fits a rule', 3, 's'],
  ['Stack', 'The last thing in is the first you need', 901, 'stack'],
  ['Binary Search', 'You can throw away half every time', 153, 'nums'],
  ['Linked List', 'Re-point the arrows, move no data', 92, 'chain'],
  ['Trees', 'Solve the left, solve the right, combine', 98, 'tree'],
  ['Tries', 'Words that share their first letters', 208, 'tree'],
  ['Heap / Priority Queue', 'You only ever need the smallest or largest', 215, 'minHeap'],
  ['Backtracking', 'Try it, go deeper, undo it', 78, 'calls'],
  ['Graphs', 'Things connected to things', 210, 'graph'],
  ['Advanced Graphs', 'Cheapest way from here to everywhere', 743, 'graph'],
  ['1-D DP', 'Each answer is built from the last few', 300, 'nums'],
  ['2-D DP', 'A table where each cell uses its neighbours', 1143, 'dp'],
  ['Intervals', 'Ranges that touch or overlap', 56, 'spans'],
  ['Greedy', 'Take the best step now, never look back', 55, 'nums'],
  ['Math & Geometry', 'Walk the grid in a clever order', 54, 'matrix'],
  ['Bit Manipulation', 'Numbers as switches', 371, 'bits'],
];

/* ---------- one problem, ready to play ---------- */
const parsed = new Map();
function ready(id) {
  if (!parsed.has(id)) { const p = byId.get(id), c = CASES[id]; parsed.set(id, { p, c, sig: signature(c.sig), prog: parse(p.code), main: c.main ? parse(c.main) : null }); }
  return parsed.get(id);
}
function build(id, { args = null, script = null, code = null, mini = false } = {}) {
  const r = ready(id), { c, sig } = r, seen = {}, main = script ? parse(script) : r.main;
  const prog = parse(code || r.p.code);             // a fresh copy: running writes on it
  const vals = (args || c.a).map((v, i) => toJava(v, sig.ps[i].ty, seen));
  const trace = run(prog, sig, vals, { main, quiet: c.quiet && ((get) => get(c.quiet[0]) > c.quiet[1]) });
  const scene = createScene(trace, { prog, main, sig, show: c.show, ans: c.ans, mini });
  return { ...r, prog, main, trace, scene, args, script };
}

/* ---------- a canvas that keeps its size ---------- */
function surface(canvas, pad, most) {
  const g = canvas.getContext('2d'), s = { g, w: 0, h: 0, plan: null, box: null, fit(scene) { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width || !r.height) return false; s.w = r.width; s.h = r.height; const W = Math.round(r.width * d), H = Math.round(r.height * d); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } s.d = d; if (scene) { const iw = s.w - pad * 2, ih = s.h - pad * 2; s.plan = scene.arrange(iw / ih); const k = Math.min(iw / s.plan.w, ih / s.plan.h, most * parseFloat(getComputedStyle(document.documentElement).fontSize) / 16); s.box = { x: (s.w - s.plan.w * k) / 2, y: (s.h - s.plan.h * k) / 2, k }; } return true; }, paint(painter) { g.setTransform(s.d, 0, 0, s.d, 0, 0); g.clearRect(0, 0, s.w, s.h); painter.draw(g, s.box); } };
  return s;
}

/* ---------- the wall ---------- */
const tiles = [];
function makeWall() {
  const box = $('tiles');
  for (const [name, cue, id, pick] of WALL) {
    const n = P.filter((p) => p.pattern === name).length, a = document.createElement('a');
    a.className = 'tile'; a.href = '#' + id; a.innerHTML = `<canvas aria-hidden="true"></canvas><span class="tile-text"><b>${name.replace('&', '&amp;')} <i>${n}</i></b><small>${cue}</small></span>`;
    box.append(a); tiles.push({ id, pick, el: a, canvas: a.firstChild, on: false, next: 300 + Math.random() * 900, i: 0 });
  }
  const io = new IntersectionObserver((l) => l.forEach((e) => { tiles.find((t) => t.el === e.target).on = e.isIntersecting; }), { rootMargin: '60px' });
  tiles.forEach((t) => io.observe(t.el));
}
function tileReady(t) {
  if (t.run) return; t.run = build(t.id, { mini: t.pick }); t.painter = createPainter(); t.face = surface(t.canvas, 14, 1.15);
  if (t.face.fit(t.run.scene)) { t.i = Math.floor(t.run.trace.steps.length * (t.id === 208 ? .72 : t.id === 901 ? .8 : .55)); t.painter.set(t.run.scene.frame(t.i, t.face.plan), true); t.painter.move(0); t.face.paint(t.painter); }
}
function wallTick(dt) {
  let made = 0;
  for (const t of tiles) {
    if (!t.on) continue; if (!t.run) { if (made++) continue; tileReady(t); continue; }
    if (calm.matches) continue;
    t.next -= dt * 1000;
    if (t.next < 0) { t.i = (t.i + 1) % t.run.trace.steps.length; t.painter.set(t.run.scene.frame(t.i, t.face.plan), false); t.next = t.i === t.run.trace.steps.length - 1 ? 2400 : 620 + Math.random() * 160; }
    if (t.painter.move(dt)) t.face.paint(t.painter);
  }
}

/* ---------- the bench ---------- */
let cur = null, at = 0, playing = false, wait = 0, speed = 1, face = null, painter = createPainter();
const sound = createSound(), TABS = ['Code', 'Idea', 'Trap', 'Mission'];
const recall = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };
let guess = recall('study-guess') === '1', offer = recall('study-guess') === null, asks = new Map(), given = new Map(), asking = null, open = 'Code';
const brief = (s) => (s.match(/^O\((?:[^()]|\([^()]*\))*\)/) || [s.split(/ [—(]|[;,] /)[0]])[0];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const KEY = /(\/\/.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])')|\b(int|long|double|char|boolean|void|new|return|if|else|while|for|do|break|continue|class|null|true|false|this|var)\b|\b(\d+[lL]?)\b/g;
const paintCode = (t) => { let o = '', i = 0; t.replace(KEY, (m, c, s, k, n, j) => { o += esc(t.slice(i, j)) + `<span class="${c ? 'c' : s ? 's' : k ? 'k' : 'n'}">${esc(m)}</span>`; i = j + m.length; return m; }); return o + esc(t.slice(i)); };

function showCode() {
  const { lines, place } = format(cur.prog, cur.c.main ? null : cur.c.sig);
  const code = $('code'); code.innerHTML = lines.map((l) => `<span class="ln" style="--t:${l.tab}">${paintCode(l.text)}</span>`).join('');
  cur.lines = [...code.children]; cur.place = place; if (cur.short) for (const i of mission.fresh()) cur.lines[i]?.classList.add('swapped');
}
function rangeIn(el, from, to) {
  const r = document.createRange(), w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n, i = 0, open = false;
  while ((n = w.nextNode())) { const e = i + n.length; if (!open && from <= e) { r.setStart(n, Math.max(0, from - i)); open = true; } if (to <= e) { r.setEnd(n, to - i); return r; } i = e; } return null;
}
function light(st) {
  cur.lines.forEach((l) => l.classList.remove('on')); CSS.highlights?.delete('step'); $('now').textContent = '';
  let n = st.node, pl = n && cur.place.get((st.c && st.node.k !== 'for' ? st.c : n).id); if (!pl) return;
  const el = cur.lines[pl.line]; el.classList.add('on'); $('now').textContent = el.textContent.trim();
  if (window.Highlight) { const r = rangeIn(el, pl.from, pl.to); if (r) CSS.highlights.set('step', new Highlight(r)); }
  const box = $('paneCode'), top = el.offsetTop - box.offsetTop; if (box.scrollHeight > box.clientHeight + 4 && (top < box.scrollTop + 20 || top > box.scrollTop + box.clientHeight - 70)) box.scrollTo({ top: top - box.clientHeight / 2, behavior: calm.matches ? 'auto' : 'smooth' });
}
const pretty = (v) => (v === null ? 'null' : typeof v === 'string' ? (v === '' ? '""' : v) : Array.isArray(v) ? '[' + v.map(pretty).join(', ') + ']' : String(v));
function answer() {
  const { trace, c, sig } = cur; if (trace.error) return null;
  const v = toPlain(c.out ? trace.finals[sig.ps.findIndex((q) => q.n === c.out)] : trace.result); const t = pretty(v); return t.length > 120 ? t.slice(0, 118) + '…' : t;
}
const ending = (n) => {
  if (cur.short) { const { wrong, right } = cur.short, cut = (t) => esc(t.length > 60 ? t.slice(0, 58) + '…' : t), r = `The right answer is ${cut(pretty(right.value))}.`; return wrong.error ? `<b>The shortcut stops here:</b> ${esc(wrong.error)}. ${r}` : `<b>The shortcut says ${cut(answer())}.</b> ${r}`; }
  return `<b>The answer is ${esc(answer())}.</b> ${n - 1} steps${cur.trace.skipped ? `, and ${cur.trace.skipped.toLocaleString('en-US')} quiet ones skipped` : ''}.${given.size ? ` You guessed ${[...given.values()].filter(Boolean).length} of ${given.size} right.` : ''}`;
};
function ring(st) {                               // one soft note for every step: high for a big number, low for a small one
  if (st.kind === 'end') { if (st.error || cur.short) sound.no(); else sound.win(); return; }
  const v = cur.pitch[at]; sound.step(v ?? 0, cur.scene.key.includes(at) ? 'bright' : v === null || st.kind === 'cond' || st.kind === 'jump' ? 'soft' : 'plain');
}
function go(i, instant = false, { hush = instant, lead = '' } = {}) {
  const n = cur.trace.steps.length, auto = playing, held = $('say').contains(document.activeElement); asking = null; at = Math.max(0, Math.min(n - 1, i)); const st = cur.trace.steps[at], box = $('say'); if (at === 0) given.clear();
  painter.set(cur.scene.frame(at, face.plan), instant); face.dirty = true; light(st); if (!hush) ring(st);
  const end = st.kind === 'end', well = end && !st.error && !cur.short; box.className = 'say' + (well ? ' done' : end ? ' bad' : '');
  box.innerHTML = '<span>' + lead + (at === 0 ? (cur.short ? '<b>This is the shortcut,</b> on the input that breaks it. Watch where it goes wrong.' : '<b>The idea:</b> ' + rich(cur.p.coreIdea)) : well || (end && cur.short) ? ending(n) : rich(say(st).replace(/ - /g, ' − ').replace(/\+ −/g, '− '))) + '</span>';
  const more = (t, f) => { const b = document.createElement('button'); b.className = 'pick'; b.type = 'button'; b.textContent = t; b.onclick = f; box.append(b); };
  if (end && cur.short) more('Run the right code on it', leave); else if (well && auto && offer && !guess && asks.size > 1) { offer = false; more('Again, but you guess', () => setGuess(true)); }
  const s = $('scrub'); s.value = at; s.style.setProperty('--p', (n > 1 ? at / (n - 1) * 100 : 0) + '%'); s.setAttribute('aria-valuetext', `Step ${at} of ${n - 1}`); $('count').textContent = `${at} of ${n - 1}`;
  wait = (at === 0 ? 3400 : cur.scene.key.includes(at) ? 1500 : st.kind === 'call' || st.kind === 'jump' ? 850 : 1150); tally(); if (held) $('play').focus();
  if (end) play(false); else if (!playing) label();
}

/* ---------- guess first: the run stops before a check and asks ---------- */
const tally = () => { const l = [...given.values()]; $('score').textContent = !guess || cur.short ? '' : !asks.size ? 'Nothing to guess in this run' : l.length ? `${l.filter(Boolean).length} of ${l.length} right` : ''; };
function onward() { const i = at + 1; if (guess && !cur.short && !asking && asks.has(i) && !given.has(i)) ask(i); else go(i); }
function ask(i) {
  asking = { i, was: playing }; playing = false; const box = $('say'); light(cur.trace.steps[i]); box.className = 'say ask'; box.setAttribute('aria-live', 'polite');
  box.innerHTML = `<span>${rich(asks.get(i).text.replace(/ - /g, ' − '))}</span><span class="picks"><button type="button" class="pick" data-yes="1" title="Or press Y">Yes</button><button type="button" class="pick" data-yes="" title="Or press N">No</button></span>`; label();
}
function reply(yes) {
  const { i, was } = asking, ok = yes === asks.get(i).yes; given.set(i, ok); sound[ok ? 'yes' : 'no']();
  go(i, false, { hush: true, lead: `<b class="${ok ? 'ok' : 'no'}">${ok ? 'Right.' : 'Not this time.'}</b> ` }); wait = ok ? 2000 : 3000; if (was) play(true);
}
function setGuess(on) {
  guess = on; offer = false; keep('study-guess', on ? '1' : '0'); $('guess').setAttribute('aria-pressed', on); if (!cur) return;
  if (!on && asking) { const { was } = asking; go(at, true); if (was) play(true); } else if (on && at >= cur.trace.steps.length - 1 && !cur.short) play(true); else tally();
}
const ICON = { play: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2l12 7-12 7z"/></svg>', pause: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 2h4v14H3zM11 2h4v14h-4z"/></svg>' };
function label() { $('play').innerHTML = playing ? ICON.pause + 'Pause' : ICON.play + (asking ? 'Skip' : at >= cur.trace.steps.length - 1 ? 'Again' : 'Play'); }
function play(on) { if (on && asking) go(asking.i); if (on && at >= cur.trace.steps.length - 1) go(0, true); playing = on; $('say').setAttribute('aria-live', on ? 'off' : 'polite'); label(); }

const toText = (v) => (v && v.find !== undefined && !Array.isArray(v) ? String(v.find) : typeof v === 'string' ? JSON.stringify(v) : JSON.stringify(v));
function fromText(t, was, ty) {
  t = t.trim(); let v;
  try { v = JSON.parse(t.replace(/'/g, '"')); } catch { if (ty.n === 'String' && ty.d === 0) v = t.replace(/^"|"$/g, ''); else throw new Error('Write it like ' + toText(was)); }
  if (was && was.find !== undefined && !Array.isArray(was)) return { find: Number(v) };
  if (Array.isArray(was) !== Array.isArray(v) || (typeof was === 'number') !== (typeof v === 'number')) throw new Error('Write it like ' + toText(was));
  if (ty.n === 'String' && ty.d === 0) v = String(v); return v;
}
function showInputs() {
  const box = $('inputs'), { c, sig } = cur; box.innerHTML = '';
  const field = (n, v) => { const l = document.createElement('label'), i = document.createElement('input'); l.append(n, i); i.value = v; i.name = n; i.spellcheck = false; i.autocomplete = 'off'; i.style.setProperty('--w', Math.min(46, Math.max(5, v.length + 3.5)) + 'ch'); box.append(l); }, a = cur.args || c.a;
  if (c.main) field('Run', (cur.script || c.main).replace(/\s+/g, ' ')); else sig.ps.forEach((q, i) => field(q.n, toText(a[i])));
  const b = document.createElement('button'); b.className = 'btn'; b.type = 'submit'; b.textContent = 'Run my input'; box.append(b);
  const m = document.createElement('p'); m.id = 'note'; m.setAttribute('role', 'status'); box.append(m);
}
function load(id, opt = {}) {
  const fresh = build(id, opt); cur = fresh; cur.short = opt.short || null; cur.pitch = pitches(cur.trace, cur.args || cur.c.a); asks = questions(cur.trace); given.clear(); const { p, trace, scene } = cur;
  if (!opt.keep) {
    document.title = `${p.name}, DSA running`; $('name').textContent = p.name; $('ask').textContent = p.summary || ''; $('pattern').textContent = p.pattern;
    $('facts').innerHTML = `<span><b>${p.difficulty}</b>LeetCode ${p.id}</span><span><b>${esc(brief(p.time))}</b>time</span><span><b>${esc(brief(p.space))}</b>space</span>`;
    $('books').innerHTML = P.filter((q) => q.pattern === p.pattern).map((q) => `<a href="#${q.id}"${q.id === id ? ' aria-current="page"' : ''}>${esc(q.name)}${solved(q.id) ? MARK : ''}</a>`).join(''); const c = $('books').querySelector('[aria-current]'); $('books').scrollLeft = c.offsetLeft - $('books').offsetLeft - 60;
    const li = (l) => l.map((x) => `<li>${esc(x)}</li>`).join('');
    $('paneIdea').innerHTML = `<h3>The idea</h3><p>${esc(p.coreIdea)}</p><p class="hi" lang="hi-Latn">${esc(p.coreIdeaHinglish)}</p><h3>You are looking at this pattern when</h3><ul>${li(p.trigger)}</ul><h3>Step by step</h3><ol>${p.approach.map((x) => `<li><span>${esc(x)}</span></li>`).join('')}</ol><h3>What it costs</h3><ul>${li([`Time: ${p.time}`, `Memory: ${p.space}`])}</ul>`;
    $('paneTrap').innerHTML = `<h3>Easy to get wrong</h3><ul>${li(p.pitfalls)}</ul><h3>Try next</h3><ul class="chips">${p.variants.map((v) => { const m = v.match(/LC\s?(\d+)/), q = m && byId.get(+m[1]); return `<li>${q ? `<a href="#${q.id}">${esc(q.name)}</a>` : esc(v)}</li>`; }).join('')}</ul>`;
    showInputs(); tab('Code'); $('tabMission').hidden = true; mission.clear();
    fetchMission(id).then((m) => { if (!m || cur?.p.id !== id) return; try { mission.show(p, cur.c, cur.sig, m); } catch (e) { console.warn(`Mission ${id}: ${e.message}`); return; } $('tabMission').hidden = false; markTab(id); });
  }
  if (opt.fill) showInputs(); $('undo').hidden = !cur.short; $('guess').hidden = !!cur.short; tab(cur.short ? 'Code' : open);
  showCode(); const s = $('scrub'), n = trace.steps.length; s.max = n - 1; $('marks').innerHTML = n > 3 ? scene.key.slice(0, 60).map((k) => `<i style="left:${k / (n - 1) * 100}%"></i>`).join('') : '';
  painter.clear(); if (!face) face = surface($('stage'), innerWidth < 640 ? 14 : 26, 1.7); face.fit(scene); go(0, true); play(!calm.matches);
}
const MARK = `${TICK}<span class="vh">, mission solved</span>`, markTab = (id) => { $('tabMission').innerHTML = 'Mission' + (solved(id) ? MARK : ''); };
const mission = missionTab($('paneMission'), {
  esc, pretty, toText, read: fromText, sound, calm: () => calm.matches,
  watch(input, res) { load(cur.p.id, { ...(cur.c.main ? { script: input } : { args: input }), code: mission.code(), short: res, keep: 1, fill: 1 }); toStage(); },
  onsolved(id) { markTab(id); const a = $('books').querySelector(`[href="#${id}"]`); if (a && !a.querySelector('.tick')) { a.insertAdjacentHTML('beforeend', MARK); $('books').scrollLeft += Math.max(0, a.getBoundingClientRect().right + 44 - $('books').getBoundingClientRect().right); } },
});
const toStage = () => { if (innerWidth <= 980) $('stage').closest('.stage').scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); };
function leave() { load(cur.p.id, { args: cur.args, script: cur.script, keep: 1 }); }            // the right code, on the same input
function tab(name) { open = name; $('warn').hidden = name !== 'Code' || !cur?.short; for (const n of TABS) { $('tab' + n).setAttribute('aria-selected', n === name); $('tab' + n).tabIndex = n === name ? 0 : -1; $('pane' + n).hidden = n !== name; } }

/* ---------- moving between them ---------- */
function route() {
  const id = Number(location.hash.slice(1)), on = byId.has(id);
  const swap = () => { $('wall').hidden = on; $('bench').hidden = !on; if (on) load(id); else { cur = null; asking = null; playing = false; sound.quiet(); document.title = 'DSA, running. Pushkar Kumar'; tiles.forEach((t) => t.run && t.face.fit(t.run.scene) && t.face.paint(t.painter)); } scrollTo(0, 0); };
  const tile = on && window.__ready && !$('wall').hidden && tiles.find((t) => t.id === id);
  if (tile && document.startViewTransition && !calm.matches) { tile.canvas.style.viewTransitionName = 'stage'; document.startViewTransition(() => { tile.canvas.style.viewTransitionName = ''; swap(); }); } else swap();
}

/* ---------- finding ---------- */
const words = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w && !/^(the|a|an|in|of|to|with|and|or|is|for|that|on|by|i|find|given|problem)$/.test(w)).map((w) => w.replace(/(ing|es|s)$/, (m, _, i) => (i > 3 ? '' : m)));
const index = P.map((p) => ({ p, name: words(p.name), pat: words(p.pattern), rest: words([p.summary, ...p.trigger, p.coreIdea].join(' ')) }));
const rare = new Map(); index.forEach((x) => new Set([...x.name, ...x.pat, ...x.rest]).forEach((w) => rare.set(w, (rare.get(w) || 0) + 1)));
function hits(q) {
  const num = q.match(/\d+/), ws = words(q); if (num && byId.has(+num[0]) && ws.length <= 2) return [byId.get(+num[0])];
  const score = (x) => ws.reduce((s, w) => { const m = (l) => l.some((y) => y === w || (w.length > 2 && y.startsWith(w))); const r = Math.log(1 + P.length / (rare.get(w) || 1)); return s + (m(x.name) ? 3 * r : 0) + (m(x.pat) ? 1.6 * r : 0) + (m(x.rest) ? r : 0); }, 0);
  return index.map((x) => [score(x), x.p]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 8).map((x) => x[1]);
}
function search() {
  const q = $('q').value.trim(), box = $('hits'); box.hidden = !q; if (!q) return; const l = hits(q);
  box.innerHTML = l.length ? l.map((p, i) => `<a href="#${p.id}"${i ? '' : ' class="on"'}><b>${esc(p.name)}</b><span>${esc(p.pattern)}</span></a>`).join('') : '<p>Nothing here matches that. Try a pattern name, or what the problem asks for.</p>';
}

/* ---------- wiring ---------- */
makeWall();
$('q').addEventListener('input', search);
$('q').addEventListener('keydown', (e) => { const l = [...$('hits').querySelectorAll('a')], i = l.findIndex((a) => a.classList.contains('on')); if (e.key === 'Enter' && l[i]) { location.hash = l[i].hash; $('q').value = ''; search(); } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && l.length) { e.preventDefault(); l[i].classList.remove('on'); const n = l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length]; n.classList.add('on'); n.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Escape') { $('q').value = ''; search(); } });
document.addEventListener('click', (e) => { if (!e.target.closest('.find')) $('hits').hidden = true; else if (e.target.closest('.hits a')) { $('q').value = ''; $('hits').hidden = true; } });
$('play').onclick = () => play(!playing);
const back = () => { play(false); go(at - 1); }, on = () => { if (asking) { go(asking.i); return; } play(false); onward(); };
$('prev').onclick = back; $('next').onclick = on;
$('say').addEventListener('click', (e) => { const b = e.target.closest('[data-yes]'); if (b && asking) reply(!!b.dataset.yes); });
$('guess').setAttribute('aria-pressed', guess); $('guess').onclick = () => setGuess(!guess);
$('sound').setAttribute('aria-pressed', sound.on); $('sound').onclick = () => $('sound').setAttribute('aria-pressed', sound.toggle());
$('undo').onclick = $('warn').querySelector('button').onclick = leave;
$('jump').onclick = () => { play(false); go(cur.scene.key.find((k) => k > at) ?? cur.trace.steps.length - 1); };
$('speed').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? .5 : 1; $('speed').textContent = 'Speed: ' + (speed === .5 ? 'slow' : speed === 1 ? 'normal' : 'fast'); };
let slid = 0; $('scrub').oninput = (e) => { const t = performance.now(), fast = t - slid < 140; slid = t; play(false); go(+e.target.value, false, { hush: fast }); };
for (const n of TABS) $('tab' + n).onclick = () => tab(n);
$('tabs').addEventListener('keydown', (e) => { const l = TABS.filter((n) => !$('tab' + n).hidden), i = l.findIndex((n) => $('tab' + n) === document.activeElement); if (i < 0 || !/Arrow(Left|Right)/.test(e.key)) return; const n = l[(i + (e.key === 'ArrowRight' ? 1 : l.length - 1)) % l.length]; tab(n); $('tab' + n).focus(); e.stopPropagation(); });
$('inputs').addEventListener('submit', (e) => {
  e.preventDefault(); const note = $('note'), f = [...$('inputs').querySelectorAll('input')], { c, sig, p } = cur; note.className = ''; note.textContent = '';
  try {
    load(p.id, c.main ? { script: f[0].value, keep: 1 } : { args: f.map((x, i) => { try { return fromText(x.value, c.a[i], sig.ps[i].ty); } catch (er) { throw new Error(`${sig.ps[i].n}: ${er.message}`); } }), keep: 1 });
    if (cur.trace.skipped && !c.quiet) note.textContent = 'That is a long run, so only its first part is shown.';
  } catch (er) { note.className = 'err'; note.textContent = er.message.length < 90 ? er.message : 'That input could not be run.'; }
});
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input:not([type=range]), textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (!cur) { if (e.key === '/') { e.preventDefault(); $('q').focus(); } return; }
  if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); play(!playing); } else if (asking && /^[yn]$/i.test(e.key)) reply(/y/i.test(e.key)); else if (e.key === 'ArrowRight' && e.target.type !== 'range') on(); else if (e.key === 'ArrowLeft' && e.target.type !== 'range') back(); else if (e.key === 'Escape') location.hash = '';
});
addEventListener('hashchange', route);
let sized = 0; new ResizeObserver(() => { clearTimeout(sized); sized = setTimeout(() => { if (cur) { face.fit(cur.scene); painter.set(cur.scene.frame(at, face.plan), true); face.dirty = true; } else tiles.forEach((t) => { if (t.run && t.face.fit(t.run.scene)) { t.painter.set(t.run.scene.frame(t.i, t.face.plan), true); t.face.paint(t.painter); } }); }, 80); }).observe(document.body);
new ResizeObserver(() => { if (cur && face) { face.fit(cur.scene); painter.set(cur.scene.frame(at, face.plan), true); face.dirty = true; } }).observe($('stage').parentNode);

let last = 0;
function loop(t) {
  const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
  if (cur) { if (playing) { wait -= dt * 1000 * speed; if (wait < 0) onward(); } if (painter.move(dt) || face.dirty) { face.paint(painter); face.dirty = false; } } else wallTick(dt);
  requestAnimationFrame(loop);
}
Promise.race([document.fonts.load('600 18px Archivo'), new Promise((r) => setTimeout(r, 1200))]).then(() => { route(); requestAnimationFrame(loop); window.__ready = true; });
window.__dsa = { go: (i) => { play(false); go(i, true); }, get steps() { return cur?.trace.steps.length; }, get at() { return at; }, get asking() { return asking && { i: asking.i, ...asks.get(asking.i) }; }, get asks() { return [...asks.keys()]; }, fast: (x) => { speed = x; } };
