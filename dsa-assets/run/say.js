/* One plain sentence for every step the code takes. **name** marks a word from the code. */
import { src, Chr, Dbl } from './java.js';

export const num = (v) => (v === 2147483647 || v === 9223372036854775807n ? '∞' : v === -2147483648 || v === -9223372036854775808n ? '−∞' : String(v).replace('-', '−'));
export function text(v, heap, deep = 0) {        // a short way to write any value
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number' || typeof v === 'bigint') return num(v);
  if (typeof v === 'string') return v === '' ? '""' : v;
  if (typeof v === 'boolean') return String(v);
  if (v instanceof Chr) return v.c ? String.fromCharCode(v.c) : '·';
  if (v instanceof Dbl) return num(Number.isInteger(v.d) ? v.d : +v.d.toFixed(2));
  if (v.id && !v.ref) v = { ref: v.id };
  const o = heap && heap.get(v.ref); if (!o) return '…';
  const list = (a, n) => (deep > 2 ? '…' : a.slice(0, 8).map((x) => text(x, heap, deep + 1)).join(', ') + (n > 8 ? ', …' : ''));
  if (o.k === 'arr' && o.t === 'char' && o.d === 1) return o.a.map((c) => text(c)).join('');
  if (o.k === 'arr' || o.k === 'list' || o.k === 'heap') return o.n ? '[' + list(o.a, o.n) + ']' : '[ ]';
  if (o.k === 'set') return '{' + list(o.a.map((e) => e[0]), o.n) + '}';
  if (o.k === 'map') return '{' + o.a.slice(0, 5).map((e) => text(e[0], heap, deep + 1) + ': ' + text(e[1], heap, deep + 1)).join(', ') + '}';
  if (o.k === 'sb') return o.v === '' ? '""' : o.v;
  if (o.k === 'inst') return 'val' in o.f ? text(o.f.val, heap, deep + 1) : 'node';
  return '…';
}

const b = (s) => '**' + s + '**';
const plain = (v) => v === null || typeof v !== 'object' || v instanceof Chr || v instanceof Dbl;
const flat = (n, op) => (n.k === 'bin' && n.op === op ? [...flat(n.l, op), ...flat(n.r, op)] : n.k === 'paren' && n.a.k === 'bin' && n.a.op === op ? flat(n.a, op) : [n]);
const inside = (n, f) => { if (!n || typeof n !== 'object') return false; if (f(n)) return true; for (const k in n) { if (k === 'env' || k === 'ty') continue; const x = n[k]; if (Array.isArray(x) ? x.some((y) => inside(y, f)) : x && x.k && inside(x, f)) return true; } return false; };

