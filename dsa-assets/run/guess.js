/* Guess first and sound, from the recorded run: which steps to ask about, and how high each step sounds. */
import { src, Chr, Dbl } from './java.js';

const b = (s) => '**' + s + '**';
const LOOKS = new Set('charAt length size isEmpty containsKey contains get getOrDefault equals peek peekFirst peekLast getFirst getLast startsWith endsWith isLetterOrDigit isDigit isLetter toLowerCase toUpperCase abs max min getKey getValue compareTo indexOf firstKey lastKey'.split(' '));
const each = (n, f) => { if (!n || typeof n !== 'object') return; f(n); for (const k in n) { if (k === 'env' || k === 'ty') continue; const x = n[k]; if (Array.isArray(x)) x.forEach((y) => each(y, f)); else if (x && x.k) each(x, f); } };
const looksOnly = (c) => { let ok = true; each(c, (n) => { if (['assign', 'post', 'pre', 'lambda', 'mref', 'new', 'newarr'].includes(n.k) || (n.k === 'call' && !(n.o && LOOKS.has(n.m)))) ok = false; }); return ok; };
const bare = (n) => (n && n.k === 'paren' ? bare(n.a) : n);

/* a yes or no question about one step, or null: { text, yes, worth } */
function question(st) {
  if (st.kind === 'cond') {
    const c = bare(st.c); if (!c || c.k === 'lit' || !looksOnly(c)) return null;
    if (st.loop) {
      if (st.node.k !== 'for') { const t = src(c); return t.length > 44 ? null : { text: `Does the loop go on? It needs ${b(t)}.`, yes: st.yes, worth: 1.6, loop: 1 }; }
      const w = st.w.filter((x) => 'to' in x && x.n && typeof x.to === 'number'); return w.length === 1 ? { text: `${b(w[0].n)} moves to ${String(w[0].to).replace('-', '−')}. Does the loop go on?`, yes: st.yes, worth: 1, loop: 1 } : null;
    }
    const no = c.k === 'un' && c.op === '!', m = no ? bare(c.a) : c, t = src(c); if (t.length > 64) return null;
    if (m.k === 'call' && m.o && m.m === 'isEmpty') return { text: no ? `Is anything left in ${b(src(m.o))}?` : `Is ${b(src(m.o))} empty?`, yes: st.yes, worth: 2.4 };
    if (m.k === 'call' && m.o && (m.m === 'containsKey' || m.m === 'contains')) return { text: `Is ${b(src(m.args[0]))} in ${b(src(m.o))}?`, yes: no ? !st.yes : st.yes, worth: 3 };
    if (no) return { text: `Is it true that ${b(t)}?`, yes: st.yes, worth: 2.6 };
    if (c.k === 'bin' && (c.op === '&&' || c.op === '||')) return { text: `Is this true: ${b(t)}?`, yes: st.yes, worth: 2.6 };
    return { text: `Is ${b(t)}${c.k === 'bin' ? '' : ' true'}?`, yes: st.yes, worth: / [!=]= null$/.test(t) ? 1.9 : 3 };
  }
  if (st.kind === 'expr' && st.node.list.length === 1) {      // best = Math.max(best, x): does it change?
    const n = bare(st.node.list[0]); if (n.k !== 'assign' || n.op !== '=') return null;
    const r = bare(n.r), me = src(n.l); if (!r || r.k !== 'call' || r.o?.n !== 'Math' || !/^(max|min)$/.test(r.m) || !r.args.some((a) => src(a) === me)) return null;
    const w = [...st.w].reverse().find((x) => 'to' in x && 'from' in x); if (!w || num(w.to, 1) === null || num(w.from, 1) === null) return null;
    return { text: `Does ${b(me)} get ${r.m === 'max' ? 'bigger' : 'smaller'} here?`, yes: num(w.from, 1) !== num(w.to, 1), worth: 2.9 };
  }
  return null;
}

