/* Draws a running program. createScene(trace, ...) works out, once, what each variable is (a row, a grid, a map,
   a stack, a tree, a chain of nodes, a graph) and where it goes; createPainter(canvas) moves everything smoothly
   from step to step. Blue is what the code reads, yellow is what it writes. Words never glow. */
import { src, Chr, Dbl } from './java.js';
import { text } from './say.js';

const CELL = 46, GAP = 6;
const isRef = (v) => v !== null && typeof v === 'object' && v.ref !== undefined;
const widths = new Map();
const wide = (s, size = 18) => { s = String(s); const k = s.length * 100 + size; if (!widths.has(k)) widths.set(k, s.length * size * .58); return widths.get(k); };

/* ---------- reading the code for hints ---------- */
function study(roots) {
  const S = { index: [], grid: [], pair: new Set(), stack: new Set(), queue: new Set(), letters: new Map(), used: new Set() };
  const names = (n, o = []) => { if (!n || typeof n !== 'object') return o; if (n.k === 'name') o.push(n.n); for (const k in n) if (k !== 'env' && k !== 'ty') { const x = n[k]; if (Array.isArray(x)) x.forEach((y) => y && y.k && names(y, o)); else if (x && x.k) names(x, o); } return o; };
  const at = (e) => {                    // which variable an index follows, and how far off it is
    if (e.k === 'paren') return at(e.a);
    if (e.k === 'name') return [e.n, 0];
    if (e.k === 'post' || e.k === 'pre') return at(e.a);
    if (e.k === 'bin' && (e.op === '+' || e.op === '-') && e.l.k === 'name' && e.r.k === 'lit' && typeof e.r.v === 'number') return [e.l.n, e.op === '+' ? e.r.v : -e.r.v];
    return null;
  };
  const add = (o, e) => { const a = at(e); if (a && o.k === 'name') S.index.push({ on: o.n, v: a[0], off: a[1] }); };
  const letters = (o, e) => { const s = src(e), m = s.match(/- '([aA0])'/); if (m && o.k === 'name') S.letters.set(o.n, m[1]); };
  const spans = new Set();
  (function walk(n, ret) {
    if (!n || typeof n !== 'object') return;
    ret = ret || n.k === 'return';
    if (n.k === 'idx') {
      if (n.o.k === 'idx') { const a = at(n.o.i), b = at(n.i); if (a && b && n.o.o.k === 'name' && !ret) S.grid.push({ on: n.o.o.n, r: a, c: b }); } else { add(n.o, n.i); letters(n.o, n.i); }
    }
    if (n.k === 'call' && n.o) {
      if (n.m === 'charAt') { add(n.o, n.args[0]); if (n.o.k === 'name') S.used.add(n.o.n); }
      if ((n.m === 'toCharArray' || n.m === 'substring') && n.o.k === 'name') S.used.add(n.o.n);
      if (n.o.k === 'name') { if (n.m === 'push' || n.m === 'pop') S.stack.add(n.o.n); if (n.m === 'poll') S.queue.add(n.o.n); }
    }
    if (n.k === 'foreach') { const o = n.o.k === 'call' && n.o.o ? n.o.o : n.o; if (o.k === 'name') S.index.push({ on: o.n, v: '#' + n.n, off: 0 }); }
    if (n.k === 'bin' && n.op === '-' && n.l.k === 'name' && n.r.k === 'name') { const k = n.r.n + ' ' + n.l.n; if (spans.has(k)) S.pair.add(k); else spans.add(k); }
    if (n.k === 'bin' && n.op === '+' && n.l.k === 'bin' && n.l.op === '-' && n.l.l.k === 'name' && n.l.r.k === 'name' && n.r.k === 'lit' && n.r.v === 1) S.pair.add(n.l.r.n + ' ' + n.l.l.n);
    if (n.k === 'while') { const c = n.c.k === 'bin' && n.c.op === '&&' ? n.c.l : n.c; if (c.k === 'bin' && /^<=?$/.test(c.op) && c.l.k === 'name' && c.r.k === 'name') S.pair.add(c.l.n + ' ' + c.r.n); }
    for (const k in n) if (k !== 'env' && k !== 'ty') { const x = n[k]; if (Array.isArray(x)) x.forEach((y) => walk(y, ret)); else if (x && x.k) walk(x, ret); }
  })({ k: 'root', body: roots });
  S.names = names;
  // one offset per variable and row: the one the code uses most
  const tally = new Map();
  for (const x of S.index) { const k = x.on + ' ' + x.v; if (!tally.has(k)) tally.set(k, new Map()); const t = tally.get(k); t.set(x.off, (t.get(x.off) || 0) + 1); }
  S.point = [...tally].map(([k, t]) => { const [on, v] = k.split(' '); return { on, v, off: t.has(0) ? 0 : [...t].sort((a, b) => b[1] - a[1])[0][0] }; });
  for (const pr of S.pair) { const [a, b] = pr.split(' '); for (const [q, o] of [[a, b], [b, a]]) S.point.filter((x) => x.v === q && x.off === 0).forEach((x) => { if (!S.point.some((y) => y.v === o && y.on === x.on)) S.point.push({ on: x.on, v: o, off: 0 }); }); }
  S.ring = []; for (const g of S.grid) { const k = [g.on, ...g.r, ...g.c].join(); if (g.r[1] === 0 && g.c[1] === 0 && !S.ring.some((x) => x.k === k)) S.ring.push({ k, on: g.on, r: g.r[0], c: g.c[0] }); }
  return S;
}

const nodeKind = (o) => (o.k !== 'inst' ? null : o.cls === 'ListNode' ? 'chain' : o.cls === 'TreeNode' || o.cls === 'TrieNode' ? 'tree' : o.cls === 'Node' ? 'node' : null);