export function say(st) {
  const heap = st.heap, T = (v) => text(v, heap);
  const val = (n) => { if (!st.v.has(n.id)) return null; const v = st.v.get(n.id); return plain(v) ? (typeof v === 'string' ? `"${v}"` : v instanceof Chr ? `'${T(v)}'` : T(v)) : null; };
  const filled = (n) => src(n, val);
  const ran = (n) => inside(n, (x) => st.v.has(x.id));
  const lit = (n) => n && (n.k === 'lit' || (n.k === 'un' && n.a.k === 'lit'));

  function test(c) {                     // a question and its answer
    let q = c, yes = st.yes;
    const ands = flat(c, '&&'), ors = flat(c, '||');
    if (ands.length > 1 && !yes) q = ands.filter(ran).at(-1) || c;
    else if (ors.length > 1 && yes) q = ors.filter(ran).at(-1) || c;
    else if (ands.length > 2 && yes) return `Every check passes: ${b(src(ands[ands.length - 1]))}.`;
    else if (ors.length > 2 && !yes) return st.loop ? 'None of the checks is true.' : 'None of these is true, so go on.';
    const one = q !== c, one0 = () => yes, yesOf = (_, y) => y;
    const code = src(q), v = filled(q).replace(/\btrue && |\bfalse \|\| /g, '');
    const no = q.k === 'un' && q.op === '!', m = no ? (q.a.k === 'paren' ? q.a.a : q.a) : q, truth = no ? !yesOf(q, one0()) : yesOf(q, one0());
    if (m.k === 'call' && m.o) {
      if (m.m === 'isEmpty') return no ? `Is anything left in ${b(src(m.o))}? ${truth ? 'No' : 'Yes'}.` : `Is ${b(src(m.o))} empty? ${truth ? 'Yes' : 'No'}.`;
      if (m.m === 'containsKey' || m.m === 'contains') return `Is ${filled(m.args[0])} in ${b(src(m.o))}? ${truth ? 'Yes' : 'No'}.`;
    }
    if (q.k === 'un' && q.op === '!') return `Is it true that ${b(code)}? ${one ? (yes ? 'Yes' : 'No') : yes ? 'Yes' : 'No'}.`;
    return `Is ${b(code)}? ${v !== code && v.length < 48 && !/^(true|false)$/.test(v) ? v + ', ' + (yes ? 'yes' : 'no') : yes ? 'Yes' : 'No'}.`;
  }
  function put(n, l, from, to) {         // a value changed
    const name = b(src(l, (x) => (x.k !== 'name' ? null : null)));
    const spot = (x) => (x.k === 'idx' ? spot(x.o) + '[' + (val(x.i) ?? filled(x.i)) + ']' : src(x));
    const where = l.k === 'idx' ? b(spot(l)) : l.k === 'idx' ? b(src(l.o) + '[' + (val(l.i) ?? filled(l.i)) + ']') : name;
    if (!plain(to)) return l.k === 'name' ? `${where} is now ${heap.get(to.id)?.k === 'inst' ? 'on node ' + T(to) : T(to)}.` : `${b(src(l))} now points to ${T(to)}.`;
    if (to === null) return `${where} is now empty (null).`;
    const r = n.r;
    if (n.op === '=' && r && r.k === 'call' && r.o?.n === 'Math' && plain(from) && from !== null) {
      const me = src(l), other = r.args.find((a) => src(a) !== me);
      if (r.args.some((a) => src(a) === me)) {
        const s = st.v.get('b' + other.id), o = filled(other) + (other.k === 'bin' && s !== undefined ? ' = ' + T(s) : ''); const big = r.m === 'max';
        return T(from) === T(to) ? `${where} stays ${T(to)}: ${o} is not ${big ? 'bigger' : 'smaller'}.` : `${where} gets ${big ? 'bigger' : 'smaller'}: ${T(from)} becomes ${T(to)}.`;
      }
      return `${where} takes the ${big(r) ? 'larger' : 'smaller'} of ${r.args.map(filled).join(' and ')}: ${T(to)}.`;
    }
    if (n.op !== '=') { const o = n.op.slice(0, -1); return o === '|' || o === '&' ? `${where} is now ${T(to)}.` : `${where}: ${T(from)} ${o === '-' ? '−' : o === '*' ? '×' : o} ${filled(r)} = ${T(to)}.`; }
    const f = filled(r);
    return f === T(to) || f === `'${T(to)}'` || f === `"${T(to)}"` || f.length > 40 || lit(r) ? `${where} is now ${T(to)}.` : `${where} = ${f} = ${T(to)}.`;
  }
  const big = (r) => r.m === 'max';
  function does(n) {
    if (n.k === 'paren') return does(n.a);
    if (n.k === 'assign') { const w = [...st.w].reverse().find((x) => 'to' in x && !x.fresh && (n.l.k === 'name' ? x.n === n.l.n : n.l.k === 'idx' ? 'i' in x : 'f' in x)); return w ? put(n, n.l, w.from, w.to) : ''; }
    if (n.k === 'post' || n.k === 'pre') { const w = st.w.find((x) => 'to' in x && (n.a.k !== 'name' || x.n === n.a.n)); const at = n.a.k === 'idx' ? b(src(n.a.o) + '[' + (val(n.a.i) ?? filled(n.a.i)) + ']') : b(src(n.a)); return w ? `${at} ${n.op === '++' ? 'goes up' : 'goes down'} to ${T(w.to)}.` : ''; }
    if (n.k === 'call') {
      const o = n.o ? b(src(n.o)) : '', a = n.args.map((x) => (x.k === 'lambda' || x.k === 'mref' ? '' : inside(x, (y) => y.k === 'new' || y.k === 'newarr') ? '' : filled(x)));
      if (!n.o) return `${b(n.m)} is done.`;
      const cls = n.o.k === 'name' ? n.o.n : '';
      if (cls === 'Arrays' || cls === 'Collections') return n.m === 'sort' ? `Sort ${b(src(n.args[0]))}${n.args[1] ? ' in the order we need' : ''}.` : n.m === 'fill' ? `Fill ${b(src(n.args[0]))} with ${a[1]}.` : n.m === 'reverse' ? `Turn ${b(src(n.args[0]))} around.` : '';
      switch (n.m) {
        case 'put': return `Write down in ${o}: ${a[0]} is ${a[1] || 'a new entry'}.`;
        case 'merge': { const up = a[1]; const e = st.w.find((w) => w.key !== undefined), m = e && heap.get(e.o), v = m && m.a.find((x) => x[2] === e.key); return `${up.startsWith('−') || up.startsWith('-') ? 'Take one' : 'Count one more'} ${a[0]} in ${o}${v ? ': now ' + T(v[1]) : ''}.`; }
        case 'add': case 'offer': case 'addLast': return n.args.length === 2 ? `Put ${a[1]} at the front of ${o}.` : `Add ${a[0] || 'it'} to ${o}.`;
        case 'push': return `Push ${a[0] || 'it'} on ${o}.`;
        case 'pop': case 'poll': return `Take the ${n.m === 'pop' ? 'top' : 'next'} item off ${o}.`;
        case 'append': return `Add ${a[0]} to the end of ${o}.`;
        case 'insert': return `Put ${a[1]} at the front of ${o}.`;
        case 'deleteCharAt': return `Step back: drop the last letter of ${o}.`;
        case 'remove': return /size\(\)/.test(src(n.args[0] || null)) ? `Step back: drop the last item of ${o}.` : `Take ${a[0] || 'one'} out of ${o}.`;
        case 'addAll': return `Add all of ${b(src(n.args[0]))} to ${o}.`;
        case 'putIfAbsent': return `Make sure ${o} knows ${a[0]}.`;
        case 'set': return `${b(src(n.o) + '[' + a[0] + ']')} is now ${a[1]}.`;
      }
      return `${b(src(n))}.`;
    }
    return `${b(src(n))}.`;
  }

  switch (st.kind) {
    case 'decl': return st.node.vars.map((v) => {
      const w = st.w.find((x) => x.n === v.n && x.fresh), i = v.init;
      if (!i) return `${b(v.n)} is ready.`;
      if (i.k === 'new' || (i.k === 'newarr' && !i.lit)) {
        const o = w && w.to && heap.get(w.to.id);
        if (o && (o.k === 'arr')) return `${b(v.n)} starts with ${o.n} ${o.t === 'boolean' ? 'times false' : /^(int|long|double)$/.test(o.t) && o.d === 1 ? (o.n === 1 ? 'zero' : 'zeros') : o.d > 1 ? 'rows' : 'empty places'}.`;
        return o && o.n ? `${b(v.n)} starts as ${T(w.to)}.` : o && o.k === 'inst' ? `${b(v.n)} is a new node.` : `${b(v.n)} starts empty.`;
      }
      const t = T(w.to), f = filled(i);
      if (lit(i)) return `${b(v.n)} starts at ${t}.`;
      if (!plain(w.to)) return heap.get(w.to.id)?.k === 'inst' ? `${b(v.n)} is on node ${t}.` : `${b(v.n)} is ${t}.`;
      return f === t || f === `'${t}'` || f === `"${t}"` || f.length > 40 || !inside(i, (x) => x.k === 'bin' || x.k === 'tern' || (x.k === 'call' && x.o?.n === 'Math')) ? `${b(v.n)} is ${t}.` : `${b(v.n)} = ${f} = ${t}.`;
    }).filter(Boolean).slice(0, 3).join(' ');
    case 'expr': return st.node.list.map(does).filter(Boolean).slice(0, 3).join(' ');
    case 'cond': {
      if (st.node.k === 'for') {
        const w = st.w.filter((x) => 'to' in x), who = w.map((x) => (st.first ? `${b(x.n)} starts at ${T(x.to)}` : `${b(x.n)} moves to ${T(x.to)}`)).join(', ');
        if (st.yes) return (who || 'Go round again') + '.';
        return `${who ? who + ', so' : 'So'} this loop is finished.`;
      }
      return (st.loop ? (st.yes ? '' : 'The loop stops here. ') : '') + test(st.c);
    }
    case 'each': return `Next ${b(st.node.n)}: ${st.item === null ? 'the next entry' : T(st.item)}.`;
    case 'call': return `Call ${b(st.node.n)} with ${st.node.ps.map((q) => { const v = st.frames.at(-1).vars.find((x) => x[0] === q.n); return v ? `${q.n} = ${T(v[1])}` : ''; }).filter((x) => x && x.length < 34).slice(-3).join(', ') || 'the next part'}.`;
    case 'return': return st.deep ? (st.has ? `${b(st.frames.at(-1).fn)} gives back ${T(st.ret)}.` : `Nothing more to do here, so ${b(st.frames.at(-1).fn)} returns.`) : st.has ? `Return ${b(src(st.node.a))}: ${T(st.ret)}.` : 'Return.';
    case 'jump': return st.node.k === 'break' ? 'Leave this loop.' : 'Skip this one and go to the next.';
    case 'end': return st.error ? `It stops here: ${st.error}.` : '';
  }
  return '';
}
