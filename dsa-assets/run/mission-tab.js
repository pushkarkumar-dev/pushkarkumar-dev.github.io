/* The Mission tab: a solution that is a little too simple, and the visitor looks for an input that breaks it. */
import { parse, format } from './java.js';
import { attempt, shortcut } from './mission.js';

const KEY = 'dsa-missions'; let done = new Set(); try { done = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { /* private window */ }
export const solved = (id) => done.has(id);
export const TICK = '<svg class="tick" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.4l2.8 2.8L10 3.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const files = new Map();
export const fetchMission = (id) => { if (!files.has(id)) files.set(id, import(`./missions/${id}.js`).then((m) => m.default, () => null)); return files.get(id); };

/* the lines that change: [{ t: 'old' | 'new' | 'same' | 'gap', text, cut: [from, to] }] */
export function changes(code, swap, sig) {
  const read = (c) => format(parse(c), sig).lines.map((l) => l.text), A = read(code), B = read(shortcut(code, swap)), n = A.length, m = B.length;
  const T = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const all = []; let i = 0, j = 0; while (i < n || j < m) { if (i < n && j < m && A[i] === B[j]) { all.push({ t: 'same', text: A[i++], line: j++ }); } else if (i < n && (j >= m || T[i + 1][j] >= T[i][j + 1])) all.push({ t: 'old', text: A[i++] }); else all.push({ t: 'new', text: B[j], line: j++ }); }
  const real = (x) => x.t !== 'same' && !/^[{}\s]*$/.test(x.text), at = all.map((x, k) => (real(x) ? k : -1)).filter((k) => k >= 0), out = [];
  at.forEach((k, q) => { const from = q ? at[q - 1] + 1 : k; const mid = q ? all.slice(from, k).filter((x) => x.t === 'same' && !/^[{}\s]*$/.test(x.text)) : []; if (mid.length && mid.length <= 3) out.push(...mid); else if (mid.length) out.push({ t: 'gap', text: '…' }); out.push(all[k]); });
  for (let k = 0; k + 1 < out.length; k++) if (out[k].t === 'old' && out[k + 1].t === 'new' && out[k - 1]?.t !== 'old' && out[k + 2]?.t !== 'new') {      // one line became another: which words
    const w = (s) => s.match(/\w+|\s+|[^\w\s]/g) || [], a = w(out[k].text), b = w(out[k + 1].text); let f = 0, e = 0; while (f < a.length && f < b.length && a[f] === b[f]) f++; while (e < a.length - f && e < b.length - f && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
    const len = (l) => l.join('').length; out[k].cut = [len(a.slice(0, f)), len(a.slice(0, a.length - e))]; out[k + 1].cut = [len(b.slice(0, f)), len(b.slice(0, b.length - e))];
  }
  return { list: out, fresh: all.filter((x) => x.t === 'new' && real(x)).map((x) => x.line) };
}

/* use: the page's own helpers: esc, paint (code to html), pretty, toText, read (text to value), watch(input, result), onsolved(id), sound */
export function missionTab(box, use) {
  const { esc, pretty } = use; let p, c, sig, m, tries = 0, shown = null;
  const short = (v) => { const t = pretty(v); return t.length > 70 ? t.slice(0, 68) + '…' : t; }, script = (t) => t.trim().split(/;\s*/).filter(Boolean).map((l) => l + ';').join('\n');
  const line = (x) => { if (x.t === 'gap') return '<span class="dl gap">…</span>'; const [f, e] = x.cut || [0, 0], bit = x.cut && e > f ? esc(x.text.slice(0, f)) + '<mark>' + esc(x.text.slice(f, e)) + '</mark>' + esc(x.text.slice(e)) : esc(x.text); return `<span class="dl ${x.t}">${x.t === 'same' ? '' : `<span class="vh">${x.t === 'old' ? 'Taken out: ' : 'Shortcut: '}</span>`}${x.t === 'old' ? `<s>${bit}</s>` : bit}</span>`; };
  const fields = () => [...box.querySelectorAll('.inputs input, .inputs textarea')], fill = (v) => fields().forEach((f, i) => { f.value = c.main ? script(v) : use.toText(v[i]); });
  const verdict = (kind, html) => { const v = box.querySelector('.verdict'); v.className = 'verdict ' + kind; v.innerHTML = html; v.hidden = false; v.scrollIntoView({ block: 'nearest', behavior: use.calm() ? 'auto' : 'smooth' }); return v; };

  function go(e) {
    e.preventDefault(); let input, r; const f = fields();
    try { input = c.main ? f[0].value : f.map((x, i) => { try { return use.read(x.value, c.a[i], sig.ps[i].ty); } catch (er) { throw new Error(`${sig.ps[i].n}: ${er.message}`); } }); r = attempt(p, c, m, input); } catch (er) { verdict('err', esc(er.message.length < 90 ? er.message : 'That input could not be run.')); return; }
    if (r.ok === 'cannot') { verdict('err', `The right solution cannot run that: ${esc(r.why)}.`); return; }
    if (r.ok === 'broken') {
      const mine = !shown || JSON.stringify(shown) !== JSON.stringify(input), v = verdict('won', `<p><b>${mine ? 'Found it.' : 'There it is.'}</b> ${r.wrong.error ? `The shortcut stops: ${esc(r.wrong.error)}.` : `The shortcut says <b>${esc(short(r.wrong.value))}</b>.`} The right answer is <b>${esc(short(r.right.value))}</b>.</p><p>${esc(m.why)}</p><button type="button" class="btn">Watch the shortcut fail</button>`);
      v.querySelector('button').onclick = () => use.watch(input, r); use.sound.win(); if (mine && !done.has(p.id)) { done.add(p.id); try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch { /* private window */ } use.onsolved(p.id); } return;
    }
    tries++; use.sound.no(); if (r.ok === 'illegal') verdict('err', esc(r.why)); else verdict('same', `Both say <b>${esc(short(r.right.value))}</b>. Keep looking.`);
    if (tries >= 3) box.querySelector('.one').hidden = false;
  }
  return {
    show(problem, kase, s, mission) {
      p = problem; c = kase; sig = s; m = mission; tries = 0; shown = null;
      const list = changes(p.code, m.swap, c.main ? null : c.sig).list;
      box.innerHTML = `<h3>Break the shortcut</h3><p>${esc(m.tempt)}</p><div class="diff" role="group" aria-label="What the shortcut changes in the code">${list.map(line).join('')}</div><p>It gets the example right. Find an input where it goes wrong.</p>
        <form class="inputs">${c.main ? '<label class="tall">Run<textarea name="Run" spellcheck="false" autocomplete="off"></textarea></label>' : sig.ps.map((q) => `<label>${esc(q.n)}<input name="${esc(q.n)}" spellcheck="false" autocomplete="off" /></label>`).join('')}<div class="row"><button class="btn main" type="submit">Try it</button><button class="btn hint" type="button" aria-expanded="false">Hint</button><button class="btn one" type="button" hidden>Show me one</button></div></form>
        <p class="tip" role="status"></p><div class="verdict" role="status" hidden></div>`;
      fill(c.main || c.a); const t = box.querySelector('textarea'); if (t) t.rows = Math.min(8, t.value.split('\n').length);
      box.querySelector('form').onsubmit = go;
      box.querySelector('.hint').onclick = (e) => { const tip = box.querySelector('.tip'), on = !tip.textContent; tip.textContent = on ? m.hint : ''; e.currentTarget.setAttribute('aria-expanded', on); };
      box.querySelector('.one').onclick = () => { shown = m.breaks[0]; fill(shown); if (c.main) shown = fields()[0].value; verdict('same', 'This input breaks it. Can you see why? Then press Try it.'); };
    },
    clear() { box.innerHTML = ''; m = null; },
    fresh: () => (m ? changes(p.code, m.swap, c.main ? null : c.sig).fresh : []),
    code: () => shortcut(p.code, m.swap),
  };
}