export function createScene(trace, { prog, main, sig, show = {}, ans = null, mini = false } = {}) {
  const roots = [...prog.body, ...(main ? main.body : [])], S = study(roots), N = trace.steps.length;
  const params = new Set(sig.ps.map((p) => p.n));
  // an object the code made itself: show what is inside it
  for (const st of trace.steps) if (!st.open) { st.open = true; for (const fr of st.frames) if (fr.vars) { const more = []; for (const [, v] of fr.vars) { const o = isRef(v) && st.heap.get(v.ref); if (o && o.k === 'inst' && !nodeKind(o)) for (const f in o.f) if (!fr.vars.some((x) => x[0] === f)) more.push([f, o.f[f]]); } if (more.length) fr.vars = [...fr.vars, ...more]; } }
  const pointing = new Set(S.point.map((p) => p.v));

  /* ---- what every variable is ---- */
  const slots = new Map();
  let nodeType = null;
  const seenNodes = []; const nodes = new Map();         // the latest look of every node ever met, per step
  for (let i = 0; i < N; i++) {
    const st = trace.steps[i];
    let changed = false;
    for (const [id, o] of st.heap) { const k = nodeKind(o); if (k && nodes.get(id) !== o) { nodes.set(id, o); changed = true; if (k !== 'node') nodeType = nodeType || k; else if (!nodeType) nodeType = o.f.neighbors && isRef(o.f.neighbors) && st.heap.get(o.f.neighbors.ref)?.n ? 'net' : isRef(o.f.left) ? 'tree' : null; } }
    seenNodes.push(changed || !i ? new Map(nodes) : seenNodes[i - 1]);
    st.frames.forEach((fr, fi) => (fr.vars || []).forEach(([n, v]) => {
      if (n[0] === '#') return;
      const key = (fi ? fr.fn : '') + '.' + n; let s = slots.get(key);
      if (!s) slots.set(key, s = { key, n, main: !fi, fn: fr.fn, param: !fi && params.has(n), kind: null, born: i });
      const k = kindOf(s, v, st.heap); if (k && (!s.kind || s.kind === 'chip' && k !== 'chip')) s.kind = k;
    }));
  }
  if (!nodeType && [...nodes.values()].some((o) => o.cls === 'Node')) nodeType = 'chain';
  function kindOf(s, v, heap) {
    if (v === null) return null;
    if (v instanceof Chr || v instanceof Dbl || typeof v === 'number' || typeof v === 'bigint' || typeof v === 'boolean') return pointing.has(s.n) || S.ring.some((r) => r.r === s.n || r.c === s.n) ? 'pointer' : 'chip';
    if (typeof v === 'string') return S.used.has(s.n) && v.length > 1 && (s.param || S.point.some((p) => p.on === s.n)) ? 'row' : 'chip';
    if (s.n === 'dirs' || s.n === 'phone') return 'none';
    const o = heap.get(v.ref); if (!o) return null;
    if (o.k === 'sb') return 'chip';
    if (o.k === 'inst') return nodeKind(o) ? 'node' : 'object';
    if (o.k === 'heap') return 'heap';
    if (o.k === 'map' || o.k === 'set') return o.k;
    const first = o.a.find((x) => x !== null), fo = isRef(first) && heap.get(first.ref);
    if (o.k === 'arr') {
      if (o.t === 'TrieNode' || (o.t !== 'String' && fo && fo.k === 'inst')) return 'none';
      if (o.d > 1) return (show.spans || []).includes(s.n) || show.graph?.edges === s.n ? 'none' : 'grid';
      if (S.letters.has(s.n) && o.n === 26) return 'letters';
      if (o.n <= 3 && !s.param && !S.point.some((p) => p.on === s.n)) return 'chip';
      return 'row';
    }
    if (fo && fo.k === 'inst') return S.stack.has(s.n) ? 'stack' : 'queue';
    if (o.kind === 'ArrayDeque' || o.kind === 'LinkedList' || o.kind === 'Stack') return S.stack.has(s.n) ? 'stack' : 'queue';
    if (fo && (fo.k === 'list' || fo.k === 'arr')) return 'plates';
    if (typeof first === 'string') return 'plates';
    if (!o.n) return null;
    return 'row';
  }
  for (const s of slots.values()) if (!s.kind) { const v = s.n; const born = trace.steps[s.born]; const x = born.frames.at(-1).vars.concat(born.frames[0].vars).find((q) => q[0] === v)?.[1]; const o = isRef(x) && born.heap.get(x.ref); s.kind = o && o.k === 'list' ? (S.stack.has(v) ? 'stack' : 'plates') : 'none'; }

  /* the variable that holds the answer */
  const lastReturn = [...prog.body].reverse().find((n) => n.k === 'return' && n.a);
  if (!ans && lastReturn) { const l = S.names(lastReturn.a); ans = l.find((n) => slots.get('.' + n) && ['chip', 'plates', 'row', 'grid'].includes(slots.get('.' + n).kind)) || null; }

  /* ---- where things are at step i ---- */
  const live = trace.steps.map((st) => {                    // slot -> value now, and object -> slot
    const now = new Map(), owner = new Map(), vars = new Map();
    const top = st.frames.at(-1), lists = st.frames.length > 1 ? [[st.frames[0], 0], [top, 1]] : [[top, 0]];
    for (const [fr, inner] of lists) for (const [n, v] of fr.vars || []) {
      vars.set(n, v); if (n[0] === '#') continue;
      const s = slots.get((inner ? fr.fn : '') + '.' + n); if (!s || s.kind === 'none') continue;
      if (isRef(v) && owner.has(v.ref)) continue;
      if (typeof v === 'string' && inner && [...now].some(([q, x]) => q.kind === 'row' && x === v)) continue;
      if (isRef(v)) owner.set(v.ref, s);
      now.set(s, v);
    }
    return { now, owner, vars };
  });
  const taken = new Map();                                  // how many items have left the front of a queue
  const gone = trace.steps.map((st, i) => { for (const w of st.w) if (w.out && w.i === 0) taken.set(w.o, (taken.get(w.o) || 0) + 1); return new Map(taken); });

  const has = (k) => [...slots.values()].some((s) => s.kind === k);
  const items = (v, heap) => (typeof v === 'string' ? [...v] : heap.get(v.ref)?.a ?? []);

  /* ---- one drawer per kind: returns [w, h] and adds things to out ---- */
  const D = {
    row(s, v, st, i, out) {
      const o = isRef(v) ? st.heap.get(v.ref) : null, a = items(v, st.heap); if (o && !o.a) return [0, 0];
      const bars = show.bars === s.n, max = bars ? Math.max(1, ...a.map((x) => Math.abs(Number(x)))) : 0, H = bars ? 84 : 0;
      const cw = Math.max(CELL, ...a.map((x) => wide(text(x, st.heap)) + 18)), pitch = cw + GAP, y = 20 + H;
      out.name(s, 0, 0, s.n);
      a.forEach((x, j) => {
        if (bars) out.bar(s.key + ':b' + j, j * pitch + 6, y - 6, cw - 12, Math.abs(Number(x)) / max * H, j, s);
        out.cell(s.key + ':' + j, j * pitch, y, cw, CELL, text(x, st.heap), { sub: j, o: v.ref, i: j, sl: s });
      });
      if (o && o.n > a.length) out.word(s.key + ':more', a.length * pitch + 6, y + 28, `… ${o.n} in all`, 13);
      s.pitch = pitch; s.top = y; s.cw = cw; s.count = a.length;
      return [Math.max(a.length * pitch - GAP, 60), y + CELL + 18 + (S.point.some((p) => p.on === s.n || aliased(s, p.on)) ? 48 : 0)];
    },
    letters(s, v, st, i, out) {
      const a = items(v, st.heap), base = S.letters.get(s.n).charCodeAt(0); out.name(s, 0, 0, s.n);
      if (!s.keep) { const k = new Set(); live.forEach((l, q) => { const x = l.now.get(s); if (x) trace.steps[q].heap.get(x.ref)?.a.forEach((y, j) => { if (typeof y === 'number' ? y !== 0 : y) k.add(j); }); }); s.keep = [...k].sort((p, q) => p - q); }
      s.keep.forEach((j, q) => { out.cell(s.key + ':' + j, q * 44, 20, 38, 38, text(a[j], st.heap), { sub: String.fromCharCode(base + j), dim: !a[j], o: v.ref, i: j, sl: s }); });
      return [Math.max(60, s.keep.length * 44), 78];
    },
    grid(s, v, st, i, out) {
      const rows = items(v, st.heap).map((r) => (isRef(r) ? st.heap.get(r.ref) : null)); const ax = show.axes?.[s.n];
      const all = rows.map((r) => (r ? r.a.map((x) => text(x, st.heap)) : []));
      const cw = Math.max(40, ...all.flat().map((t) => wide(t, 16) + 14)), ch = 40, g = 4, x0 = ax ? 40 : 0, y0 = 20 + (ax ? 38 : 0);
      out.name(s, 0, 0, s.n);
      if (ax) { const V = (n) => { const q = live[i].vars.get(n); return typeof q === 'string' ? q : ''; }; [...V(ax[0])].forEach((c, r) => out.cell(s.key + ':r' + r, 0, y0 + (r + 1) * (ch + g) + 4, 30, 32, c, { font: 16, soft: 1, round: 1, force: r + 1 === live[i].vars.get('i') ? 'read' : null })); [...V(ax[1])].forEach((c, q) => out.cell(s.key + ':c' + q, x0 + (q + 1) * (cw + g) + cw / 2 - 15, y0 - 38, 30, 32, c, { font: 16, soft: 1, round: 1, force: q + 1 === live[i].vars.get('j') ? 'read' : null })); }
      rows.forEach((r, ri) => r && r.a.forEach((x, ci) => { const t = all[ri][ci], bool = typeof x === 'boolean'; out.cell(`${s.key}:${ri},${ci}`, x0 + ci * (cw + g), y0 + ri * (ch + g), cw, ch, bool ? (x ? 'yes' : '') : t === '.' ? '' : t, { o: rows[ri].id, i: ci, dim: t === '0' || t === '.' || t === '#' || t === 'X' || t === '∞' || t === 'null' || (bool && !x), on: bool && x, small: bool, sl: s }); }));
      s.g = { x0, y0, cw, ch, g };
      return [x0 + Math.max(1, ...all.map((r) => r.length)) * (cw + g) - g, y0 + rows.length * (ch + g)];
    },
    plates(s, v, st, i, out) {
      const a = items(v, st.heap); let x = 0, y = 20, W = 0; out.name(s, 0, 0, s.n);
      a.forEach((e, j) => { const t = text(e, st.heap), w = Math.max(38, wide(t, 16) + 18); if (x && x + w > (s.room || 440)) { x = 0; y += 44; } out.cell(s.key + ':' + j, x, y, w, 36, t, { o: v.ref, i: j, font: 16, sl: s }); x += w + 8; W = Math.max(W, x); });
      return [Math.max(60, W - 8), a.length ? y + 48 : 44];
    },
    map(s, v, st, i, out) {
      const o = st.heap.get(v.ref); if (!o?.a) return [0, 0]; let x = 0, y = 20, W = 0; out.name(s, 0, 0, s.n);
      o.a.forEach(([k, q, id]) => {
        const kt = text(k, st.heap), vt = text(q, st.heap), kw = Math.max(34, wide(kt, 16) + 16), vw = o.k === 'set' ? 0 : Math.max(34, wide(vt, 16) + 16);
        if (x && x + kw + vw > (s.room || 300)) { x = 0; y += 44; }
        out.cell(`${s.key}:${id}`, x, y, kw, 36, kt, { font: 16, key: o.k !== 'set', o: v.ref, i: id, sl: s });
        if (vw) out.cell(`${s.key}:${id}=`, x + kw - 1, y, vw, 36, vt, { font: 16, o: v.ref, i: id + '=', sl: s });
        x += kw + vw + 10; W = Math.max(W, x);
      });
      return [Math.max(70, W - 10), o.a.length ? y + 48 : 44];
    },
    set(...a) { return D.map(...a); },
    stack(s, v, st, i, out) {
      const o = st.heap.get(v.ref); if (!o?.a) return [0, 0]; const top = o.kind === 'Stack' ? [...o.a].reverse() : o.a, n = o.n;
      const all = top.map((x) => text(x, st.heap)), cw = Math.max(64, ...all.map((t) => wide(t, 16) + 20)); s.wide = Math.max(s.wide || 0, cw); s.deep = Math.max(s.deep || 0, n);
      const H = 20 + s.deep * 38; out.name(s, 0, 0, s.n);
      top.forEach((x, j) => out.cell(s.key + ':' + (n - 1 - j), 0, H - (n - j) * 38, s.wide, 34, all[j], { font: 16, o: v.ref, i: o.kind === 'Stack' ? n - 1 - j : j, from: -26, sl: s }));
      out.floor(s.key + ':floor', -6, H + 2, s.wide + 12); return [s.wide, H + 14];
    },
    queue(s, v, st, i, out) {
      const o = st.heap.get(v.ref); if (!o?.a) return [0, 0]; const off = gone[i].get(v.ref) || 0; let x = 0; out.name(s, 0, 0, s.n);
      o.a.forEach((e, j) => { const t = text(e, st.heap), w = Math.max(40, wide(t, 16) + 18); out.cell(s.key + ':' + (j + off), x, 20, w, 36, t, { font: 16, o: v.ref, i: j, sl: s }); x += w + 6; });
      return [Math.max(70, x), 66];
    },
    heap(s, v, st, i, out) {
      const o = st.heap.get(v.ref); if (!o?.a) return [0, 0]; out.name(s, 0, 0, s.n); if (!o.n) return [70, 44];
      const ts = o.a.map((e) => text(e, st.heap)), w = Math.max(42, ...ts.map((t) => wide(t, 16) + 16)); const depth = Math.floor(Math.log2(o.n)) + 1, W = 2 ** (depth - 1) * (w + 10);
      const pos = (j) => { const d = Math.floor(Math.log2(j + 1)), q = j + 1 - 2 ** d; return [(q + .5) * W / 2 ** d - w / 2, 20 + d * 52]; };
      o.a.forEach((e, j) => { const [x, y] = pos(j); if (j) { const [px, py] = pos((j - 1) >> 1); out.edge(`${s.key}:e${j}`, px + w / 2, py + 34, x + w / 2, y, {}); } out.cell(`${s.key}:${j}`, x, y, w, 34, ts[j], { font: 16, o: v.ref, i: j, sl: s, on: false }); });
      return [W, 20 + depth * 52];
    },
  };
  const aliased = () => false;

  /* nodes: chains, trees, tries and nets, with the names of the variables that stand on them */
  const standing = (i) => { const m = new Map(); for (const [n, v] of live[i].vars) if (isRef(v) && n[0] !== '#' && nodes.has(v.ref)) m.set(v.ref, [...(m.get(v.ref) || []), n]); return m; };
  const reach = (i) => { const st = trace.steps[i], r = new Set(), go = (v) => { if (!isRef(v) || r.has(v.ref)) return; const o = st.heap.get(v.ref); if (!o) return; r.add(v.ref); if (o.f) Object.values(o.f).forEach(go); else if (o.a) o.a.forEach((x) => (Array.isArray(x) ? x.slice(0, 2).forEach(go) : go(x))); }; for (const v of live[i].vars.values()) go(v); return r; };
  function tags(out, i, id, x, y, side) { const l = standing(i).get(id); if (l) l.forEach((n, j) => out.tag('tag:' + n, x, y + j * 21, n, trace.steps[i].w.some((w) => w.n === n), side)); }
  const chainRows = () => {
    const place = new Map(), first = trace.steps[0]; let row = 0; const rows = [];
    for (const p of sig.ps) { const v = first.frames[0].vars.find((x) => x[0] === p.n)?.[1]; if (!isRef(v) || !nodes.has(v.ref) || place.has(v.ref)) continue; let c = 0, n = v; while (isRef(n) && !place.has(n.ref)) { place.set(n.ref, [row, c++]); n = first.heap.get(n.ref).f.next; } rows.push(c); row++; }
    let c = 0, dummy = false;
    const heads = new Set([...place].filter(([, p]) => p[1] === 0).map(([k]) => k));
    for (let i = 0; i < N; i++) for (const [id, o] of trace.steps[i].heap) if (nodeKind(o) && !place.has(id)) { if (isRef(o.f.next) && heads.has(o.f.next.ref) && !dummy) { place.set(id, [place.get(o.f.next.ref)[0], -1]); dummy = true; } else place.set(id, [row, c++]); }
    if (c) row++;
    const shift = dummy ? 1 : 0; for (const [k, p] of place) place.set(k, [p[0], p[1] + shift]);
    const random = [...nodes.values()].some((o) => isRef(o.f.random));
    return { place, row, shift, random };
  };
  const lanes = {
    chain: {
      draw(i, out) {
        const C = lanes.chain.c || (lanes.chain.c = chainRows()), st = trace.steps[i], seen = seenNodes[i], r = reach(i), P = 84, R = C.random ? 128 : 112;
        const spot = new Map(C.place);
        if (st.kind === 'end' && isRef(st.ret) && seen.get(st.ret.ref)) { const [row] = C.place.get(st.ret.ref) || [0]; let n = st.ret, c = 0; const been = new Set(); const line = []; while (isRef(n) && !been.has(n.ref)) { been.add(n.ref); line.push(n.ref); n = seen.get(n.ref).f.next; } if (!isRef(n)) { line.forEach((id) => spot.set(id, [row, c++])); for (const id of seen.keys()) if (!been.has(id) && spot.get(id)[0] === row) spot.set(id, [row + 1.02, spot.get(id)[1]]); } }
        const xy = (id) => { const [a, b] = spot.get(id); return [b * P, 34 + a * R]; };
        let W = 0, H = 0;
        for (const [id, o] of seen) {
          const [x, y] = xy(id), off = !r.has(id); W = Math.max(W, x + 48); H = Math.max(H, y + 48 + 46);
          out.cell('n' + id, x, y, 48, 44, text(o.f.val, st.heap), { o: id, i: 'val', round: 1, dim: off });
          tags(out, i, id, x + 24, y + 52);
          for (const f of ['next', 'random']) {
            const t = o.f[f]; if (!isRef(t) || !spot.has(t.ref) || !seen.has(t.ref)) continue; const [tx, ty] = xy(t.ref), hot = st.w.some((w) => w.o === id && w.f === f);
            if (f === 'next' && ty === y && Math.abs(tx - x - P) < 1) out.edge(`e${id}`, x + 48, y + 22, tx - 3, ty + 22, { arrow: 1, hot, dim: off });
            else { const back = tx <= x, up = f === 'random' ? 1 : -1; out.edge(`${f[0] === 'n' ? 'e' : 'r'}${id}`, x + (back ? 14 : 34), ty > y + 5 ? y + 44 : up < 0 ? y : y + 44, tx + (back ? 34 : 14), ty > y + 5 ? ty - 3 : up < 0 ? ty - 3 : ty + 47, { arrow: 1, hot, dim: off, bend: ty > y + 5 ? 0 : up * Math.min(46, 16 + Math.abs(tx - x) * .16), thin: f === 'random' }); }
          }
        }
        return [W, H];
      },
    },
    tree: {
      draw(i, out) {
        const st = trace.steps[i], seen = seenNodes[i], r = reach(i), trie = [...seen.values()].some((o) => o.cls === 'TrieNode');
        const kids = (o) => (trie ? (isRef(o.f.ch) ? (st.heap.get(o.f.ch.ref) || lanes.tree.old?.get(o.f.ch.ref))?.a.map((c, j) => [c, String.fromCharCode(97 + j)]).filter((c) => isRef(c[0])) ?? [] : []) : [[o.f.left, 'l'], [o.f.right, 'r']]);
        if (trie) { lanes.tree.old = lanes.tree.old || new Map(); for (const [id, o] of st.heap) if (o.k === 'arr') lanes.tree.old.set(id, o); }
        const child = new Set(); for (const o of seen.values()) kids(o).forEach(([c]) => isRef(c) && child.add(c.ref));
        const pos = new Map(), letter = new Map(); let x = 0, H = 0; const PX = trie ? 54 : 40, PY = trie ? 58 : 66;
        const lay = (id, d) => {
          const o = seen.get(id); if (!o || pos.has(id)) return null; pos.set(id, null);
          let cx;
          if (trie) { const l = kids(o).map(([c, ch]) => { letter.set(c.ref, ch); return lay(c.ref, d + 1); }).filter((q) => q !== null); cx = l.length ? (l[0] + l.at(-1)) / 2 : (x += PX) - PX; }
          else { if (isRef(o.f.left)) lay(o.f.left.ref, d + 1); cx = x; x += PX; if (isRef(o.f.right)) lay(o.f.right.ref, d + 1); }
          pos.set(id, [cx, 8 + d * PY]); H = Math.max(H, 8 + d * PY + 46); return cx;
        };
        for (const id of seen.keys()) if (!child.has(id)) { lay(id, 0); x += trie ? 0 : 14; }
        const R = 21;
        for (const [id, q] of pos) {
          if (!q) continue; const o = seen.get(id), off = !r.has(id) && st.kind !== 'end', end = o.f.end === true || typeof o.f.word === 'string';
          kids(o).forEach(([c]) => { const p = isRef(c) && pos.get(c.ref); if (p) out.edge('t' + c.ref, q[0] + R, q[1] + R * 2 - 2, p[0] + R, p[1] + 2, { dim: off, hot: st.w.some((w) => w.o === id) }); });
          if (isRef(o.f.next) && pos.get(o.f.next.ref)) { const p = pos.get(o.f.next.ref); out.edge('x' + id, q[0] + R * 2, q[1] + R, p[0] - 2, p[1] + R, { arrow: 1, hot: st.w.some((w) => w.o === id && w.f === 'next'), blue: 1 }); }
          out.cell('n' + id, q[0], q[1], R * 2, R * 2, trie ? letter.get(id) || '' : text(o.f.val, st.heap), { o: id, i: 'val', circle: 1, dim: off, on: end });
          tags(out, i, id, q[0] + R * 2 + 5, q[1] + 3, 1);
        }
        return [Math.max(60, x), H + 26];
      },
    },
    net: {
      draw(i, out) {
        const st = trace.steps[i], seen = [...seenNodes[i]], at = new Map(); const firstIds = [...seenNodes[0].keys()], n = firstIds.length, R = 74;
        const byVal = new Map(firstIds.map((id) => [text(seenNodes[0].get(id).f.val), id]));
        seen.forEach(([id, o]) => { const copy = !firstIds.includes(id), a = ((Number(text(o.f.val)) - 1) / n) * 6.283 - 1.571; at.set(id, [(copy ? 318 : 96) + Math.cos(a) * R, 118 + Math.sin(a) * R]); });
        out.word('net:a', 64, 12, 'the graph', 14); out.word('net:b', 290, 12, 'the copy', 14);
        for (const [id, o] of seen) { const [x, y] = at.get(id), l = isRef(o.f.neighbors) && st.heap.get(o.f.neighbors.ref); (l ? l.a : []).forEach((c) => { const p = at.get(c.ref); if (p && id < c.ref || p && !seen.find(([q]) => q === c.ref)) out.edge(`g${id}-${c.ref}`, x, y, p[0], p[1], { hot: st.w.some((w) => w.o === l?.id) }); }); }
        for (const [id, o] of seen) { const [x, y] = at.get(id); out.cell('n' + id, x - 21, y - 21, 42, 42, text(o.f.val), { o: id, i: 'val', circle: 1 }); tags(out, i, id, x, y + 24); }
        return [416, 246, byVal];
      },
    },
    graph: {
      draw(i, out) {
        const G = show.graph, st = trace.steps[i], L = live[i], first = trace.steps[0];
        if (!lanes.graph.g) {
          const V = (n) => first.frames[0].vars.find((x) => x[0] === n)?.[1], raw = first.heap.get(V(G.edges).ref).a.map((e) => first.heap.get(e.ref).a), [f, t] = G.flip ? [1, 0] : [0, 1];
          const edges = raw.map((e) => [text(e[f]), text(e[t]), G.cost ? text(e[G.cost]) : null]); const base = G.base || 0, count = G.nodes || (G.n ? V(G.n) : 0);
          const names = count ? Array.from({ length: count }, (_, q) => String(q + base)) : [...new Set(edges.flatMap((e) => e.slice(0, 2)))];
          const R = 60 + names.length * 11, at = new Map(names.map((n, q) => { const a = (q / names.length) * 6.283 - 1.571 - (names.length === 4 ? 0 : .3); return [n, [R + 36 + Math.cos(a) * R * 1.25, R + 34 + Math.sin(a) * R]]; }));
          lanes.graph.g = { edges, names, at, R, base };
        }
        const { edges, names, at, R } = lanes.graph.g;
        const cur = [...L.vars].find(([n, v]) => n[0] === '#' && trace.steps[i].frames.some(() => S.point.some((p) => p.v === n && p.on === G.edges)))?.[1];
        const here = new Map(); for (const n of G.at || []) { const v = L.vars.get(n); if (v !== undefined && v !== null) here.set(text(v), [...(here.get(text(v)) || []), n]); }
        const mk = G.mark && L.vars.get(G.mark), arr = isRef(mk) && st.heap.get(mk.ref)?.a;
        edges.forEach(([a, b, c], q) => { const p = at.get(a), z = at.get(b); if (!p || !z) return; const dx = z[0] - p[0], dy = z[1] - p[1], d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, on = cur === q; out.edge('g' + q, p[0] + ux * 24, p[1] + uy * 24, z[0] - ux * 26, z[1] - uy * 26, { arrow: G.dir, hot: on, bend: 0 }); if (c) out.word('gc' + q, (p[0] + z[0]) / 2 - uy * 14 - 6, (p[1] + z[1]) / 2 + ux * 14 + 5, c, 15, 1); });
        const find = (x) => { let g = 0; while (arr && Number(arr[x]) !== x && g++ < 40) x = Number(arr[x]); return x; };
        const groups = G.mark === 'parent' && arr ? names.map((n) => find(Number(n))) : null;
        names.forEach((n, q) => {
          const [x, y] = at.get(n), v = arr ? arr[Number(n)] : null, w = Math.max(42, wide(n, 16) + 18); const state = G.mark === 'state' ? Number(v) : 0;
          out.cell('gn' + n, x - w / 2, y - 21, w, 42, n, { circle: w === 42, round: 1, font: 16, o: mk?.ref, i: Number(n), force: here.has(n) ? 'read' : null, on: state === 2 || (groups && groups.filter((g) => g === groups[q]).length > 1), busy: state === 1 });
          if (G.mark === 'dist' && arr) out.word('gd' + n, x + 26, y - 14, text(v), 16, 1); if (groups) out.word('gd' + n, x + 26, y - 14, groups[q] === Number(n) ? '' : 'joins ' + groups[q], 13);
          (here.get(n) || []).forEach((t, j) => out.tag('tag:' + t, x, y + 26 + j * 21, t));
        });
        return [R * 2.5 + 90, R * 2 + 84];
      },
    },
    calls: {
      draw(i, out) {
        const [fn, arg] = show.calls; const st = trace.steps[i];
        if (!lanes.calls.t) {
          const all = trace.calls.filter((c) => c.fn === fn), kids = new Map(all.map((c) => [c.id, []])); all.forEach((c) => { if (kids.has(c.up)) kids.get(c.up).push(c); });
          const lab = (c) => { const v = c.args.find((a) => a[0] === arg)?.[1]; return Array.isArray(v) ? (v.length ? v.join(' ') : 'start') : v === '' ? 'start' : text(v); };
          const pos = new Map(); let x = 0, deep = 0; const lay = (c, d) => { deep = Math.max(deep, d); const w = Math.max(34, wide(lab(c), 15) + 14); const l = kids.get(c.id).map((k) => lay(k, d + 1)); const cx = l.length ? Math.max((l[0] + l.at(-1)) / 2, 0) : x + w / 2; if (!l.length) x += w + 8; pos.set(c.id, [cx, d, w, lab(c)]); return cx; };
          all.filter((c) => !kids.has(c.up)).forEach((c) => lay(c, 0));
          const kept = new Map(); trace.steps.forEach((s2, q) => { const f = s2.frames.at(-1); if (f.fn === fn && s2.kind === 'expr' && s2.w.some((w) => w.o !== undefined && slots.get('.' + (ans || 'res')) && live[q].owner.get(w.o) === slots.get('.' + (ans || 'res')))) if (!kept.has(f.call)) kept.set(f.call, q); if (f.fn === fn && s2.kind === 'return' && ans === null && s2.ret === 1) kept.set(f.call, q); });
          lanes.calls.t = { all, pos, W: x, deep, kept };
        }
        const { all, pos, W, deep, kept } = lanes.calls.t, on = new Set(st.frames.map((f) => f.call)), tip = st.frames.at(-1).call, PY = Math.min(62, 330 / Math.max(1, deep));
        for (const c of all) { if (c.from > i) continue; const [x, d, w, t] = pos.get(c.id), p = pos.get(c.up), y = 20 + d * PY; if (p) out.edge('ce' + c.id, p[0], 20 + p[1] * PY + 30, x, y, { lit: on.has(c.id), dim: !on.has(c.id) }); out.cell('c' + c.id, x - w / 2, y, w, 30, t, { font: 15, on: kept.has(c.id) && kept.get(c.id) <= i, force: c.id === tip ? 'read' : null, soft: !on.has(c.id) && !(kept.get(c.id) <= i), o: 'call' + c.id }); }
        out.word('calls:name', 0, 12, `${fn}(${arg})`, 13); return [Math.max(W, 90), 20 + deep * PY + 40];
      },
    },
    spans: {
      draw(i, out) {
        const st = trace.steps[i], L = live[i], rows = [], base = L.vars.get(show.spans[0]); const get = (r) => isRef(r) && st.heap.get(r.ref)?.a;
        (get(base) || []).forEach((r, q) => rows.push([`s${r.ref}`, get(r), null, r.ref, q]));
        for (const n of ['newInterval', 'cur']) { const v = L.vars.get(n), a = get(v); if (a && typeof a[0] === 'number' && !rows.some((r) => r[3] === v.ref)) rows.push(['v' + n, a, n, v.ref]); }
        if (!lanes.spans.m) { let lo = 1e9, hi = -1e9, k = 0; trace.steps.forEach((s2) => { for (const o of s2.heap.values()) if (o.k === 'arr' && o.d === 1 && o.n === 2 && o.t === 'int') { lo = Math.min(lo, o.a[0]); hi = Math.max(hi, o.a[1]); } }); k = 440 / Math.max(1, hi - lo); lanes.spans.m = { lo, hi, k }; }
        const { lo, hi, k } = lanes.spans.m; out.name({ key: 'spans' }, 0, 0, show.spans[0]);
        const done = isRef(L.vars.get('res')) ? new Set(st.heap.get(L.vars.get('res').ref)?.a.filter(isRef).map((x) => x.ref)) : new Set();
        const now = new Set([...L.vars].filter(([n, v]) => isRef(v) && ['cur', 'iv', 'newInterval'].includes(n)).map(([, v]) => v.ref)), ix = L.vars.get('i'), nx = L.vars.get('next');
        const long = rows.every(([, a]) => !a || (a[1] - a[0]) * k > 58); rows.forEach(([key, a, n, ref, q], j) => { if (!a) return; const w = Math.max(30, (a[1] - a[0]) * k); out.cell(key, (a[0] - lo) * k, 20 + j * 40, w, 32, long ? `${a[0]} to ${a[1]}` : `${a[0]}–${a[1]}`, { font: 15, o: ref, i: 0, on: done.has(ref), force: now.has(ref) || (q !== undefined && (q === ix || q === nx)) ? 'read' : null }); });
        const y = 20 + rows.length * 40 + 6; out.floor('spans:axis', 0, y, 440); const stepN = Math.max(1, Math.ceil((hi - lo) / 8)); for (let v = lo; v <= hi; v += stepN) out.word('spans:' + v, (v - lo) * k - 4, y + 18, v, 13);
        return [470, y + 26];
      },
    },
    trail: {
      draw(i, out) {
        const n = show.trail; if (!lanes.trail.h) { const h = []; trace.steps.forEach((s2, q) => { if (s2.kind === 'end') return; for (const w of s2.w) if (w.n === n && 'to' in w) h.push([q, w.to, w.fresh]); }); lanes.trail.h = h; }
        const h = lanes.trail.h.filter((x) => x[0] <= i).slice(-9), off = lanes.trail.h.filter((x) => x[0] <= i).length - h.length; const cw = Math.max(52, ...lanes.trail.h.map((x) => wide(text(x[1])) + 20)); const max = Math.max(1, ...lanes.trail.h.map((x) => { const v = Math.abs(Number(x[1] instanceof Dbl ? x[1].d : x[1])); return v < 1e9 ? v : 0; }));
        out.word('trail:name', 0, 12, `${n}, each time it changes`, 13);
        h.forEach(([q, v], j) => { const x = Math.abs(Number(v instanceof Dbl ? v.d : v)); out.bar('trail:b' + (j + off), j * (cw + 6) + 6, 104, cw - 12, (x < 1e9 ? x / max : 0) * 80); out.cell('trail:' + (j + off), j * (cw + 6), 110, cw, CELL, text(v), { now: q === i ? 'write' : null, soft: j < h.length - 1 }); });
        return [Math.min(9, lanes.trail.h.length) * (cw + 6), 170];
      },
    },
    bits: {
      draw(i, out) {
        const w = show.width, c = w > 16 ? 19 : 38, st = trace.steps[i]; let y = 0;
        show.bits.forEach((n) => { const v = live[i].vars.get(n), wr = st.w.find((x) => x.n === n && 'to' in x); out.word('bits:' + n, 0, y + 12, typeof v === 'number' ? `${n} = ${text(v)}` : n, 14); if (typeof v === 'number') for (let q = 0; q < w; q++) { const bit = (v >>> (w - 1 - q)) & 1, was = wr && typeof wr.from === 'number' ? (wr.from >>> (w - 1 - q)) & 1 : bit; out.cell(`bits:${n}:${q}`, q * (c + (w > 16 ? 2 : 5)), y + 20, c, w > 16 ? 30 : 40, String(bit), { font: w > 16 ? 14 : 18, dim: !bit, on: !!bit, now: bit !== was ? 'write' : null }); } y += w > 16 ? 72 : 82; });
        return [w * (c + (w > 16 ? 2 : 5)), y];
      },
    },
  };

  /* ---- putting it together ---- */
  const order = [];
  if (show.bits) order.push(['lane', 'bits']);
  if (show.graph) order.push(['lane', 'graph']);
  if (show.spans) order.push(['lane', 'spans']);
  if (nodeType) order.push(['lane', nodeType]);
  const list = [...slots.values()].filter((s) => !['none', 'chip', 'pointer', 'node', 'object'].includes(s.kind));
  if (show.axes) { const on = new Set(Object.values(show.axes).flat()); for (const s of list) if (on.has(s.n)) s.kind = 'none'; }
  if (show.calls) for (const s of list) if (s.n === show.calls[1]) s.kind = 'none';
  if (show.graph) { for (const s of list) if (s.n === show.graph.mark) s.kind = 'none'; }
  const main1 = list.filter((s) => s.kind === 'row' || s.kind === 'grid' || s.kind === 'plates');
  main1.sort((a, b) => (b.param - a.param) || (a.n === ans) - (b.n === ans) || a.born - b.born).forEach((s) => s.kind !== 'none' && order.push(['slot', s]));
  if (show.calls) order.splice(order.findIndex((o) => o[1]?.kind === 'plates') + 1 ? order.findIndex((o) => o[1]?.kind === 'plates') : order.length, 0, ['lane', 'calls']);
  if (show.trail) order.push(['lane', 'trail']);
  const side = list.filter((s) => ['map', 'set', 'stack', 'queue', 'heap', 'letters'].includes(s.kind)).map((s) => ['slot', s]);
  let A = order, B = side; if (!A.length) { A = side.slice(0, 2); B = side.slice(2); }
  if (mini) { const all = [...order, ...side]; A = all.filter((o) => (o[0] === 'lane' ? o[1] : o[1].n) === mini).slice(0, 1); if (!A.length) A = all.slice(0, 1); B = []; }
  const byName = new Map(); if (!mini) [...slots.values()].filter((s) => s.kind === 'chip').sort((a, b) => (a.n === ans) - (b.n === ans) || a.born - b.born).forEach((s) => { if (!byName.has(s.n)) byName.set(s.n, { n: s.n, all: [] }); byName.get(s.n).all.push(s); });
  const chips = [...byName.values()].slice(0, 12), chipNow = (c, i) => { for (const s of c.all) { const v = live[i].now.get(s); if (v !== undefined) return v; } };

  function collector(st, i) {
    const list = [], reads = new Set(), writes = new Set(), ow = live[i].owner;
    for (const r of st.r) { if (r.o !== undefined) { reads.add(r.o + ':' + (r.key ?? r.i ?? r.f)); if (r.key !== undefined) reads.add(r.o + ':' + r.key + '='); } if (r.s !== undefined) reads.add('$' + r.s + ':' + r.i); }
    for (const w of st.w) if (w.o !== undefined) { writes.add(w.o + ':' + (w.key ?? w.i ?? 'val')); if (w.key !== undefined) writes.add(w.o + ':' + w.key + '='); }
    let X = 0, Y = 0;
    const out = {
      list, at(x, y) { X = x; Y = y; },
      cell(k, x, y, w, h, t, o = {}) {
        const id = o.o !== undefined ? o.o + ':' + o.i : null, s = o.sl;
        const wr = o.now === 'write' || (id && writes.has(id)), rd = o.force === 'read' || (id && reads.has(id)) || (s && reads.has('$' + s.n + ':' + o.i));
        list.push({ z: 2, type: 'cell', k, x: X + x, y: Y + y, w, h, t, sub: o.sub, heat: rd && !wr ? 1 : 0, warm: wr ? 1 : 0, dim: o.dim ? 1 : o.soft ? .5 : 0, on: o.on ? 1 : 0, busy: o.busy ? 1 : 0, r: o.circle ? h / 2 : o.round ? 12 : 5, font: o.font || 18, key: o.key, from: o.from, id, small: o.small, ans: s && s.n === ans && st.kind === 'end' ? 1 : 0 });
      },
      name(s, x, y, t) { list.push({ z: 3, type: 'word', k: s.key + ':name', x: X + x, y: Y + y + 11, t, size: 14, bold: t === ans ? 1 : 0 }); },
      word(k, x, y, t, size, strong) { list.push({ z: 3, type: 'word', k, x: X + x, y: Y + y, t: String(t), size, bold: strong }); },
      tag(k, x, y, t, hot, side) { list.push({ z: 4, type: 'tag', k, side, x: X + x, y: Y + y, t, warm: hot ? 1 : 0 }); },
      edge(k, x1, y1, x2, y2, o) { list.push({ z: 1, type: 'edge', k, x1: X + x1, y1: Y + y1, x2: X + x2, y2: Y + y2, bend: o.bend || 0, warm: o.hot ? 1 : 0, dim: o.dim ? 1 : 0, lit: o.lit ? 1 : 0, arrow: o.arrow, thin: o.thin, blue: o.blue }); },
      bar(k, x, y, w, h, j, s) { const v = s && live[i].now.get(s), id = v?.ref + ':' + j; list.push({ z: 0, type: 'bar', k, x: X + x, y: Y + y, w, h, heat: reads.has(id) ? 1 : 0, warm: writes.has(id) ? 1 : 0 }); },
      floor(k, x, y, w) { list.push({ z: 0, type: 'floor', k, x: X + x, y: Y + y, w }); },
      band(k, x, y, w, h) { list.push({ z: 0, type: 'band', k, x: X + x, y: Y + y, w, h }); },
      ring(k, x, y, w, h, main2) { list.push({ z: 3, type: 'ring', k, x: X + x, y: Y + y, w, h, main: main2 }); },
      ow,
    };
    return out;
  }
  function pointers(i, s, v, out) {                    // arrows under a row, a band between a pair, rings on a grid
    const L = live[i], own = (n) => { const q = L.vars.get(n); return q !== undefined && q !== null && (isRef(q) ? isRef(v) && q.ref === v.ref : q === v && n === s.n || (typeof q === 'string' && q === v)); };
    const st = trace.steps[i];
    if (s.kind === 'row') {
      const here = new Map(), spot = new Map();
      for (const p of S.point) { if (!own(p.on)) continue; const q = L.vars.get(p.v); if (typeof q !== 'number') continue; const at = q + p.off, n = p.v.replace('#', ''); if (spot.has(n)) continue; spot.set(n, at); if (at < -1 || at > s.count) continue; here.set(at, [...(here.get(at) || []), n]); }
      for (const pr of S.pair) { const [a, b] = pr.split(' '); if (spot.has(a) && spot.has(b) && spot.get(a) <= spot.get(b) && spot.get(a) >= 0) { const e = Math.min(spot.get(b), s.count - 1); out.band(s.key + ':band', spot.get(a) * s.pitch - 5, s.top - 5, (e - spot.get(a)) * s.pitch + s.cw + 10, CELL + 10); break; } }
      for (const [at, l] of here) l.forEach((n, j) => out.tag(`${s.key}:p:${n}`, at * s.pitch + s.cw / 2 + (j - (l.length - 1) / 2) * 0, s.top + CELL + 27 + j * 21, n, st.w.some((w) => (w.n === n || w.n === '#' + n) && 'to' in w)));
    }
    if (s.kind === 'grid') { const q = L.vars.get('p'), a = isRef(q) && st.heap.get(q.ref), G = s.g; if (a && a.k === 'arr' && a.n === 2 && a.t === 'int' && a.a[0] < items(v, st.heap).length && !show.graph) out.ring(s.key + ':p', G.x0 + a.a[1] * (G.cw + G.g), G.y0 + a.a[0] * (G.ch + G.g), G.cw, G.ch, 1); }
    if (s.kind === 'grid') for (const g of S.ring) { if (!own(g.on)) continue; const r = L.vars.get(g.r), c = L.vars.get(g.c); if (typeof r !== 'number' || typeof c !== 'number') continue; const G = s.g, rows = items(v, st.heap); if (r < 0 || c < 0 || r >= rows.length) continue; const row = st.heap.get(rows[r].ref); if (!row || c >= row.n) continue; out.ring(`${s.key}:${g.r}${g.c}`, G.x0 + c * (G.cw + G.g), G.y0 + r * (G.ch + G.g), G.cw, G.ch, g.r.length === 1); }
  }
  function part([type, what], i, out) {
    if (type === 'lane') return lanes[what].draw(i, out);
    const v = live[i].now.get(what); if (v === undefined || v === null) return [0, 0];
    const size = D[what.kind](what, v, trace.steps[i], i, out); pointers(i, what, v, out); return size;
  }
  /* room for every part at its largest, so nothing jumps while it runs */
  const none = new Proxy({}, { get: () => () => {} });
  const sizeOf = (p) => { let w = 0, h = 0; for (let i = 0; i < N; i++) { const s = part(p, i, none); w = Math.max(w, s[0]); h = Math.max(h, s[1]); } return [w, h]; };
  // a long list grows sideways too, or it makes everything else small
  const fitOf = (p) => { const z = sizeOf(p), s = p[1]; if (p[0] !== 'slot' || (s.kind !== 'plates' && s.kind !== 'map' && s.kind !== 'set') || z[1] < 250) return z; s.room = Math.min(780, Math.max(s.kind === 'plates' ? 440 : 300, Math.sqrt(z[0] * z[1] * 2.4))); return sizeOf(p); };
  const sa = A.map(fitOf), sb = B.map(fitOf);
  const chipW = chips.map((s) => { let w = wide(s.n, 13) + 24; for (let i = 0; i < N; i++) { const v = chipNow(s, i); if (v !== undefined) w = Math.max(w, Math.min(190, wide(text(v, trace.steps[i].heap), 22) + 26)); } return Math.max(62, w); });

  function arrange(aspect) {
    const V = 22, H = 56, all = [...A.map((p, j) => [p, sa[j]]), ...B.map((p, j) => [p, sb[j]])];
    const col = (l) => ({ l, w: Math.max(0, ...l.map((x) => x[1][0])), h: l.reduce((t, x) => t + x[1][1], 0) + V * Math.max(0, l.length - 1) });
    const opts = [[col(all)]]; for (let q = 1; q < all.length; q++) opts.push([col(all.slice(0, q)), col(all.slice(q))]);
    const lines = (W) => { const l = [[]]; let x = 0; chips.forEach((s, j) => { if (x && x + chipW[j] > W) { l.push([]); x = 0; } l.at(-1).push([j, x]); x += chipW[j] + 10; }); return l; };
    const fit = (cols, q) => { const w = cols.reduce((t, c) => t + c.w, 0) + H * (cols.length - 1), h = Math.max(...cols.map((c) => c.h)), W = Math.max(w, Math.min(520, chipW.reduce((t, c) => t + c + 10, 0))), l = lines(W), ch = chips.length ? l.length * 66 + 14 : 0; const k = Math.min(aspect / W, 1 / (h + ch)); return { cols, w, h, W, l, ch, k: k * (cols.length > 1 && q === A.length ? 1.06 : 1) }; };
    const best = opts.map(fit).sort((p, q) => q.k - p.k)[0], spots = []; let x = (best.W - best.w) / 2;
    for (const c of best.cols) { let y = best.ch + (best.h - c.h) / 2; for (const [p, sz] of c.l) { spots.push([p, x + (c.w - sz[0]) / 2, y]); y += sz[1] + V; } x += c.w + H; }
    return { w: best.W, h: best.h + best.ch, spots, chipLines: best.l };
  }
  function frame(i, plan) {
    const st = trace.steps[i], out = collector(st, i);
    for (const [p, x, y] of plan.spots) { out.at(x, y); part(p, i, out); }
    plan.chipLines.forEach((l, r) => l.forEach(([j, x]) => {
      const s = chips[j], v = chipNow(s, i); if (v === undefined) return; const w = st.w.some((q) => q.n === s.n && 'to' in q) || (isRef(v) && st.w.some((q) => q.o === v.ref));      out.list.push({ z: 2, type: 'chip', k: 'chip:' + s.n, x, y: r * 66, w: chipW[j], h: 54, n: s.n, t: v === undefined ? '' : text(v, st.heap), warm: w ? 1 : 0, heat: !w && st.r.some((q) => q.n === s.n) ? 1 : 0, dim: v === undefined ? 1 : 0, ans: s.n === ans ? 1 : 0, id: 'chip:' + s.n });
    }));
    if (mini) { out.list = out.list.filter((q) => q.type !== 'word' && !(q.type === 'tag' && q.side)); out.list.forEach((q) => { q.sub = undefined; }); }
    out.list.sort((a, b) => a.z - b.z);
    /* light from what was read to what was written */
    const spot = new Map(out.list.filter((q) => q.id).map((q) => [q.id, q])), flows = [], ids = (l) => l.map((q) => (q.s !== undefined ? out.list.find((c) => c.type === 'cell' && c.heat && c.id && c.k.endsWith('.' + q.s + ':' + q.i)) : q.o !== undefined ? spot.get(q.o + ':' + (q.key !== undefined ? q.key + '=' : q.i ?? 'val')) || spot.get(q.o + ':' + q.key) : spot.get('chip:' + q.n))).filter(Boolean);
    const to = [...new Set(ids(st.w.filter((q) => !q.out)))], from = [...new Set([...ids(st.r.filter((q) => q.n === undefined)), ...(to.some((q) => q.type === 'cell') ? ids(st.r.filter((q) => q.n !== undefined)) : [])])];
    if (to.length <= 3) for (const t of to) for (const f of from.slice(0, 5)) if (f !== t) flows.push([f.k, t.k]);
    return { items: out.list, flows };
  }
  /* the moments the answer changes */
  const key = trace.steps.map((st, i) => st.kind === 'end' || (ans && st.w.some((w) => (w.n === ans && 'to' in w && !w.fresh && String(text(w.from)) !== String(text(w.to))) || (w.o !== undefined && live[i].owner.get(w.o)?.n === ans)))).map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
  return { frame, arrange, steps: trace.steps, key, ans };
}

