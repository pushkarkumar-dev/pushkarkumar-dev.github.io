/* The top of an article: follow one request (or guess its way), raise the traffic, break things, and repair them in a mission. */
import { createStage } from './stage.js';
import { KINDS } from './sim.js';
import { begin, enough, outOf100, solve } from './mission.js';
import { questions, words } from './guess.js';
import { createSound } from '../../../dsa-assets/run/sound.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const ICON = { play: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2l12 7-12 7z"/></svg>', pause: '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 2h4v14H3zM11 2h4v14h-4z"/></svg>' };
const count = (n) => (n >= 1e9 ? [n / 1e9, 'B'] : n >= 1e6 ? [n / 1e6, 'M'] : n >= 1e4 ? [n / 1e3, 'K'] : [n, '']), nice = (n) => { const [v, u] = count(n); return (v >= 100 || (!u && v >= 10) ? Math.round(v).toLocaleString('en-US') : String(Math.round(v * (v < 10 ? 100 : 10)) / (v < 10 ? 100 : 10))) + u; };
const keep = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };
const LOW = .5, HIGH = 20, multOf = (v) => LOW * (HIGH / LOW) ** (v / 100), posOf = (m) => Math.log(m / LOW) / Math.log(HIGH / LOW) * 100;

export function mount() {
  const root = $('bench'); if (!root) return () => {};
  const design = JSON.parse($('design').textContent), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, off = new AbortController(), on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: off.signal });
  let mode = 'follow', flow = 0, step = 0, playing = false, wait = 0, speed = 1, card = null, ended = false, told = '', tellAt = 0, arrived = true;
  const sound = createSound(), missions = JSON.parse($('missions').textContent), slug = root.dataset.slug;
  const stage = createStage($('liveStage'), { calm, onpick: (id) => (ask ? id && answer(id) : pick(id)), onlayout: () => { spots(); placeCard(); } }), sim = () => stage.sim, steps = () => design.flows[flow].steps;

  const books = $('books'), here = books.querySelector('[aria-current]'); if (here) books.scrollLeft = here.offsetLeft - books.offsetLeft - 48;

  /* a real button on every box, for the keyboard and for screen readers */
  const holds = $('holds'); for (const id in design.nodes) { const b = document.createElement('button'), n = design.nodes[id]; b.type = 'button'; b.dataset.id = id; b.setAttribute('aria-label', `${n.t}, ${KINDS[n.k][0]}. ${n.what}`); holds.append(b); }
  const spots = () => { for (const b of holds.children) { const p = stage.spot(b.dataset.id); if (p) b.style.cssText = `left:${p.x}px;top:${p.y - 8 * p.k}px;width:${124 * p.k}px;height:${128 * p.k}px`; } };
  on(holds, 'click', (e) => { const b = e.target.closest('button'); if (b) { if (ask) answer(b.dataset.id); else pick(b.dataset.id); } });
  on(holds, 'focusin', (e) => { if (!ask) stage.choose(e.target.dataset.id); }); on(holds, 'focusout', () => { if (!ask) stage.choose(card); });

  /* ---------- the sentence on top ---------- */
  const say = (html, cls = '') => { const s = $('say'); if (told === html + cls) return; told = html + cls; s.className = 'say ' + cls; $('sayText').innerHTML = html; };
  /* the buttons next to it: [words, what it does] each. Left alone while they stay the same, so focus is not lost */
  let doing = '';
  function act(...l) {
    const box = $('sayDo'), k = l.map((x) => x[0]).join('|'); l.forEach(([, fn], i) => { if (k === doing) box.children[i].onclick = fn; }); if (k === doing) return; const had = box.contains(document.activeElement); doing = k; box.hidden = !l.length; box.classList.toggle('many', l.length > 2);
    box.replaceChildren(...l.map(([t, fn, n]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; if (n) { const i = document.createElement('i'); i.textContent = n; b.append(i); } b.append(t); b.onclick = fn; return b; })); if (had) (box.firstChild || $('play')).focus({ preventScroll: true });
  }

  /* ---------- follow ---------- */
  const label = () => { const last = ended || step >= steps().length - 1; $('play').innerHTML = playing ? ICON.pause + 'Pause' : ICON.play + (last && stage.walkDone ? 'Again' : 'Play'); };
  function play(v) { if (v && ask) return; if (v && (ended || step >= steps().length - 1) && stage.walkDone) { go(0); } playing = v; $('say').setAttribute('aria-live', v ? 'off' : 'polite'); label(); }
  function go(i, instant = false, lead = '') {
    drop(); if (i === 0) { score = [0, 0]; asked.clear(); } ended = false; arrived = false; step = Math.max(0, Math.min(steps().length - 1, i)); stage.follow(flow, step, instant); say((lead ? `<b>${lead}</b> ` : '') + esc(steps()[step][2])); act();
    const l = root.querySelectorAll(`.trip[data-flow="${flow}"] .hop`); l.forEach((b, j) => { b.toggleAttribute('data-past', j < step); b.toggleAttribute('data-veil', guessing && j > step); if (j === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    const c = l[step], box = $('paneFollow'); if (c && box.scrollHeight > box.clientHeight + 4) { const t = c.offsetTop - box.offsetTop; if (t < box.scrollTop + 10 || t + c.offsetHeight > box.scrollTop + box.clientHeight - 10) box.scrollTo({ top: t - box.clientHeight / 2 + 30, behavior: calm ? 'auto' : 'smooth' }); }
    const s = $('scrub'), n = steps().length; s.max = n - 1; s.value = step; s.style.setProperty('--p', (n > 1 ? step / (n - 1) * 100 : 0) + '%'); s.setAttribute('aria-valuetext', `Step ${step + 1} of ${n}`); $('count').textContent = `${step + 1} of ${n}`; wait = 1500 + steps()[step][2].length * 34; label();
  }
  function setFlow(f) { flow = f; root.querySelectorAll('.trip').forEach((t) => { t.hidden = +t.dataset.flow !== f; }); root.querySelectorAll('[data-pick-flow]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.pickFlow === f))); $('paneFollow').scrollTop = 0; go(0); }
  const nextTrip = (g) => () => { if (g !== guessing) setGuess(g); setFlow(flow + 1); play(!calm); };
  function finish() {
    ended = true; play(false); drop(); const more = design.flows[flow + 1], got = guessing && score[1] ? `<b>You got ${score[0]} of ${score[1]}.</b> ` : ''; if (got && score[0] === score[1]) sound.win(); else sound.step(1, 'bright');
    say(got + (more ? `${got ? 'Next' : 'That is the whole trip. Next'}: <b>${esc(more.name)}</b>${got ? '.' : ', or guess the way yourself.'}` : 'You have seen every trip. Now repair this system when it is in trouble.'));
    if (more) act(...(guessing ? [['Guess the next one', nextTrip(true)]] : [['Follow the next one', nextTrip(false)], ['Guess the next one', nextTrip(true)]])); else act(...(missions.length ? [['Take a mission', () => tab('Mission')]] : []), ['Break it', () => tab('Break')]);
  }

  /* ---------- guess first ---------- */
  let guessing = keep.get('study-guess', 0) === 1, ask = null, score = [0, 0]; const asked = new Set(), quiz = design.flows.map((_, f) => questions(design, f));
  function setGuess(v) { guessing = v; keep.set('study-guess', v ? 1 : 0); $('guess').setAttribute('aria-pressed', String(v)); root.toggleAttribute('data-guess', v); }
  function drop() { if (!ask) return; ask = null; stage.ask(card, null); }
  /* true when it stopped to ask */
  function stop(i) {
    const q = guessing && !asked.has(i) && quiz[flow].get(i); if (!q) return false; ask = { i, ...q }; stage.ask(q.from, q.options); $('say').setAttribute('aria-live', 'polite'); say(rich(words(design, flow, i))); act(...q.options.map((id, n) => [design.nodes[id].t, () => answer(id), n + 1])); return true;
  }
  function answer(id) { if (!ask || id === ask.from) return; const { i, right } = ask, ok = id === right; asked.add(i); score[1]++; if (ok) { score[0]++; sound.yes(); } else sound.no(); go(i, false, ok ? 'Right.' : `Not this time. It goes to ${esc(design.nodes[right].t)}.`); wait += 1100; if (!calm) play(true); }
  const on1 = () => { if (step >= steps().length - 1) finish(); else if (!stop(step + 1)) go(step + 1); };

  /* ---------- break ---------- */
  function meters() {
    const s = sim(), a = outOf100(s), w = s.slower, h = s.waiting; $('mOk').textContent = a; $('mOk').parentNode.classList.toggle('bad', a < 99); $('mSlow').textContent = a < 1 ? 'no answer' : w < 1.15 ? 'normal' : `${w < 9.95 ? Math.round(w * 10) / 10 : Math.round(w)}× slower`; $('mSlow').parentNode.classList.toggle('bad', w > 2 || a < 1);
    $('gaugeFill').style.width = a + '%'; $('mCopies').textContent = copies();
    const seen = root.getBoundingClientRect().bottom > 160, bad = Math.max(1 - s.answered, w > 2 ? .04 : 0); sound.hum(seen && bad > .01 ? .15 + .85 * bad : 0);
    const q = Math.round(h * design.load.n); $('mWait').textContent = q > design.load.n * .02 ? nice(q) : 'empty'; $('mWait').parentNode.classList.toggle('bad', q > design.load.n);
  }
  const copies = () => [...sim().nodes.values()].reduce((n, b) => n + b.copies, 0);
  function tell() {
    const t = sim().tell(), full = [...sim().nodes.values()].filter((n) => sim().alive(n) && n.util > 1.05).sort((a, b) => b.util - a.util)[0]; say(rich(t.text), t.bad > .01 ? 'bad' : ''); if (task) return act();
    const down = [...sim().nodes.values()].find((n) => n.off); if (full) { const have = full.copies + 1, need = Math.max(1, Math.ceil(full.util * have / .9) - have); act([need > 1 ? `Add ${need} copies` : 'Add a copy', () => { for (let i = 0; i < need; i++) sim().copy(full.id); sound.add(); refresh(); }]); } else if (down) act(['Switch it on', () => { sim().switch(down.id, false); sound.add(); refresh(); }]); else act();
  }
  function setTraffic(v, exact) { const m = exact || (Math.abs(multOf(v) - 1) < .06 ? 1 : multOf(v)); sim().traffic = m; const s = $('traffic'); s.value = v; s.style.setProperty('--p', v + '%'); $('rate').textContent = nice(design.load.n * m); $('times').textContent = m === 1 ? 'a normal day' : m < 1 ? 'a quiet day' : `${m < 9.95 ? Math.round(m * 10) / 10 : Math.round(m)} times a normal day`; s.setAttribute('aria-valuetext', `${$('rate').textContent} ${design.load.unit}, ${$('times').textContent}`); refresh(); }
  function refresh() { tellAt = 0; root.querySelectorAll('[data-try]').forEach((b) => { const id = b.dataset.try; b.setAttribute('aria-pressed', String(id === '*' ? sim().traffic > 9.5 : sim().nodes.get(id).off)); }); if (card) fillCard(); if (task) board(); }
  function reset() { sim().reset(); stage.clear(); setTraffic(posOf(1)); closeCard(); }

  /* ---------- the card of one box ---------- */
  function fillCard() { const d = design.nodes[card], n = sim().nodes.get(card), b = design.breaks[card]; $('cardName').textContent = d.t; $('cardKind').textContent = KINDS[d.k][0] + (n.copies ? `, ${few(n.copies)} added` : ''); $('cardWhat').textContent = d.what; $('cardWhy').hidden = !b; if (b) $('cardWhyText').textContent = b; $('cardOff').hidden = !!task; $('cardOff').textContent = n.off ? 'Switch it on' : 'Switch it off'; $('cardCopy').hidden = d.k === 'people' || (task && n.off); $('cardLess').hidden = !n.copies; $('cardCopy').textContent = n.copies ? 'Add another copy' : 'Add a copy'; }
  function placeCard() { if (!card) return; const c = $('card'), v = c.parentNode, p = stage.spot(card); if (!p) return; if (innerWidth <= 640) { c.style.cssText = ''; return; } const w = c.offsetWidth, h = c.offsetHeight, right = p.x + 74 * p.k + w < v.clientWidth; c.style.left = Math.max(8, Math.min(v.clientWidth - w - 8, right ? p.x + 74 * p.k : p.x - 74 * p.k - w)) + 'px'; c.style.top = Math.max(8, Math.min(v.clientHeight - h - 8, p.y - h / 2)) + 'px'; }
  function pick(id) { if (!id || id === card) return closeCard(); if (playing) play(false); card = id; fillCard(); $('card').hidden = false; stage.choose(id); placeCard(); }
  function closeCard() { card = null; $('card').hidden = true; stage.choose(null); }
  on($('cardClose'), 'click', closeCard); on($('cardOff'), 'click', () => { const id = card; if (mode !== 'break') tab('Break', true); sim().switch(id); if (sim().nodes.get(id).off) sound.off(); else sound.add(); card = id; refresh(); }); on($('cardLess'), 'click', () => less(card)); on($('cardCopy'), 'click', () => { const id = card; if (mode !== 'break') tab('Break', true); sim().copy(id); sound.add(); card = id; refresh(); });
  function less(id) { sim().uncopy(id); sound.step(.2); refresh(); }

  /* ---------- missions ---------- */
  let task = null; const done = () => keep.get('sd-missions', {})[slug] || [], few = (n) => (n === 1 ? '1 copy' : `${n} copies`);
  function start(i) {
    const m = missions[i]; closeCard(); task = { i, m, ...solve(design, m), held: 0, hold: 5200, best: Infinity, over: false }; begin(sim(), m); stage.clear(); root.dataset.task = i; if (m.off) sound.off(); $('gaugeGoal').style.left = m.goal + '%'; $('gaugeText').textContent = `Goal: ${m.goal} of 100`; $('reset').textContent = 'Start over'; setTraffic(posOf(m.traffic), m.traffic); intro();
    if (innerWidth <= 640) scrollTo({ top: $('tabs').getBoundingClientRect().top + scrollY - 6, behavior: calm ? 'auto' : 'smooth' });
  }
  function intro() { const { m } = task; $('say').setAttribute('aria-live', 'polite'); say(`<b>${esc(m.name)}.</b> ${esc(m.story)}`, 'bad'); act(); }
  function leave() { task = null; delete root.dataset.task; root.removeAttribute('data-over'); $('reset').textContent = 'Reset'; reset(); board(); }
  const TICK = '<svg class="tick" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.4l2.8 2.8L10 3.4"/></svg><span class="vh">, solved</span>', whole = (l) => l && l.filter(Boolean).length > 1;
  function ticks() { const all = keep.get('sd-missions', {}); for (const a of [...books.children, $('tabMission')]) { const s = a.id ? slug : a.pathname.split('/').filter(Boolean).pop(); if (whole(all[s]) && !a.querySelector('.tick')) a.insertAdjacentHTML('beforeend', TICK); } }
  ticks();
  function board() {
    const won = done(); root.querySelectorAll('[data-start]').forEach((b) => { const i = +b.dataset.start, n = won[i]; b.setAttribute('aria-pressed', String(task?.i === i)); b.querySelector('em').textContent = n ? `Solved with ${few(n)}` : ''; });
    $('taskNow').hidden = !task; if (!task) return; const l = [...sim().nodes.values()].filter((n) => n.copies);
    $('taskCopies').replaceChildren(...l.map((n) => { const li = document.createElement('li'), b = document.createElement('button'); li.append(`${n.t}: ${few(n.copies)}`); b.type = 'button'; b.className = 'btn'; b.textContent = 'Take one away'; b.setAttribute('aria-label', `Take one copy of ${n.t} away`); b.onclick = () => less(n.id); li.append(b); return li; })); $('taskNone').hidden = l.length > 0;
    $('taskWhy').hidden = !task.over; $('taskLesson').textContent = task.m.lesson; $('taskShow').hidden = task.over;
  }
  function show() { const { need } = task; for (const [id, n] of sim().nodes) { while (n.copies) sim().uncopy(id); for (let i = 0; i < (need[id] || 0); i++) sim().copy(id); } task.over = true; task.shown = true; task.held = 0; sound.add(); closeCard(); refresh(); }
  const tellWhy = (head) => { root.toggleAttribute('data-over', true); say(`<b>${head}</b> <span>${esc(task.m.lesson)}</span>`); };
  function watch(ms) {
    root.toggleAttribute('data-over', task.held >= 2340 && (task.shown || task.over)); const t = task, n = copies(); if (t.hold > 0 && !n && (t.hold -= ms) > 0) return; if (!enough(sim(), t.m)) { t.held = 0; return tell(); }
    t.held += ms; if (t.held < 2600) { say(`<b>${outOf100(sim())} of 100 are answered again.</b> Now it has to hold.`); return act(); }
    const next = missions[t.i + 1] && !done()[t.i + 1] ? [['Next mission', () => start(t.i + 1)]] : [['Follow a request', () => tab('Follow')]];
    if (t.shown && n === t.par) { tellWhy(`${few(n)}, that is all it takes.`); return act(...next); }
    if (n <= t.par) t.over = true; if (n < t.best) { t.best = n; if (!t.shown) { const all = keep.get('sd-missions', {}), mine = all[slug] || []; mine[t.i] = Math.min(mine[t.i] || Infinity, n); all[slug] = mine; keep.set('sd-missions', all); } sound.win(); board(); ticks(); }
    if (n <= t.par) { tellWhy(`Solved with ${few(n)}, the fewest that work.`); act(...next); } else { say(`<b>Solved with ${few(n)}.</b> It can be done with ${t.par}. Take some away and see if it still holds.`); act(['Show the best way', show]); }
  }
  root.querySelectorAll('[data-start]').forEach((b) => on(b, 'click', () => start(+b.dataset.start))); on($('taskShow'), 'click', show);

  /* ---------- tabs ---------- */
  const TABS = ['Follow', 'Break', 'Mission', 'Short'];
  function tab(name, keep) {
    for (const n of TABS) { const t = $('tab' + n); t.setAttribute('aria-selected', String(n === name)); t.tabIndex = n === name ? 0 : -1; $('pane' + n).hidden = n !== name; } root.dataset.tab = name.toLowerCase(); if (name === 'Short') return;
    const was = mode; drop(); mode = name === 'Follow' ? 'follow' : 'break'; root.dataset.mode = mode; $('deckFollow').hidden = mode !== 'follow'; $('deckBreak').hidden = mode !== 'break'; tall(); if (task && name !== 'Mission') leave();
    if (mode === 'break') {
      play(false); if (was !== 'break') { stage.run(); if (!keep) closeCard(); setTraffic(posOf(sim().traffic)); if (innerWidth <= 640 && !keep) scrollTo({ top: $('tabs').getBoundingClientRect().top + scrollY - 6, behavior: calm ? 'auto' : 'smooth' }); }
      if (name === 'Mission' && !task) { reset(); board(); }
    } else if (was !== 'follow') { sound.quiet(); reset(); go(ended ? 0 : step); }
  }
  /* on a phone the whole system needs height; the walk has a camera instead */
  function tall() { const v = root.querySelector('.view'), n = Object.values(design.nodes); v.style.height = innerWidth <= 640 && mode === 'break' ? Math.max(320, Math.max(...n.map((d) => d.at[0])) * 96 + 130) + 'px' : ''; }

  TABS.forEach((n) => on($('tab' + n), 'click', () => tab(n))); on($('tabs'), 'keydown', (e) => { const i = TABS.findIndex((n) => $('tab' + n) === document.activeElement); if (i < 0 || !/Arrow(Left|Right)/.test(e.key)) return; const n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length]; tab(n); $('tab' + n).focus(); e.stopPropagation(); });
  on($('play'), 'click', () => play(!playing)); on($('prev'), 'click', () => { play(false); go(step - 1); }); on($('next'), 'click', () => { play(false); if (ask) { asked.add(ask.i); go(ask.i); } else on1(); }); on($('speed'), 'click', () => { speed = speed === 1 ? 2 : speed === 2 ? .5 : 1; $('speed').textContent = 'Speed: ' + (speed === .5 ? 'slow' : speed === 1 ? 'normal' : 'fast'); }); on($('scrub'), 'input', (e) => { play(false); go(+e.target.value); });
  root.querySelectorAll('[data-pick-flow]').forEach((b) => on(b, 'click', () => { setFlow(+b.dataset.pickFlow); play(!calm); })); root.querySelectorAll('.hop').forEach((b) => on(b, 'click', () => { play(false); go(+b.dataset.i); }));
  on($('traffic'), 'input', (e) => { setTraffic(+e.target.value); sound.step(e.target.value / 100, 'soft'); }); on($('reset'), 'click', () => (task ? start(task.i) : reset()));
  on($('sound'), 'click', () => $('sound').setAttribute('aria-pressed', String(sound.toggle()))); $('sound').setAttribute('aria-pressed', String(sound.on));
  on($('guess'), 'click', () => { setGuess(!guessing); if (guessing) { setFlow(flow); play(!calm); } else go(step); }); setGuess(guessing); $('tabMission').hidden = !missions.length;
  root.querySelectorAll('[data-try]').forEach((b) => on(b, 'click', () => { const id = b.dataset.try, was = b.getAttribute('aria-pressed') === 'true'; reset(); if (was) return; if (id === '*') { setTraffic(posOf(10)); sound.step(.9); } else { sim().switch(id, true); sound.off(); refresh(); } }));
  on(document, 'keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, select, summary') || root.getBoundingClientRect().bottom < innerHeight * .4) return; if (e.key === 'Escape' && card) return closeCard(); if (mode !== 'follow') return; if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); play(!playing); } else if (e.key === 'ArrowRight') { play(false); $('next').click(); } else if (ask && /^[1-9]$/.test(e.key) && ask.options[e.key - 1]) answer(ask.options[e.key - 1]); else if (e.key === 'ArrowLeft') { play(false); go(step - 1); } });
  on($('readOn'), 'click', (e) => { e.preventDefault(); const a = document.getElementById('main-content'); if (a) scrollTo({ top: a.getBoundingClientRect().top + scrollY - 12, behavior: calm ? 'auto' : 'smooth' }); });

  /* "In short" is the article's own summary */
  const t = document.querySelector('.article-main .tldr ul, .tldr ul, [data-tldr] ul'); if (t) $('short').replaceChildren(t.cloneNode(true)); else $('tabShort').hidden = true;

  let raf = 0, last = performance.now(), alive = true;
  function loop(now) { raf = requestAnimationFrame(loop); const dt = Math.min(80, now - last); last = now; if (mode === 'follow') { if (!arrived && stage.walkDone) { arrived = true; const w = stage.sim.flows[flow].steps[step], v = .12 + .76 * (steps().length > 1 ? step / (steps().length - 1) : 1); if (w.stop || design.nodes[w.b].k === 'cache') sound.hit(); else sound.step(v, w.later ? 'soft' : 'plain'); } if (playing && !ask && stage.walkDone && root.getBoundingClientRect().bottom > 120) { wait -= dt * speed; if (wait < 0) on1(); } } else if ((tellAt -= dt) < 0) { const ms = 260 - tellAt; tellAt = 260; meters(); if (task) watch(Math.min(400, ms)); else if (root.dataset.tab === 'mission') { say('Pick a mission. Everything is fine now, but not for long.'); act([`Start: ${missions[0].name}`, () => start(0)]); } else tell(); } }
  on(window, 'resize', () => { tall(); placeCard(); });
  Promise.race([document.fonts.load('700 15px Archivo'), new Promise((r) => setTimeout(r, 1200))]).then(() => { if (!alive) return; stage.show(design, { instant: true }); stage.start(); spots(); setFlow(0); if (!calm) play(true); raf = requestAnimationFrame(loop); window.__sd = { stage, tab, go, play, reset, traffic: (m) => setTraffic(posOf(m)), sound, get ask() { return ask; }, get task() { return task; }, start, answer, get step() { return step; }, get mode() { return mode; } }; window.__ready = true; });
  return () => { alive = false; off.abort(); cancelAnimationFrame(raf); stage.destroy(); sound.destroy(); window.__ready = false; };
}
