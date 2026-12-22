/* The front page: one design plays in the band, the 60 names choose it, and the parts, levels and words dim the rest. */
import { createStage } from '../live/stage.js';

const EVERY = 9000;
const words = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w && !/^(the|a|an|in|of|to|with|and|or|is|for|that|on|by|i|find|given|design|system|people|user|users|want|need|their|they|it|at|from|my|me|we|some|lots|many)$/.test(w)).map((w) => w.replace(/(ing|es|s|e)$/, (m, _, i) => (i > 3 ? "" : m)));
/* everyday words for what the articles call by another name */
const SAME = { taxi: 'ride', cab: 'ride', movie: 'video', film: 'video', chat: 'message', text: 'message', hotel: 'booking', ticket: 'ticketmaster', pay: 'payment', money: 'payment', food: 'delivery', map: 'maps', ai: 'model', chatgpt: 'llm', watch: 'youtube netflix' };
const plain = (q) => q.toLowerCase().split(/\s+/).map((w) => (SAME[w.replace(/s$/, '')] ? w + ' ' + SAME[w.replace(/s$/, '')] : w)).join(' ');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function startWall() {
  const root = document.getElementById('wall'); if (!root) return null;
  const $ = (id) => document.getElementById(id), off = new AbortController(), on = (el, type, fn) => el.addEventListener(type, fn, { signal: off.signal });
  const media = matchMedia('(prefers-reduced-motion: reduce)'), calm = media.matches;
  const links = [...root.querySelectorAll('.names a')], bySlug = new Map(links.map((a) => [a.dataset.slug, a]));
  const chips = [...root.querySelectorAll('[data-set]')], input = $('q'), hitBox = $('hits');
  const pick = { category: 'all', difficulty: 'all', uses: 'all' };
  let data = {}, index = [], rare = new Map(), found = null, cur = root.dataset.first, held = false, paused = calm, due = 0, hover = 0;

  /* ---------- finding, scored like the search on the DSA page ---------- */
  const kindName = new Map(chips.filter((c) => c.dataset.set === 'uses').map((c) => [c.dataset.value, c.firstChild.textContent.trim()]));
  function learn() {
    index = links.map((a) => { const d = data[a.dataset.slug], nodes = d?.design ? Object.values(d.design.nodes).map((n) => n.t).join(' ') : ''; return { a, name: words(a.dataset.title + ' ' + a.textContent), pat: words(a.dataset.label + ' ' + (d?.tags || []).join(' ')), rest: words([d?.summary, d?.one, nodes, ...a.dataset.kinds.split(' ').map((k) => kindName.get(k) || '')].join(' ')) }; });
    rare = new Map(); for (const x of index) for (const w of new Set([...x.name, ...x.pat, ...x.rest])) rare.set(w, (rare.get(w) || 0) + 1);
  }
  function hits(q) {
    const ws = [...new Set(words(plain(q)))];
    const score = (x) => ws.reduce((s, w) => { const m = (l) => l.some((y) => y === w || (w.length > 2 && y.startsWith(w))), r = Math.log(1 + links.length / (rare.get(w) || 1)); return s + (m(x.name) ? 3 * r : 0) + (m(x.pat) ? 1.6 * r : 0) + (m(x.rest) ? r : 0); }, 0);
    return index.map((x) => [score(x), x.a]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 8).map((x) => x[1]);
  }

  /* ---------- the band ---------- */
  const stage = createStage($('wallStage'), { calm, quiet: true });
  function show(slug, instant = false) {
    const d = data[slug]; if (!d?.design) return; const a = bySlug.get(slug), was = cur; cur = slug; due = performance.now() + EVERY;
    for (const l of links) l.classList.toggle('on', l === a);
    if (slug !== was || instant) stage.show(d.design, { instant: instant || calm || paused });
    $('playTitle').firstElementChild.textContent = a.dataset.title; $('playTitle').lastElementChild.textContent = a.textContent.trim(); $('playOne').textContent = d.one; $('playOpen').href = a.href; $('playOpen').setAttribute('aria-label', `Open ${a.dataset.title}`);
    $('playNumbers').innerHTML = d.numbers.slice(0, 4).map(([n, what]) => `<div><dt>${esc(what)}</dt><dd>${esc(n)}</dd></div>`).join(''); fit();
  }
  /* as many of the design's numbers as there is room for */
  function fit() { const box = $('playNumbers'), t = box.parentNode; for (const n of ['4', '2', '']) { if (n) box.dataset.n = n; else delete box.dataset.n; if (t.scrollHeight <= t.clientHeight && t.scrollWidth <= t.clientWidth) break; } }
  const sized = new ResizeObserver(fit); sized.observe($('playNumbers').parentNode);
  const playable = () => links.filter((a) => data[a.dataset.slug]?.design && !a.classList.contains('dim'));
  const best = () => { const l = playable(); return found?.find((a) => l.includes(a)) || l[0]; };
  function next() { const l = playable(); if (!l.length) return; const all = links.indexOf(bySlug.get(cur)); show((l.find((a) => links.indexOf(a) > all) || l[0]).dataset.slug); }
  const timer = setInterval(() => { if (document.hidden || paused || held || !due) { if (held || document.hidden) due = performance.now() + EVERY; return; } if (performance.now() > due) next(); }, 250);
  function pause(v) { paused = v; root.toggleAttribute('data-paused', v); if (!calm && 'ready' in root.dataset) v ? stage.stop() : stage.start(); $('playPause').textContent = v ? 'Play' : 'Pause'; $('playPause').setAttribute('aria-label', v ? 'Play, and change designs by itself' : 'Pause, and stay on this design'); due = performance.now() + EVERY; }

  /* ---------- dimming ---------- */
  function dim() {
    let n = 0; for (const a of links) { const d = a.dataset, ok = (pick.category === 'all' || d.category === pick.category) && (pick.difficulty === 'all' || d.level === pick.difficulty) && (pick.uses === 'all' || d.kinds.split(' ').includes(pick.uses)) && (!found || found.includes(a)); a.classList.toggle('dim', !ok); if (ok) n++; }
    for (const c of chips) c.setAttribute('aria-pressed', String(pick[c.dataset.set] === c.dataset.value));
    const some = n < links.length; $('matches').innerHTML = some ? `${n} of ${links.length}<span class="of"> designs</span>` : ''; $('clear').hidden = !some;
    const u = new URLSearchParams(); for (const k in pick) if (pick[k] !== 'all') u.set(k, pick[k]); if (input.value.trim()) u.set('q', input.value.trim());
    history.replaceState(history.state, '', u.size ? `?${u}` : location.pathname);
    if (some && bySlug.get(cur)?.classList.contains('dim')) { const a = best(); if (a) show(a.dataset.slug); }
  }
  for (const c of chips) on(c, 'click', () => { const k = c.dataset.set; pick[k] = pick[k] === c.dataset.value ? 'all' : c.dataset.value; dim(); });
  on($('clear'), 'click', () => { for (const k in pick) pick[k] = 'all'; input.value = ''; search(false); input.focus(); });

  /* ---------- the search box ---------- */
  let row = -1;
  function mark(i) { const l = [...hitBox.querySelectorAll('a')]; row = i; l.forEach((a, j) => { a.classList.toggle('on', j === i); a.setAttribute('aria-selected', String(j === i)); }); if (l[i]) { l[i].scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', l[i].id); show(l[i].dataset.slug); } else input.removeAttribute('aria-activedescendant'); }
  function open(v) { hitBox.hidden = !v; input.setAttribute('aria-expanded', String(v)); held = v; }
  function search(list = true) {
    const q = input.value.trim(), l = q ? hits(q) : []; found = l.length ? l : null; dim(); open(!!q && list); if (!q) { hitBox.innerHTML = ''; mark(-1); return; }
    hitBox.innerHTML = l.length ? l.map((a, i) => `<a href="${a.getAttribute('href')}" id="hit${i}" role="option" tabindex="-1" data-slug="${a.dataset.slug}"><b>${esc(a.dataset.title)}</b><span>${esc(a.dataset.label)}</span></a>`).join('') : '<p>Nothing here matches that. Try what the system does, or a part it uses.</p>';
    mark(l.length && list ? 0 : -1);
  }
  on(input, 'input', () => search()); on(input, 'focus', () => { if (input.value.trim() && hitBox.hidden) search(); });
  on(input, 'keydown', (e) => {
    const l = [...hitBox.querySelectorAll('a')];
    if (e.key === 'Enter' && l[row]) { e.preventDefault(); l[row].click(); } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && l.length) { e.preventDefault(); mark((row + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length); } else if (e.key === 'Escape') { e.preventDefault(); input.value = ''; search(); }
  });
  on(input, 'blur', () => setTimeout(() => { if (!off.signal.aborted && !hitBox.matches(':hover')) open(false); }, 120));
  on(hitBox, 'pointermove', (e) => { const a = e.target.closest('a'); if (a && !a.classList.contains('on')) mark([...hitBox.querySelectorAll('a')].indexOf(a)); });
  on(document, 'click', (e) => { if (!e.target.closest('.find')) open(false); });
  on(document, 'keydown', (e) => { if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest('input, textarea')) { e.preventDefault(); input.focus(); } });

  /* ---------- the names ---------- */
  const names = root.querySelector('.names');
  on(names, 'pointerover', (e) => { const a = e.pointerType === 'mouse' && e.target.closest('a'); clearTimeout(hover); if (!a) return; held = true; hover = setTimeout(() => show(a.dataset.slug), 70); });
  on(names, 'pointerleave', () => { clearTimeout(hover); held = false; });
  on(names, 'focusin', (e) => { const a = e.target.closest('a'); if (a) { held = true; show(a.dataset.slug); } });
  on(names, 'focusout', () => { held = false; });
  on($('wallStage'), 'click', () => $('playOpen').click());
  on($('playPause'), 'click', () => pause(!paused));

  /* ---------- start: words first, the diagrams after the first paint ---------- */
  const params = new URLSearchParams(location.search); for (const k in pick) { const v = params.get(k); if (v && chips.some((c) => c.dataset.set === k && c.dataset.value === v)) pick[k] = v; }
  input.value = params.get('q') || ''; learn(); search(false); pause(paused);
  const begin = async () => {
    try { data = await (await fetch(root.dataset.src, { signal: off.signal })).json(); } catch { return; }
    if (off.signal.aborted) return; learn(); if (document.fonts?.load) await Promise.race([document.fonts.load('700 15px Archivo'), new Promise((r) => setTimeout(r, 800))]); if (off.signal.aborted) return;
    if (input.value.trim()) search(document.activeElement === input);
    const first = bySlug.get(cur), ok = !found && playable().includes(first); show((ok ? first : best() || links.find((a) => data[a.dataset.slug]?.design))?.dataset.slug, true); if (calm || !paused) stage.start(); root.dataset.ready = '';
  };
  requestAnimationFrame(() => setTimeout(begin, 0));

  return () => { off.abort(); clearInterval(timer); clearTimeout(hover); sized.disconnect(); stage.stop(); stage.destroy(); };
}