/* ---------- painting ---------- */
const mix = (a, b, t) => a + (b - a) * t;
const rgb = (a, b, t) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t)))})`;
const FACE = [24, 36, 50], DEEP = [9, 14, 21], EDGE = [74, 88, 102], READ = [28, 74, 122], RLINE = [104, 176, 255], SIGNAL = [255, 198, 40], INK = [21, 32, 43], PAPER = [236, 238, 239], ONFACE = [74, 62, 22];
const lum = (...m) => m.reduce((c, [to, t]) => c.map((v, i) => mix(v, to[i], t)), FACE);
let sprite = null;
function glow() { if (sprite) return sprite; sprite = document.createElement('canvas'); sprite.width = sprite.height = 128; const g = sprite.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(90,165,255,.85)'); r.addColorStop(.35, 'rgba(60,130,235,.28)'); r.addColorStop(1, 'rgba(40,90,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return sprite; }

export function createPainter() {
  const live = new Map(); let flows = [], shown = null, t = 0;
  const NUM = ['x', 'y', 'w', 'h', 'x1', 'y1', 'x2', 'y2', 'bend', 'dim', 'on', 'busy', 'lit', 'ans', 'heat', 'warm', 'r'];
  function set(fr, instant) {
    const seen = new Set();
    for (const it of fr.items) {
      seen.add(it.k); let o = live.get(it.k);
      if (!o) { o = { a: instant ? 1 : 0, c: {}, z: it.z }; for (const n of NUM) if (typeof it[n] === 'number') o.c[n] = it[n]; if (!instant && it.from) o.c.y += it.from; else if (!instant && it.type === 'cell') o.c.y -= 10; live.set(it.k, o); }
      if (o.it && o.it.t !== it.t) o.flip = instant ? 0 : 1;
      o.it = it; o.gone = false; for (const n of NUM) if (typeof it[n] === 'number' && (instant || o.c[n] === undefined)) o.c[n] = it[n];
    }
    for (const [k, o] of live) if (!seen.has(k)) { o.gone = true; if (instant) live.delete(k); }
    shown = [...live.values()].sort((a, b) => a.z - b.z);
    flows = instant ? [] : fr.flows.map(([f, to], i) => ({ f, to, p: -i * .07 }));
  }
  const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
  const font = (g, w, s) => { g.font = `${w} ${s}px Archivo, system-ui, sans-serif`; };
  function move(dt) {
    let busy = false;
    for (const [k, o] of live) {
      const to = o.gone ? 0 : 1; o.a += (to - o.a) * (1 - Math.exp(-dt * (o.gone ? 11 : 9))); if (o.gone && o.a < .02) { live.delete(k); shown = null; continue; }
      if (Math.abs(to - o.a) > .01) busy = true;
      for (const n in o.c) { const v = o.it[n]; if (typeof v !== 'number') continue; const d = v - o.c[n]; const s = n === 'heat' || n === 'warm' ? (d > 0 ? 18 : 3.2) : 10.5; if (Math.abs(d) > .004) { o.c[n] += d * (1 - Math.exp(-dt * s)); busy = true; } else o.c[n] = v; }
      if (o.flip) { o.flip = Math.max(0, o.flip - dt * 5); busy = true; }
    }
    if (!shown) shown = [...live.values()].sort((a, b) => a.z - b.z);
    for (const f of flows) f.p += dt * 2.1; if (flows.length) busy = true; flows = flows.filter((f) => f.p < 1.15);
    return busy;
  }
  function draw(g, { x, y, k }) {
    g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = 'round'; g.textBaseline = 'alphabetic';
    const spr = glow();
    for (const o of shown || []) {
      const c = o.c, it = o.it; g.globalAlpha = o.a;
      if (it.type === 'band') { const gr = g.createLinearGradient(0, c.y, 0, c.y + c.h); gr.addColorStop(0, 'rgba(96,170,255,.30)'); gr.addColorStop(1, 'rgba(96,170,255,.10)'); g.fillStyle = gr; round(g, c.x, c.y, c.w, c.h, 9); g.fill(); g.strokeStyle = 'rgba(124,188,255,.75)'; g.lineWidth = 1.5; g.stroke(); }
      else if (it.type === 'floor') { g.fillStyle = 'rgba(125,137,148,.55)'; g.fillRect(c.x, c.y, c.w, 2); }
      else if (it.type === 'bar') { const gr = g.createLinearGradient(0, c.y - c.h, 0, c.y); const A1 = lum([READ, .35 + .65 * c.heat], [SIGNAL, c.warm]); gr.addColorStop(0, `rgb(${A1.map((v) => Math.min(255, v * 1.35 + 14) | 0)})`); gr.addColorStop(1, `rgb(${A1.map((v) => v * .62 | 0)})`); g.fillStyle = gr; round(g, c.x, c.y - c.h, c.w, Math.max(2, c.h), 3); g.fill(); }
      else if (it.type === 'edge') {
        const mx = (c.x1 + c.x2) / 2, my = (c.y1 + c.y2) / 2 + c.bend * 1.6; g.globalAlpha = o.a * (1 - .62 * c.dim);
        g.strokeStyle = rgb(it.blue ? [90, 160, 240] : c.lit > .4 ? RLINE : [120, 134, 148], SIGNAL, c.warm); g.lineWidth = (it.thin ? 1.2 : 1.8) + c.warm * 1.4 + (c.lit || 0) * .8; if (it.thin) g.setLineDash([4, 4]);
        g.beginPath(); g.moveTo(c.x1, c.y1); g.quadraticCurveTo(mx, my, c.x2, c.y2); g.stroke(); g.setLineDash([]);
        if (it.arrow) { const a = Math.atan2(c.y2 - my, c.x2 - mx); g.fillStyle = g.strokeStyle; g.beginPath(); g.moveTo(c.x2, c.y2); g.lineTo(c.x2 - Math.cos(a - .42) * 10, c.y2 - Math.sin(a - .42) * 10); g.lineTo(c.x2 - Math.cos(a + .42) * 10, c.y2 - Math.sin(a + .42) * 10); g.fill(); }
      }
      else if (it.type === 'cell' || it.type === 'chip') {
        const chip = it.type === 'chip', lift = 4 * c.warm + 2 * c.heat, on = c.on || 0, yy = c.y - lift, rr = chip ? 6 : c.r;
        if (c.heat > .04 && !chip) { g.globalAlpha = o.a * c.heat * .8; g.globalCompositeOperation = 'lighter'; g.drawImage(spr, c.x - 26, yy - 26, c.w + 52, c.h + 52); g.globalCompositeOperation = 'source-over'; g.globalAlpha = o.a; }
        const face = lum([DEEP, .55 * (c.dim || 0)], [ONFACE, on * .9], [READ, Math.max(c.heat, (c.busy || 0) * .7)], [SIGNAL, Math.max(c.warm, (c.ans || 0) * (chip ? 0 : 1))]);
        g.fillStyle = `rgb(${face.map((v) => v * .52 | 0)})`; round(g, c.x, yy + 4 + lift * .6, c.w, c.h, rr); g.fill();
        g.fillStyle = `rgb(${face.map((v) => v | 0)})`; round(g, c.x, yy, c.w, c.h, rr); g.fill();
        g.strokeStyle = rgb(on > .5 || (chip && c.ans > .5) ? [255, 198, 40] : EDGE, c.warm > .3 ? SIGNAL : RLINE, Math.max(c.heat, c.warm)); g.globalAlpha = o.a * (1 - .5 * (c.dim || 0)); g.lineWidth = 1.3; g.stroke(); g.globalAlpha = o.a;
        const bright = Math.max(c.warm, chip ? 0 : c.ans || 0) > .52, col = bright ? INK : PAPER;
        if (chip) {
          g.fillStyle = bright ? `rgb(${INK})` : '#A9B4BF'; font(g, 500, 13); g.textAlign = 'left'; g.fillText(it.n, c.x + 11, yy + 18);
          g.fillStyle = `rgb(${col})`; font(g, 700, 21); let s = it.t; while (s.length > 3 && g.measureText(s).width > c.w - 20) s = s.slice(0, -2) + '…'; g.fillText(s, c.x + 11, yy + 43 - (o.flip || 0) * 5);
        } else {
          g.globalAlpha = o.a * (1 - .45 * (c.dim || 0) * (1 - c.heat)); g.fillStyle = `rgb(${col})`; g.textAlign = 'center'; let fs = it.small ? 13 : it.font; font(g, it.key ? 500 : 650, fs); let w = g.measureText(it.t).width; if (w > c.w - 8 && w > 0) { fs = Math.max(9, fs * (c.w - 8) / w); font(g, 650, fs); }
          g.fillText(it.t, c.x + c.w / 2, yy + c.h / 2 + fs * .36 - (o.flip || 0) * 6); g.globalAlpha = o.a;
          if (it.sub !== undefined) { g.fillStyle = '#8794A1'; font(g, 500, 12); g.fillText(it.sub, c.x + c.w / 2, c.y + c.h + 17); }
        }
      }
      else if (it.type === 'ring') { g.strokeStyle = it.main ? 'rgb(255,198,40)' : 'rgb(124,188,255)'; g.lineWidth = it.main ? 2.6 : 1.8; round(g, c.x - 2.5, c.y - 2.5, c.w + 5, c.h + 5, 7); g.stroke(); }
      else if (it.type === 'word') { g.fillStyle = it.bold ? '#ECEEEF' : '#9AA6B2'; font(g, it.bold ? 650 : 500, it.size); g.textAlign = 'left'; g.fillText(it.t, c.x, c.y); }
      else if (it.type === 'tag') {
        font(g, 650, 13.5); const w = g.measureText(it.t).width + 14, up = c.y - 2; if (it.side) c.x += w / 2;
        g.fillStyle = rgb([199, 208, 216], SIGNAL, c.warm); g.beginPath(); if (it.side) { g.moveTo(c.x - w / 2 - 4, up + 9.5); g.lineTo(c.x - w / 2 + 1, up + 4); g.lineTo(c.x - w / 2 + 1, up + 15); } else g.moveTo(c.x, up - 5); if (!it.side) { g.lineTo(c.x - 5, up + 1); g.lineTo(c.x + 5, up + 1); } g.fill(); round(g, c.x - w / 2, up, w, 19, 4); g.fill();
        g.fillStyle = `rgb(${INK})`; g.textAlign = 'center'; g.fillText(it.t, c.x, up + 14); if (it.side) c.x -= w / 2;
      }
    }
    g.globalCompositeOperation = 'lighter';
    for (const f of flows) {
      const a = live.get(f.f)?.c, b = live.get(f.to)?.c; if (!a || !b || f.p < 0) continue; const x1 = a.x + a.w / 2, y1 = a.y + a.h / 2, x2 = b.x + b.w / 2, y2 = b.y + b.h / 2, h = Math.min(90, 26 + Math.hypot(x2 - x1, y2 - y1) * .22), mx = (x1 + x2) / 2, my = Math.min(y1, y2) - h;
      for (let q = 0; q < 16; q++) { const p = f.p - q * .018; if (p < 0 || p > 1) continue; const e = p * p * (3 - 2 * p), u = 1 - e, X = u * u * x1 + 2 * u * e * mx + e * e * x2, Y = u * u * y1 + 2 * u * e * my + e * e * y2, s = 26 * (1 - q / 18); g.globalAlpha = (1 - q / 16) * .8; g.drawImage(spr, X - s / 2, Y - s / 2, s, s); }
    }
    g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  return { set, move, draw, clear() { live.clear(); shown = []; flows = []; } };
}