/* at most six questions for one run, spread out, mixed yes and no: Map(step -> question) */
export function questions({ steps }) {
  const n = steps.length, out = new Map(), begun = new Set(), all = []; if (n < 12) return out;
  steps.forEach((st, i) => {
    if (st.kind === 'cond' && st.loop) { const key = st.at + ' ' + st.frames.at(-1).call; if (st.first || !begun.has(key)) { begun.add(key); return; } }
    const q = i > 1 && question(st); if (q) all.push({ i, at: st.at, ...q });
  });
  const slots = Math.min(6, Math.max(2, Math.round(n / 9))), times = new Map(), ends = { true: 0, false: 0 }; let last = -9, before = null, loops = 0;
  for (let s = 0; s < slots; s++) {
    const from = n * s / slots, to = n * (s + 1) / slots; let best = null, top = 0;
    for (const q of all) {
      if (q.i < from || q.i >= to || q.i - last < 4 || (q.loop && loops > 1)) continue;
      const v = q.worth - .9 * (times.get(q.at) || 0) + (q.yes !== before ? .9 : 0) + (ends[q.yes] <= ends[!q.yes] ? .5 : 0) - Math.abs(q.i - (from + to) / 2) / (to - from) * .5;
      if (v > top) { top = v; best = q; }
    }
    if (!best) continue; out.set(best.i, best); last = best.i; before = best.yes; ends[best.yes]++; times.set(best.at, (times.get(best.at) || 0) + 1); if (best.loop) loops++;
  }
  return out;
}

/* ---------- how high a step sounds ---------- */
const num = (v, any) => { const x = typeof v === 'number' ? v : typeof v === 'bigint' ? Number(v) : v instanceof Dbl ? v.d : v instanceof Chr ? v.c : null; return x === null || Number.isNaN(x) || (!any && Math.abs(x) >= 2147483647) ? null : x; };
export function pitches({ steps }, input) {
  const span = new Map(), see = (k, x) => { const s = span.get(k); if (!s) span.set(k, [x, x]); else { if (x < s[0]) s[0] = x; if (x > s[1]) s[1] = x; } };
  const dig = (v) => { if (Array.isArray(v)) v.forEach(dig); else if (typeof v === 'number') see('in', v); else if (typeof v === 'string' && v.length === 1) see('in', v.charCodeAt(0)); else if (typeof v === 'string') [...v].forEach((c) => see('in', c.charCodeAt(0))); }; dig(input);
  const nameOf = (w) => (w.n !== undefined ? 'n' + w.n : 'o' + w.o); let deep = 1;
  for (const st of steps) { deep = Math.max(deep, st.frames.length); for (const w of st.w) if ('to' in w) { const x = num(w.to); if (x !== null) see(nameOf(w), x); } const r = st.kind === 'return' ? num(st.ret) : null; if (r !== null) see('back', r); }
  const lay = (k, x) => { const s = span.get(k); return !s || s[1] === s[0] ? null : Math.max(0, Math.min(1, (x - s[0]) / (s[1] - s[0]))); };
  const within = (st, r) => { const o = r.o !== undefined && st.heap.get(r.o), n = o ? o.n : 0; return typeof r.i === 'number' && n > 1 ? Math.max(0, Math.min(1, r.i / (n - 1))) : r.s !== undefined ? Math.min(1, r.i / 9) : null; };
  return steps.map((st) => {
    let v = null; const try1 = (k, x) => { if (v === null && x !== null) v = lay(k, x); };
    for (const w of [...st.w].reverse()) if ('to' in w) try1(nameOf(w), num(w.to));
    if (st.kind === 'return') try1('back', num(st.ret));
    if (st.kind === 'each') try1('in', num(st.item));
    if (v === null && (st.kind === 'cond' || st.kind === 'expr') && st.node) each(st.c || { k: 'list', list: st.node.list }, (n) => { if (v === null && (n.k === 'idx' || n.k === 'name') && st.v.has(n.id)) { const x = num(st.v.get(n.id)); if (n.k === 'name') try1('n' + n.n, x); try1('in', x); } });
    if (v === null) for (const r of [...st.w, ...st.r]) { v = within(st, r); if (v !== null) break; }
    if (v === null && st.kind === 'call' && deep > 1) v = (st.frames.length - 1) / deep;
    return v;
  });
}
