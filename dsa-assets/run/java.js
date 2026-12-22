/* A small Java: reads the solutions on the page, runs them, and writes down every step.
   parse(code) -> program; format(program) -> tidy lines with the place of every statement;
   run(program, signature, args) -> { steps, calls, result, error }.
   int is a JS number, long a BigInt, double a Dbl, char a Chr, so arithmetic behaves like Java's. */

const PRIM = new Set(['int', 'long', 'double', 'char', 'boolean', 'void', 'float', 'byte', 'short']);

/* ---------- reading ---------- */
function lex(src) {
  const out = [], notes = [];
  const re = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|0[xX][0-9a-fA-F]+[lL]?|\d+\.\d+|\d+[lLdDfF]?|[A-Za-z_$][\w$]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])'|->|::|\+\+|--|&&|\|\||[-+*/%&|^!=<]=|<<=?|[-+*/%&|^!=<>~?:;,.(){}[\]@]/gy;
  let m, at = 0;
  while (at < src.length && (re.lastIndex = at, m = re.exec(src))) {
    const v = m[0], c = v[0]; at = re.lastIndex;
    if (/\s/.test(c)) continue;
    if (v.startsWith('//') || v.startsWith('/*')) { notes.push({ s: m.index, text: v.replace(/^\/\/\s?|^\/\*\s?|\s?\*\/$/g, ''), after: out.length && !src.slice(out[out.length - 1].e, m.index).includes('\n') }); continue; }
    const t = /\d/.test(c) ? 'num' : /[A-Za-z_$]/.test(c) ? 'id' : c === '"' ? 'str' : c === "'" ? 'chr' : 'op';
    out.push({ t, v, s: m.index, e: at });
  }
  if (at < src.length) throw new Error('Cannot read: ' + src.slice(at, at + 20));
  out.push({ t: 'eof', v: '', s: src.length, e: src.length });
  return { toks: out, notes };
}

const LEVEL = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '>>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '>>>=']);
const unescape = (s) => s.replace(/\\(.)/g, (_, c) => ({ n: '\n', t: '\t', 0: '\0' }[c] ?? c));

export function parse(src) {
  const { toks, notes } = lex(src);
  let p = 0, ids = 0, noteAt = 0;
  const cur = () => toks[p], is = (v) => toks[p].v === v && toks[p].t !== 'str' && toks[p].t !== 'chr';
  const node = (k, s, o) => ({ k, id: ids++, s, ...o });
  const eat = (v) => { if (!is(v)) throw new Error(`Expected ${v} but found ${cur().v || 'the end'} near "${src.slice(cur().s, cur().s + 24)}"`); return toks[p++]; };
  const got = (v) => (is(v) ? (p++, true) : false);
  const ident = () => { if (cur().t !== 'id') throw new Error('Expected a name near "' + src.slice(cur().s, cur().s + 24) + '"'); return toks[p++].v; };

  // '>' is read one at a time, so nested generics close; operators join them back when they touch
  function op() {
    if (!is('>')) return cur().t === 'op' ? { v: cur().v, n: 1 } : { v: '', n: 0 };
    let v = '>', n = 1;
    while (n < 3 && toks[p + n].v === '>' && toks[p + n].s === toks[p + n - 1].e) { v += '>'; n++; }
    const nx = toks[p + n];
    if (nx.s === toks[p + n - 1].e && (nx.v === '=' || nx.v === '==')) { if (nx.v === '=') { v += '='; n++; } }
    return { v, n };
  }
  function type() {
    const at = p;
    if (cur().t !== 'id') return null;
    let n = ident();
    while (is('.') && toks[p + 1].t === 'id') { p++; n += '.' + ident(); }
    let g = null;
    if (is('<')) {
      p++; g = [];
      while (!is('>')) { if (got('?')) { g.push({ n: '?', d: 0 }); } else { const a = type(); if (!a) { p = at; return null; } g.push(a); } if (!got(',') && !is('>')) { p = at; return null; } }
      p++;
    }
    let d = 0;
    while (is('[') && toks[p + 1].v === ']') { p += 2; d++; }
    return { n, g, d };
  }
  const tryType = () => { const at = p; const t = type(); if (t && cur().t === 'id') return t; p = at; return null; };

  function comma(end, one) { const l = []; while (!is(end)) { l.push(one()); if (!got(',')) break; } eat(end); return l; }
  function arrayLit() { const s = eat('{').s; const items = []; while (!is('}')) { items.push(is('{') ? arrayLit() : expr()); if (!got(',')) break; } eat('}'); return node('arrlit', s, { items }); }

  function primary() {
    const t = cur();
    if (t.t === 'num') {
      p++;
      if (/^0x/i.test(t.v)) { const long = /l$/i.test(t.v), h = BigInt(t.v.replace(/l$/i, '')); return node('lit', t.s, { v: long ? h : Number(BigInt.asIntN(32, h)), src: t.v }); }
      if (/l$/i.test(t.v)) return node('lit', t.s, { v: BigInt(t.v.slice(0, -1)), src: t.v });
      if (/[.dDfF]/.test(t.v)) return node('lit', t.s, { v: new Dbl(parseFloat(t.v)), src: t.v });
      return node('lit', t.s, { v: Number(t.v), src: t.v });
    }
    if (t.t === 'str') { p++; return node('lit', t.s, { v: unescape(t.v.slice(1, -1)), src: t.v }); }
    if (t.t === 'chr') { p++; return node('lit', t.s, { v: chr(unescape(t.v.slice(1, -1)).charCodeAt(0)), src: t.v }); }
    if (is('(')) {
      // lambda, cast or brackets
      let q = p + 1; while (toks[q].t === 'id' || toks[q].v === ',') q++;
      if (toks[q].v === ')' && toks[q + 1].v === '->') { p++; const ps = comma(')', ident); p++; return lambda(t.s, ps); }
      if (PRIM.has(toks[p + 1].v) || /^(Integer|Long|String)$/.test(toks[p + 1].v)) {
        const at = p; p++; const ty = type();
        if (ty && is(')')) { p++; return node('cast', t.s, { ty, a: unary() }); }
        p = at;
      }
      p++; const e = expr(); eat(')'); return node('paren', t.s, { a: e });
    }
    if (is('new')) {
      p++; const at = p; let n = ident();
      if (is('<')) { p = at; const ty = type(); if (!ty) { p = at; ident(); eat('<'); eat('>'); } n = toks[at].v; }
      if (is('[')) {
        const dims = []; let d = 0;
        while (is('[')) { p++; if (is(']')) { p++; d++; } else { dims.push(expr()); eat(']'); d++; } }
        if (is('{')) { const lit = arrayLit(); return node('newarr', t.s, { n, d, lit }); }
        return node('newarr', t.s, { n, d, dims });
      }
      if (is('{')) { /* new int[]{...} read as a type with dims */ }
      const m = toks[at + 1];
      if (m.v === '[' || is('{')) { return node('newarr', t.s, { n, d: 1, lit: arrayLit() }); }
      eat('('); const gen = toks[at + 1].v === '<';
      return node('new', t.s, { n, gen, args: comma(')', expr) });
    }
    if (t.t === 'id') {
      if (toks[p + 1].v === '->') { p += 2; return lambda(t.s, [t.v]); }
      if (t.v === 'true' || t.v === 'false') { p++; return node('lit', t.s, { v: t.v === 'true', src: t.v }); }
      if (t.v === 'null') { p++; return node('lit', t.s, { v: null, src: 'null' }); }
      if (toks[p + 1].v === '[' && toks[p + 2].v === ']') { const ty = type(); eat('::'); ident(); return node('mref', t.s, { n: ty.n + '[]', m: 'new' }); }
      p++;
      if (is('(')) { p++; return node('call', t.s, { o: null, m: t.v, args: comma(')', expr) }); }
      if (is('::')) { p++; return node('mref', t.s, { n: t.v, m: ident() }); }
      return node('name', t.s, { n: t.v });
    }
    throw new Error('Cannot read "' + src.slice(t.s, t.s + 24) + '"');
  }
  function lambda(s, ps) { return is('{') ? node('lambda', s, { ps, body: stmt() }) : node('lambda', s, { ps, ex: expr() }); }
  function postfix() {
    let e = primary();
    for (;;) {
      if (is('.')) { p++; const m = ident(); e = got('(') ? node('call', e.s, { o: e, m, args: comma(')', expr) }) : node('field', e.s, { o: e, f: m }); }
      else if (is('[')) { p++; const i = expr(); eat(']'); e = node('idx', e.s, { o: e, i }); }
      else if (is('++') || is('--')) e = node('post', e.s, { op: toks[p++].v, a: e });
      else return e;
    }
  }
  function unary() {
    const t = cur();
    if (t.t === 'op' && ['-', '!', '~', '+'].includes(t.v)) { p++; return node('un', t.s, { op: t.v, a: unary() }); }
    if (is('++') || is('--')) { p++; return node('pre', t.s, { op: t.v, a: unary() }); }
    return postfix();
  }
  function binary(min) {
    let l = unary();
    for (;;) { const o = op(), lv = LEVEL[o.v]; if (!lv || lv < min) return l; p += o.n; l = node('bin', l.s, { op: o.v, l, r: binary(lv + 1) }); }
  }
  function expr() {
    const l = binary(1);
    if (is('?')) { p++; const a = expr(); eat(':'); return node('tern', l.s, { c: l, a, b: expr() }); }
    const o = op();
    if (ASSIGN.has(o.v)) { p += o.n; return node('assign', l.s, { op: o.v, l, r: expr() }); }
    return l;
  }

  function declRest(s, ty, semi = true) {
    const vars = [];
    do { const n = ident(); let d = 0; while (got('[')) { eat(']'); d++; } const t = d ? { ...ty, d: ty.d + d } : ty; vars.push({ n, ty: t, init: got('=') ? (is('{') ? arrayLit() : expr()) : null }); } while (got(','));
    if (semi) eat(';');
    return node('decl', s, { ty, vars });
  }
  const params = () => comma(')', () => { got('final'); const ty = type(); return { ty, n: ident() }; });
  function takeNotes(at) { const l = []; while (noteAt < notes.length && notes[noteAt].s < at) { l.push(notes[noteAt].text); noteAt++; } return l; }

  function stmt() {
    const nt = takeNotes(cur().s), x = stmt0();
    if (nt.length) x.notes = [...nt, ...(x.notes || [])];
    // a comment on the same line belongs to what was just read
    if (noteAt < notes.length && notes[noteAt].after && notes[noteAt].s >= toks[p - 1].e && notes[noteAt].s < cur().s) x.tail = notes[noteAt++].text;
    return x;
  }
  function stmt0() {
    const t = cur();
    if (is('{')) { p++; const body = []; while (!is('}')) body.push(stmt()); eat('}'); return node('block', t.s, { body }); }
    if (got(';')) return node('empty', t.s, {});
    if (got('if')) { eat('('); const c = expr(); eat(')'); const a = stmt(); const b = got('else') ? stmt() : null; return node('if', t.s, { c, a, b }); }
    if (got('while')) { eat('('); const c = expr(); eat(')'); return node('while', t.s, { c, a: stmt() }); }
    if (got('do')) { const a = stmt(); eat('while'); eat('('); const c = expr(); eat(')'); eat(';'); return node('dowhile', t.s, { c, a }); }
    if (got('for')) {
      eat('('); const at = p, ty = tryType();
      if (ty && toks[p + 1].v === ':') { const n = ident(); p++; const o = expr(); eat(')'); return node('foreach', t.s, { ty, n, o, a: stmt() }); }
      p = at;
      const init = is(';') ? null : (() => { const ty2 = tryType(); return ty2 ? declRest(cur().s, ty2, false) : exprs(); })(); eat(';');
      const c = is(';') ? null : expr(); eat(';');
      const u = is(')') ? null : exprs(); eat(')');
      return node('for', t.s, { init, c, u, a: stmt() });
    }
    if (got('return')) { const a = is(';') ? null : expr(); eat(';'); return node('return', t.s, { a }); }
    if (got('break')) { eat(';'); return node('break', t.s, {}); }
    if (got('continue')) { eat(';'); return node('continue', t.s, {}); }
    if (got('class')) {
      const n = ident(); eat('{'); const fields = [], methods = []; const cls = node('class', t.s, { n, fields, methods });
      while (!is('}')) {
        if (cur().v === n && toks[p + 1].v === '(') { const s = cur().s; p += 2; const ps = params(); methods.push(node('fn', s, { n: '<init>', ps, body: stmt(), owner: n, ty: null })); continue; }
        const x = stmt(); (x.k === 'fn' ? (x.owner = n, methods) : fields).push(x);
      }
      eat('}'); return cls;
    }
    const ty = tryType();
    if (ty) {
      if (toks[p + 1].v === '(') { const n = ident(); p++; const ps = params(); return node('fn', t.s, { n, ty, ps, body: stmt() }); }
      return declRest(t.s, ty);
    }
    const x = exprs(); eat(';'); return x;
  }
  function exprs() { const s = cur().s, l = [expr()]; while (got(',')) l.push(expr()); return node('expr', s, { list: l }); }

  const body = [];
  while (cur().t !== 'eof') body.push(stmt());
  const end = takeNotes(Infinity);
  return { body, end, count: ids };
}

/* ---------- writing it back, tidy ---------- */
export function format(prog, sig) {
  const lines = []; const place = new Map();
  let line = null, tab = 0;
  const nl = () => { line = { tab, text: '' }; lines.push(line); };
  const put = (s) => { line.text += s; };
  const mark = (n, f) => { const l = lines.length - 1, c = line.text.length; f(); place.set(n.id, { line: l, from: c, to: line.text.length }); };
  const ty = (t) => t.n + (t.g ? '<' + t.g.map(ty).join(', ') + '>' : '') + '[]'.repeat(t.d);
  const ex = (n) => src(n);
  const small = (n) => { if (!['expr', 'return', 'break', 'continue', 'decl'].includes(n.k)) return false; return simple(n).length < 44; };
  const simple = (n) => {
    if (n.k === 'expr') return n.list.map(ex).join(', ') + ';';
    if (n.k === 'return') return 'return' + (n.a ? ' ' + ex(n.a) : '') + ';';
    if (n.k === 'decl') return decl(n) + ';';
    return n.k + ';';
  };
  const decl = (n) => ty(n.ty) + ' ' + n.vars.map((v) => v.n + (v.init ? ' = ' + ex(v.init) : '')).join(', ');
  const alone = (n) => (n.k === 'block' && n.body.length === 1 && !n.body[0].notes ? n.body[0] : n);

  function inner(n) {               // what follows if (...), for (...), else
    const one = alone(n);
    if (small(one) && one.k !== 'decl' && line.tab * 2 + line.text.length + simple(one).length < 52) { put(' '); mark(one, () => put(simple(one))); if (one.tail) put('  // ' + one.tail); return false; }
    put(' {'); tab++; (n.k === 'block' ? n.body : [n]).forEach(st); tab--; nl(); put('}'); return true;
  }
  function st(n) {
    (n.notes || []).forEach((t) => { nl(); put('// ' + t); });
    if (n.k === 'empty') return;
    nl(); bare(n);
    if (n.tail) put('  // ' + n.tail);
  }
  function bare(n) {
    switch (n.k) {
      case 'if': {
        put('if ('); mark(n.c, () => put(ex(n.c))); put(')');
        const braces = inner(n.a);
        if (n.b) { if (braces) put(' else'); else { nl(); put('else'); } if (n.b.k === 'if') { put(' '); bare(n.b); } else inner(n.b); }
        break;
      }
      case 'while': put('while ('); mark(n.c, () => put(ex(n.c))); put(')'); inner(n.a); break;
      case 'dowhile': put('do'); inner(n.a); put(' while ('); mark(n.c, () => put(ex(n.c))); put(');'); break;
      case 'for': mark(n, () => { put('for ('); if (n.init) put(n.init.k === 'decl' ? decl(n.init) : n.init.list.map(ex).join(', ')); put('; '); if (n.c) put(ex(n.c)); put('; '); if (n.u) put(n.u.list.map(ex).join(', ')); put(')'); }); inner(n.a); break;
      case 'foreach': mark(n, () => put(`for (${ty(n.ty)} ${n.n} : ${ex(n.o)})`)); inner(n.a); break;
      case 'block': put('{'); tab++; n.body.forEach(st); tab--; nl(); put('}'); break;
      case 'fn': mark(n, () => put((n.ty ? ty(n.ty) + ' ' : '') + (n.n === '<init>' ? n.owner : n.n) + '(' + n.ps.map((q) => ty(q.ty) + ' ' + q.n).join(', ') + ')')); put(' {'); tab++; n.body.body.forEach(st); tab--; nl(); put('}'); break;
      case 'class': put('class ' + n.n + ' {'); tab++; [...n.fields, ...n.methods].forEach(st); tab--; nl(); put('}'); break;
      default: mark(n, () => put(simple(n)));
    }
  }
  if (sig) { nl(); put(sig + ' {'); tab++; }
  prog.body.forEach((n) => st(n));
  prog.end.forEach((t) => { nl(); put('// ' + t); });
  if (sig) { tab--; nl(); put('}'); }
  return { lines, place };
}

const show = (v) => (typeof v === 'string' ? JSON.stringify(v) : String(v));
export function src(n, val) {       // val(node) may put a value in place of the code
  if (!n) return '';
  const v = val && val(n); if (v !== undefined && v !== null && v !== false) return v;
  const g = (x) => src(x, val);
  switch (n.k) {
    case 'lit': return n.src;
    case 'name': return n.n;
    case 'paren': return '(' + g(n.a) + ')';
    case 'field': return g(n.o) + '.' + n.f;
    case 'idx': return g(n.o) + '[' + g(n.i) + ']';
    case 'call': return (n.o ? g(n.o) + '.' : '') + n.m + '(' + n.args.map(g).join(', ') + ')';
    case 'new': return 'new ' + n.n + (n.gen ? '<>' : '') + '(' + n.args.map(g).join(', ') + ')';
    case 'newarr': return 'new ' + n.n + (n.lit ? '[]'.repeat(n.d) + g(n.lit) : n.dims.map((d) => '[' + g(d) + ']').join('') + '[]'.repeat(n.d - n.dims.length));
    case 'arrlit': return '{' + n.items.map(g).join(', ') + '}';
    case 'lambda': return (n.ps.length === 1 ? n.ps[0] : '(' + n.ps.join(', ') + ')') + ' -> ' + (n.ex ? g(n.ex) : '{ … }');
    case 'mref': return n.n + '::' + n.m;
    case 'cast': return '(' + n.ty.n + ') ' + g(n.a);
    case 'un': return n.op + g(n.a);
    case 'pre': return n.op + g(n.a);
    case 'post': return g(n.a) + n.op;
    case 'bin': return g(n.l) + ' ' + n.op + ' ' + g(n.r);
    case 'tern': return g(n.c) + ' ? ' + g(n.a) + ' : ' + g(n.b);
    case 'assign': return g(n.l) + ' ' + n.op + ' ' + g(n.r);
    default: return '';
  }
}

/* ---------- values ---------- */
export class Dbl { constructor(d) { this.d = d; } }
export class Chr { constructor(c) { this.c = c; } }
const chars = new Map();
export const chr = (c) => { if (!chars.has(c)) chars.set(c, new Chr(c)); return chars.get(c); };
let nextId = 1;
class Obj { constructor() { this.id = nextId++; this.ver = 0; } touch() { this.ver++; } }
export class Arr extends Obj { constructor(t, d, a) { super(); this.t = t; this.d = d; this.a = a; } }       // t: element type name, d: dims
export class List extends Obj { constructor(kind, a = []) { super(); this.kind = kind; this.a = a; } }        // ArrayList, LinkedList, ArrayDeque, Stack
export class SB extends Obj { constructor(s = '') { super(); this.s = s; } }
export class Inst extends Obj { constructor(cls, f) { super(); this.cls = cls; this.f = f; } }
export class PQ extends Obj {
  constructor(cmp) { super(); this.cmp = cmp; this.a = []; }
  up(i) { const x = this.a[i]; while (i > 0) { const q = (i - 1) >> 1; if (this.cmp(x, this.a[q]) >= 0) break; this.a[i] = this.a[q]; i = q; } this.a[i] = x; }
  down(i) { const n = this.a.length, x = this.a[i]; while (2 * i + 1 < n) { let c = 2 * i + 1; if (c + 1 < n && this.cmp(this.a[c], this.a[c + 1]) > 0) c++; if (this.cmp(x, this.a[c]) <= 0) break; this.a[i] = this.a[c]; i = c; } this.a[i] = x; }
  add(x) { this.a.push(x); this.up(this.a.length - 1); this.touch(); }
  poll() { if (!this.a.length) return null; const top = this.a[0], last = this.a.pop(); if (this.a.length) { this.a[0] = last; this.down(0); } this.touch(); return top; }
}
const hashOf = (k) => {
  if (k === null) return 0;
  if (typeof k === 'number') return k | 0;
  if (typeof k === 'bigint') return Number(BigInt.asIntN(32, k ^ (BigInt.asUintN(64, k) >> 32n)));
  if (k instanceof Chr) return k.c;
  if (typeof k === 'string') { let h = 0; for (let i = 0; i < k.length; i++) h = (Math.imul(31, h) + k.charCodeAt(i)) | 0; return h; }
  if (k instanceof List) return k.a.reduce((h, x) => (Math.imul(31, h) + hashOf(x)) | 0, 1);
  if (typeof k === 'boolean') return k ? 1231 : 1237;
  return k.id;
};
export const keyOf = (k) => (k === null ? 'null' : typeof k === 'number' ? 'i' + k : typeof k === 'bigint' ? 'l' + k : typeof k === 'string' ? 's' + k : k instanceof Chr ? 'c' + k.c : k instanceof Dbl ? 'd' + k.d : k instanceof List ? '[' + k.a.map(keyOf).join() + ']' : typeof k === 'boolean' ? 'b' + k : 'o' + k.id);
export class JMap extends Obj {     // HashMap, LinkedHashMap, TreeMap; sets keep keys only
  constructor(kind, set = false) { super(); this.kind = kind; this.set = set; this.m = new Map(); this.cap = 16; }
  get size() { return this.m.size; }
  has(k) { return this.m.has(keyOf(k)); }
  get(k) { const e = this.m.get(keyOf(k)); return e ? e[1] : null; }
  put(k, v) { const id = keyOf(k), e = this.m.get(id); if (e) e[1] = v; else { this.m.set(id, [k, v]); while (this.m.size > this.cap * .75) this.cap *= 2; } this.touch(); }
  del(k) { const id = keyOf(k), e = this.m.get(id); if (!e) return false; this.m.delete(id); this.touch(); return e; }
  entries() {                       // in the order Java would walk it
    const l = [...this.m.values()];
    if (this.kind.startsWith('Tree')) return l.sort((a, b) => compare(a[0], b[0]));
    if (this.kind.startsWith('Linked')) return l;
    const slot = (k) => { const h = hashOf(k); return (h ^ (h >>> 16)) & (this.cap - 1); };
    return l.map((e, i) => [slot(e[0]), i, e]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
  }
}
class Entry { constructor(e) { this.e = e; } }
class Stream { constructor(a) { this.a = a; } }
class Cls { constructor(n) { this.n = n; } }
class Fn { constructor(f, name) { this.f = f; this.name = name; } }
const MAXL = 2n ** 63n - 1n, MINL = -(2n ** 63n);

const raw = (v) => (v instanceof Chr ? v.c : v instanceof Dbl ? v.d : v);
export function compare(a, b) { a = raw(a); b = raw(b); return a < b ? -1 : a > b ? 1 : 0; }
export function same(a, b) {         // Java's equals
  if (a instanceof Chr && b instanceof Chr) return a.c === b.c;
  if (a instanceof List && b instanceof List) return a.a.length === b.a.length && a.a.every((x, i) => same(x, b.a[i]));
  return keyOf(a) === keyOf(b);
}
export function str(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'string') return v;
  if (v instanceof Chr) return String.fromCharCode(v.c);
  if (v instanceof Dbl) return Number.isInteger(v.d) ? v.d.toFixed(1) : String(v.d);
  if (v instanceof SB) return v.s;
  if (v instanceof List || v instanceof PQ) return '[' + v.a.map(str).join(', ') + ']';
  if (v instanceof JMap) return '{' + v.entries().map((e) => (v.set ? str(e[0]) : str(e[0]) + '=' + str(e[1]))).join(', ') + '}';
  return String(v);
}

/* what a value looks like at one moment: numbers and text as they are, objects by id */
const flat = (v) => (v !== null && typeof v === 'object' && !(v instanceof Chr) && !(v instanceof Dbl) ? { ref: v.id } : v);
const SHOWN = 34;
function freeze(o) {
  if (o.snap && o.snapVer === o.ver) return o.snap;
  let s;
  if (o instanceof Arr) s = { k: 'arr', t: o.t, d: o.d, n: o.a.length, a: o.a.slice(0, SHOWN).map(flat) };
  else if (o instanceof List) s = { k: 'list', kind: o.kind, n: o.a.length, a: o.a.slice(0, SHOWN).map(flat) };
  else if (o instanceof PQ) s = { k: 'heap', n: o.a.length, a: o.a.slice(0, SHOWN).map(flat) };
  else if (o instanceof JMap) s = { k: o.set ? 'set' : 'map', kind: o.kind, n: o.size, a: (o.kind.startsWith('Tree') ? o.entries() : [...o.m.values()]).slice(0, SHOWN).map((e) => [flat(e[0]), flat(e[1]), keyOf(e[0])]) };
  else if (o instanceof SB) s = { k: 'sb', v: o.s };
  else if (o instanceof Inst) { s = { k: 'inst', cls: o.cls, f: {} }; for (const q in o.f) s.f[q] = flat(o.f[q]); }
  else s = { k: 'other' };
  s.id = o.id; o.snap = s; o.snapVer = o.ver; o.kids = null;
  return s;
}

/* ---------- running ---------- */
class Brk { } class Cont { } class Ret { constructor(v) { this.v = v; } }
const BRK = new Brk(), CONT = new Cont();
export class JavaError extends Error { }
const DEFAULT = { int: 0, short: 0, byte: 0, long: 0n, double: null, float: null, char: null, boolean: false };

function coerce(v, t) {
  if (!t || t.d) return v;
  switch (t.n) {
    case 'int': case 'short': case 'byte': if (typeof v === 'bigint') return Number(BigInt.asIntN(32, v)); if (v instanceof Chr) return v.c; if (v instanceof Dbl) return Math.trunc(v.d) | 0; return v;
    case 'long': if (typeof v === 'number') return BigInt(v); if (v instanceof Chr) return BigInt(v.c); if (v instanceof Dbl) return BigInt(Math.trunc(v.d)); return v;
    case 'double': case 'float': return v instanceof Dbl ? v : v === null ? v : new Dbl(Number(raw(v)));
    case 'char': return typeof v === 'number' ? chr(v & 65535) : v;
    default: return v;
  }
}
const zero = (n, d) => (d > 0 ? null : n === 'double' || n === 'float' ? new Dbl(0) : n === 'char' ? chr(0) : n in DEFAULT ? DEFAULT[n] : null);

function arith(op, a, b) {
  if (op === '+' && (typeof a === 'string' || typeof b === 'string')) return str(a) + str(b);
  if (op === '==' || op === '!=') {
    const x = raw(a), y = raw(b);
    const eq = (typeof x === 'bigint' || typeof y === 'bigint') && x !== null && y !== null ? x == y : x === y;   // eslint-disable-line eqeqeq
    return op === '==' ? eq : !eq;
  }
  if (typeof a === 'boolean') return op === '&' ? a && b : op === '|' ? a || b : a !== b;
  if (a === null || b === null) throw new JavaError('A value here is null');
  if (a instanceof Dbl || b instanceof Dbl) {
    const x = Number(raw(a)), y = Number(raw(b));
    switch (op) { case '+': return new Dbl(x + y); case '-': return new Dbl(x - y); case '*': return new Dbl(x * y); case '/': return new Dbl(x / y); case '%': return new Dbl(x % y); case '<': return x < y; case '>': return x > y; case '<=': return x <= y; case '>=': return x >= y; }
  }
  let x = raw(a), y = raw(b);
  switch (op) { case '<': return x < y; case '>': return x > y; case '<=': return x <= y; case '>=': return x >= y; }
  if (typeof x === 'bigint' || typeof y === 'bigint') {
    const shift = op === '<<' || op === '>>' || op === '>>>';
    if (shift && typeof x === 'number') return arith(op, x, Number(y));
    x = BigInt(x); y = BigInt(y);
    if ((op === '/' || op === '%') && y === 0n) throw new JavaError('Division by zero');
    const r = op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : op === '/' ? x / y : op === '%' ? x % y : op === '&' ? x & y : op === '|' ? x | y : op === '^' ? x ^ y : op === '<<' ? x << y : op === '>>' ? x >> y : BigInt.asUintN(64, x) >> y;
    return BigInt.asIntN(64, r);
  }
  switch (op) {
    case '+': return (x + y) | 0; case '-': return (x - y) | 0; case '*': return Math.imul(x, y);
    case '/': if (y === 0) throw new JavaError('Division by zero'); return (x / y) | 0;
    case '%': if (y === 0) throw new JavaError('Division by zero'); return (x % y) | 0;
    case '&': return x & y; case '|': return x | y; case '^': return x ^ y;
    case '<<': return x << y; case '>>': return x >> y; case '>>>': return (x >>> y) | 0;
  }
  throw new Error('Unknown operator ' + op);
}

export function run(prog, sig, args, { main = null, limit = 1600, work = 400000, quiet = null } = {}) {
  const steps = [], calls = [], classes = new Map();
  const frames = [];
  let ev = { r: [], w: [], v: new Map() };        // reads, writes and values of the statement being run
  let done = 0, skipped = 0;
  const top = () => frames[frames.length - 1];

  /* scopes */
  const scope = (up) => ({ m: new Map(), up });
  const find = (n) => { for (let s = top().s; s; s = s.up) { const v = s.m.get(n); if (v) return v; } return null; };
  const self = () => { for (let s = top().s; s; s = s.up) if (s.self) return s.self; return null; };
  const declare = (n, ty, v) => { top().s.m.set(n, { v: coerce(v, ty), ty }); };
  const inBlock = (f) => { const fr = top(); const old = fr.s; fr.s = scope(old); fr.own.push(fr.s); try { return f(); } finally { fr.s = old; fr.own.pop(); } };

  /* writing a step down */
  function picture() {
    const heap = new Map(), todo = [];
    const see = (v) => { if (v !== null && typeof v === 'object' && v.id && !heap.has(v.id)) { heap.set(v.id, freeze(v)); todo.push(v); } };
    const varsOf = (fr) => { const o = []; for (const s of fr.own) for (const [n, c] of s.m) if (!(c.v instanceof Fn)) { see(c.v); o.push([n, flat(c.v), c.ty]); } return o; };
    const fr = frames.map((f, i) => (i === 0 || i === frames.length - 1 || f.keep ? { fn: f.fn, call: f.call, vars: varsOf(f) } : { fn: f.fn, call: f.call }));
    while (todo.length) {
      const o = todo.pop();
      if (o instanceof Arr) { if (o.d > 1 || !(o.t in DEFAULT)) o.a.slice(0, SHOWN).forEach(see); }
      else if (o instanceof List || o instanceof PQ) o.a.slice(0, SHOWN).forEach(see);
      else if (o instanceof JMap) for (const [k, v] of o.m.values()) { see(k); see(v); }
      else if (o instanceof Inst) for (const q in o.f) see(o.f[q]);
    }
    return { frames: fr, heap };
  }
  function step(n, kind, extra = {}) {
    const e = ev; ev = { r: [], w: [], v: new Map() };
    if (kind !== 'end' && (steps.length >= limit || (quiet && quiet((x) => find(x)?.v)))) { skipped++; return; }
    steps.push({ at: n ? n.id : -1, node: n, kind, r: e.r, w: e.w, v: e.v, ...extra, ...picture() });
  }
  const tick = () => { if (++done > work) throw new JavaError('This input makes the code run too long'); };

  /* names, places */
  const nameOf = (o) => (o && o.k === 'name' ? o.n : null);
  const oob = (n, i, len) => new JavaError(`${src(n.o)}[${i}] does not exist: ${src(n.o)} has ${len} item${len === 1 ? '' : 's'}`);
  function readIdx(n) {
    const o = E(n.o), i = raw(E(n.i));
    if (o === null) throw new JavaError(`${src(n.o)} is null`);
    if (i < 0 || i >= o.a.length) throw oob(n, i, o.a.length);
    return [o, Number(i)];
  }
  function place(l) {                 // where a value will go: worked out before the value itself, as Java does
    if (l.k === 'paren') return place(l.a);
    if (l.k === 'name') {
      const c = find(l.n), me = c ? null : self();
      if (!c && !(me && l.n in me.f)) throw new JavaError(`${l.n} is not declared`);
      return (f) => {
        const old = c ? c.v : me.f[l.n]; const v = c ? coerce(f(old, c.ty), c.ty) : f(old);
        if (c) c.v = v; else { me.f[l.n] = v; me.touch(); }
        ev.w.push({ n: l.n, from: old, to: v }); return [old, v];
      };
    }
    if (l.k === 'idx') {
      const [o, i] = readIdx(l), t = o.d === 1 ? { n: o.t, d: 0 } : null;
      return (f) => { const old = o.a[i], v = coerce(f(old, t), t); o.a[i] = v; o.touch(); ev.w.push({ o: o.id, i, from: old, to: v }); return [old, v]; };
    }
    if (l.k === 'field') {
      const o = E(l.o); if (o === null) throw new JavaError(`${src(l.o)} is null, so it has no .${l.f}`);
      return (f) => { const old = o.f[l.f], v = f(old); o.f[l.f] = v; o.touch(); ev.w.push({ o: o.id, f: l.f, from: old, to: v }); return [old, v]; };
    }
    throw new Error('Cannot assign to ' + l.k);
  }
  const assign = (l, f) => place(l)(f);

  function invoke(fn, vals, me = null, closure = null) {
    if (frames.length > 400) throw new JavaError('Too many calls inside each other');
    const s = scope(closure || fn.env); if (me) { s.self = me; }
    const saved = ev; ev = { r: [], w: [], v: new Map() };
    const call = { id: calls.length, up: frames.length ? top().call : -1, fn: fn.n, from: steps.length, args: [] };
    calls.push(call);
    frames.push({ fn: fn.n === '<init>' ? fn.owner : fn.n, s, own: [s], call: call.id });
    try {
      fn.ps.forEach((q, i) => { declare(q.n, q.ty, vals[i]); call.args.push([q.n, freezeDeep(coerce(vals[i], q.ty))]); });
      if (fn.n !== '<init>') step(fn, 'call', { call: call.id });
      const r = S(fn.body);
      const v = r instanceof Ret ? coerce(r.v, fn.ty) : null;
      call.to = steps.length; call.ret = v === null && (!fn.ty || fn.ty.n === 'void') ? undefined : flat(v); call.retText = v === null || typeof v === 'object' && v.id ? null : str(v);
      return v;
    } finally { frames.pop(); ev = saved; if (call.to === undefined) call.to = steps.length; }
  }
  const freezeDeep = (v) => (v !== null && typeof v === 'object' && v.id ? (v instanceof SB ? v.s : v instanceof List ? v.a.map((x) => (x !== null && typeof x === 'object' && x.id ? '…' : str(x))) : { ref: v.id, val: v instanceof Inst ? v.f.val : undefined }) : v);

  function fnValue(n) {               // lambda or method reference -> JS function
    const f = E(n);
    if (f instanceof Fn) return f.f;
    throw new Error('Expected a function');
  }
  const cmpOf = (f) => (f ? (a, b) => Number(raw(f(a, b))) : compare);
  const iter = (o) => {
    if (o === null) throw new JavaError('Cannot loop over null');
    if (o instanceof JMap) return o.entries().map((e) => (o.set ? e[0] : new Entry(e)));
    return o.a.slice ? o.a : [...o.a];
  };

  function make(n) {
    const vals = n.args.map((a) => (a.k === 'lambda' || a.k === 'mref' ? fnValue(a) : E(a)));
    const src0 = vals[0], items = () => (src0 && typeof src0 === 'object' && (src0.a || src0.m) ? iter(src0).slice() : []);
    switch (n.n) {
      case 'ArrayList': case 'LinkedList': case 'ArrayDeque': case 'Stack': return new List(n.n, items());
      case 'HashMap': case 'LinkedHashMap': case 'TreeMap': { const m = new JMap(n.n); if (src0 instanceof JMap) for (const [k, v] of src0.entries()) m.put(k, v); return m; }
      case 'HashSet': case 'LinkedHashSet': case 'TreeSet': { const m = new JMap(n.n, true); items().forEach((k) => m.put(k, true)); return m; }
      case 'PriorityQueue': { const q = new PQ(cmpOf(typeof src0 === 'function' ? src0 : typeof vals[1] === 'function' ? vals[1] : null)); if (typeof src0 === 'object' && src0) iter(src0).forEach((x) => q.add(x)); return q; }
      case 'StringBuilder': return new SB(typeof src0 === 'string' ? src0 : src0 instanceof Chr ? str(src0) : '');
      case 'String': return src0 instanceof Arr ? src0.a.map(str).join('') : str(src0 ?? '');
      case 'Random': { let seed = 7; return new Cls('rand', seed = 7) && Object.assign(new Cls('rand'), { next: (k) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % k; } }); }
      case 'ListNode': return new Inst('ListNode', { val: vals[0] ?? 0, next: vals[1] ?? null });
      case 'TreeNode': return new Inst('TreeNode', { val: vals[0] ?? 0, left: vals[1] ?? null, right: vals[2] ?? null });
      case 'Node': return new Inst('Node', { val: vals[0] ?? 0, next: null, random: null, left: null, right: null, neighbors: new List('ArrayList') });
    }
    const c = classes.get(n.n); if (!c) throw new Error('Unknown class ' + n.n);
    const me = new Inst(n.n, {});
    const s = scope(c.env); s.self = me;
    for (const f of c.fields) for (const v of f.vars) { me.f[v.n] = zero(v.ty.n, v.ty.d); if (v.init) { const fr = top(), old = fr.s; fr.s = s; try { me.f[v.n] = coerce(init(v), v.ty); } finally { fr.s = old; } } }
    const k = c.methods.find((m) => m.n === '<init>'); if (k) invoke(k, vals, me, s);
    return me;
  }
  const init = (v) => (v.init.k === 'arrlit' ? arrLit(v.init, v.ty.n, v.ty.d) : E(v.init));
  const arrLit = (n, t, d) => new Arr(t, d, n.items.map((x) => (x.k === 'arrlit' ? arrLit(x, t, d - 1) : coerce(E(x), d === 1 ? { n: t, d: 0 } : null))));
  const fill = (t, d, dims) => new Arr(t, d, Array.from({ length: raw(dims[0]) }, () => (dims.length > 1 ? fill(t, d - 1, dims.slice(1)) : zero(t, d - 1))));

  function E(n) {
    const v = E0(n);
    if (n.k === 'name' || n.k === 'idx' || n.k === 'call' || n.k === 'field' || n.k === 'post' || n.k === 'pre') ev.v.set(n.id, v instanceof SB ? v.s : v); else if (n.k === 'bin') ev.v.set('b' + n.id, v);
    return v;
  }
  function E0(n) {
    tick();
    switch (n.k) {
      case 'lit': return n.v;
      case 'paren': return E(n.a);
      case 'name': {
        const c = find(n.n); if (c) { ev.r.push({ n: n.n }); return c.v; }
        const me = self(); if (n.n === 'this') return me; if (me && n.n in me.f) return me.f[n.n];
        if (/^[a-z]/.test(n.n)) throw new JavaError(`${n.n} is never declared`);
        return new Cls(n.n);
      }
      case 'idx': { const [o, i] = readIdx(n); ev.r.push({ o: o.id, i }); return o.a[i]; }
      case 'field': {
        const o = E(n.o);
        if (o === null) throw new JavaError(`${src(n.o)} is null, so it has no .${n.f}`);
        if (o instanceof Cls) { if (n.f === 'MAX_VALUE') return o.n === 'Long' ? MAXL : 2147483647; if (n.f === 'MIN_VALUE') return o.n === 'Long' ? MINL : -2147483648; return new Cls(o.n + '.' + n.f); }
        if (n.f === 'length' && o instanceof Arr) return o.a.length;
        ev.r.push({ o: o.id, f: n.f }); return o.f[n.f];
      }
      case 'cast': return coerce(E(n.a), n.ty);
      case 'un': { const a = E(n.a); if (n.op === '!') return !a; if (n.op === '~') return typeof a === 'bigint' ? ~a : ~raw(a); if (n.op === '+') return a; return a instanceof Dbl ? new Dbl(-a.d) : typeof a === 'bigint' ? -a : (-raw(a)) | 0; }
      case 'pre': case 'post': { const [o, v] = assign(n.a, (x) => (x instanceof Dbl ? new Dbl(x.d + (n.op === '++' ? 1 : -1)) : arith(n.op[0], x, 1))); return n.k === 'pre' ? v : o; }
      case 'bin': if (n.op === '&&') return E(n.l) && E(n.r); if (n.op === '||') return E(n.l) || E(n.r); { const a = E(n.l); return arith(n.op, a, E(n.r)); }
      case 'tern': return E(n.c) ? E(n.a) : E(n.b);
      case 'assign': { const to = place(n.l); if (n.op === '=') { const v = E(n.r); return to(() => v)[1]; } const r = E(n.r); return to((x) => arith(n.op.slice(0, -1), x, r))[1]; }
      case 'new': return make(n);
      case 'newarr': return n.lit ? arrLit(n.lit, n.n, n.d) : fill(n.n, n.d, n.dims.map(E));
      case 'arrlit': return arrLit(n, 'int', 1);
      case 'lambda': {
        const fr = top(), s = fr.s;
        return new Fn((...a) => { const f2 = top(), old = f2.s; f2.s = scope(s); n.ps.forEach((q, i) => f2.s.m.set(q, { v: a[i], ty: null })); const keep = ev; ev = { r: [], w: [], v: new Map() }; try { if (n.ex) return E(n.ex); const r = S(n.body); return r instanceof Ret ? r.v : null; } finally { f2.s = old; ev = keep; } }, 'lambda');
      }
      case 'mref': return new Fn(n.n === 'Integer' && n.m === 'sum' ? (a, b) => arith('+', a, b) : n.m === 'compare' ? compare : n.m === 'max' ? (a, b) => (compare(a, b) >= 0 ? a : b) : (a) => a, n.m);
      case 'call': return call(n);
    }
    throw new Error('Cannot run ' + n.k);
  }

  function call(n) {
    if (!n.o) {
      const c = find(n.m), me = self();
      if (c && c.v instanceof Fn) return c.v.f(...n.args.map(E));
      if (me) { const m = classes.get(me.cls)?.methods.find((x) => x.n === n.m); if (m) return invoke(m, n.args.map(E), me); }
      throw new JavaError(`${n.m}() is not written yet`);
    }
    const o = E(n.o), nm = nameOf(n.o);
    const A = () => n.args.map((a) => (a.k === 'lambda' || a.k === 'mref' ? fnValue(a) : E(a)));
    if (o === null) throw new JavaError(`${src(n.o)} is null, so .${n.m}() cannot run`);
    if (typeof o === 'string') return onString(o, n, nm, A());
    if (typeof o === 'number' || typeof o === 'bigint' || o instanceof Chr || o instanceof Dbl || typeof o === 'boolean') { const [b] = A(); if (n.m === 'equals') return same(o, b); if (n.m === 'compareTo') return compare(o, b); if (n.m.endsWith('Value')) return o; }
    if (o instanceof Cls) return onClass(o, n.m, A());
    if (o instanceof Entry) { if (n.m === 'getKey') return o.e[0]; if (n.m === 'getValue') return o.e[1]; }
    if (o instanceof Stream) return onStream(o, n.m, A());
    if (o instanceof SB) return onSB(o, n.m, A());
    if (o instanceof JMap) return onMap(o, n.m, A());
    if (o instanceof PQ) return onPQ(o, n.m, A());
    if (o instanceof List) return onList(o, n.m, A(), n.args);
    if (o instanceof Arr) { if (n.m === 'clone') return new Arr(o.t, o.d, o.a.slice()); }
    if (o instanceof Inst) { const m = classes.get(o.cls)?.methods.find((x) => x.n === n.m); if (m) return invoke(m, A(), o); }
    throw new Error(`Cannot call ${n.m} on ${o.constructor.name}`);
  }
  function onString(s, n, nm, a) {
    switch (n.m) {
      case 'length': return s.length;
      case 'charAt': { const i = a[0]; if (i < 0 || i >= s.length) throw new JavaError(`${src(n.o)} has no letter at ${i}: it is ${s.length} long`); if (nm) ev.r.push({ s: nm, i }); return chr(s.charCodeAt(i)); }
      case 'substring': { const [f, t = s.length] = a; if (f < 0 || t > s.length || f > t) throw new JavaError(`substring(${f}, ${t}) does not fit: the text is ${s.length} long`); if (nm) for (let i = f; i < t; i++) ev.r.push({ s: nm, i }); return s.slice(f, t); }
      case 'toCharArray': return new Arr('char', 1, [...s].map((c) => chr(c.charCodeAt(0))));
      case 'equals': return s === a[0];
      case 'isEmpty': return s.length === 0;
      case 'indexOf': return s.indexOf(str(a[0]), a[1] ?? 0);
      case 'contains': return s.includes(str(a[0]));
      case 'startsWith': return s.startsWith(a[0]);
      case 'endsWith': return s.endsWith(a[0]);
      case 'split': { const p2 = s.split(new RegExp(a[0])); while (p2.length > 1 && p2[p2.length - 1] === '') p2.pop(); return new Arr('String', 1, p2); }
      case 'toLowerCase': return s.toLowerCase();
      case 'trim': return s.trim();
      case 'compareTo': return s < a[0] ? -1 : s > a[0] ? 1 : 0;
      case 'hashCode': return hashOf(s);
      case 'toString': return s;
    }
    throw new Error('String.' + n.m);
  }
  function onSB(o, m, a) {
    const w = (s) => { o.s = s; o.touch(); ev.w.push({ o: o.id }); return o; };
    switch (m) {
      case 'append': return w(o.s + str(a[0]));
      case 'toString': return o.s;
      case 'length': return o.s.length;
      case 'charAt': return chr(o.s.charCodeAt(a[0]));
      case 'deleteCharAt': return w(o.s.slice(0, a[0]) + o.s.slice(a[0] + 1));
      case 'setLength': return w(o.s.slice(0, a[0]));
      case 'insert': return w(o.s.slice(0, a[0]) + str(a[1]) + o.s.slice(a[0]));
      case 'reverse': return w([...o.s].reverse().join(''));
    }
    throw new Error('StringBuilder.' + m);
  }
  function onMap(o, m, a) {
    const k = a[0], r = () => ev.r.push({ o: o.id, key: keyOf(k) }), w = () => ev.w.push({ o: o.id, key: keyOf(k) });
    const near = (f) => { const l = o.entries().filter((e) => f(compare(e[0], k))); return l; };
    switch (m) {
      case 'size': return o.size;
      case 'isEmpty': return o.size === 0;
      case 'containsKey': case 'contains': r(); return o.has(k);
      case 'get': r(); return o.get(k);
      case 'getOrDefault': r(); return o.has(k) ? o.get(k) : a[1];
      case 'put': { const old = o.get(k); o.put(k, a[1]); w(); return old; }
      case 'putIfAbsent': { const old = o.get(k); if (!o.has(k)) { o.put(k, a[1]); w(); } return old; }
      case 'add': { const was = o.has(k); if (!was) o.put(k, true); w(); return !was; }
      case 'addAll': iter(k).forEach((x) => { o.put(x, true); }); return true;
      case 'merge': { const v = o.has(k) ? a[2](o.get(k), a[1]) : a[1]; o.put(k, v); w(); return v; }
      case 'computeIfAbsent': { if (!o.has(k)) { o.put(k, a[1](k)); w(); } else r(); return o.get(k); }
      case 'remove': { const e = o.del(k); return o.set ? !!e : e ? e[1] : null; }
      case 'clear': o.m.clear(); o.touch(); return null;
      case 'keySet': { const s = new JMap('Linked', true); o.entries().forEach((e) => s.put(e[0], true)); return s; }
      case 'values': return new List('ArrayList', o.entries().map((e) => e[1]));
      case 'entrySet': return new List('ArrayList', o.entries().map((e) => new Entry(e)));
      case 'iterator': { const l = iter(o); let i = 0; return Object.assign(new Cls('iter'), { next: () => l[i++], hasNext: () => i < l.length }); }
      case 'firstKey': case 'first': return o.entries()[0]?.[0] ?? null;
      case 'lastKey': case 'last': return o.entries().at(-1)?.[0] ?? null;
      case 'firstEntry': { const e = o.entries()[0]; return e ? new Entry(e) : null; }
      case 'floorEntry': { const l = near((c) => c <= 0); return l.length ? new Entry(l.at(-1)) : null; }
      case 'floorKey': { const l = near((c) => c <= 0); return l.length ? l.at(-1)[0] : null; }
      case 'ceilingEntry': { const l = near((c) => c >= 0); return l.length ? new Entry(l[0]) : null; }
      case 'ceilingKey': { const l = near((c) => c >= 0); return l.length ? l[0][0] : null; }
    }
    throw new Error('Map.' + m);
  }
  function onPQ(o, m, a) {
    switch (m) {
      case 'add': case 'offer': o.add(a[0]); ev.w.push({ o: o.id, i: o.a.indexOf(a[0]) }); return true;
      case 'poll': case 'remove': ev.w.push({ o: o.id, out: 1 }); return o.poll();
      case 'peek': ev.r.push({ o: o.id, i: 0 }); return o.a[0] ?? null;
      case 'size': return o.a.length;
      case 'isEmpty': return !o.a.length;
      case 'toArray': return new Arr('int', 2, o.a.slice());
    }
    throw new Error('PriorityQueue.' + m);
  }
  function onList(o, m, a, args) {
    const L = o.a, w = (i, x) => { o.touch(); ev.w.push({ o: o.id, i, ...x }); };
    const stack = o.kind === 'Stack';           // Stack grows at the end, a Deque pushes at the front
    const need = () => { if (!L.length) throw new JavaError(`Nothing left to take: ${o.kind === 'ArrayDeque' ? 'the deque' : 'the list'} is empty`); };
    switch (m) {
      case 'size': return L.length;
      case 'isEmpty': return !L.length;
      case 'add': if (a.length === 2) { L.splice(a[0], 0, a[1]); w(a[0]); return null; } L.push(a[0]); w(L.length - 1); return true;
      case 'addLast': case 'offer': case 'offerLast': L.push(a[0]); w(L.length - 1); return true;
      case 'addFirst': case 'offerFirst': L.unshift(a[0]); w(0); return true;
      case 'push': if (stack) { L.push(a[0]); w(L.length - 1); } else { L.unshift(a[0]); w(0); } return a[0];
      case 'pop': need(); w(0, { out: 1 }); return stack ? L.pop() : L.shift();
      case 'poll': case 'pollFirst': case 'removeFirst': if (!L.length) return null; w(0, { out: 1 }); return L.shift();
      case 'pollLast': case 'removeLast': if (!L.length) return null; w(L.length - 1, { out: 1 }); return L.pop();
      case 'peek': case 'peekFirst': case 'getFirst': if (!L.length) return null; ev.r.push({ o: o.id, i: stack ? L.length - 1 : 0 }); return stack ? L.at(-1) : L[0];
      case 'peekLast': case 'getLast': if (!L.length) return null; ev.r.push({ o: o.id, i: L.length - 1 }); return L.at(-1);
      case 'get': if (a[0] < 0 || a[0] >= L.length) throw new JavaError(`The list has no item ${a[0]}: it has ${L.length}`); ev.r.push({ o: o.id, i: a[0] }); return L[a[0]];
      case 'set': { const old = L[a[0]]; L[a[0]] = a[1]; w(a[0]); return old; }
      case 'remove': {
        if (!a.length) { need(); w(0, { out: 1 }); return L.shift(); }
        if (typeof a[0] === 'number' && o.kind !== 'ArrayDeque') { const i = a[0]; if (i < 0 || i >= L.length) throw new JavaError(`The list has no item ${i}`); w(i, { out: 1 }); return L.splice(i, 1)[0]; }
        const i = L.findIndex((x) => same(x, a[0])); if (i >= 0) { L.splice(i, 1); w(i, { out: 1 }); } return i >= 0;
      }
      case 'contains': return L.some((x) => same(x, a[0]));
      case 'indexOf': return L.findIndex((x) => same(x, a[0]));
      case 'addAll': iter(a[0]).forEach((x) => L.push(x)); w(L.length - 1); return true;
      case 'clear': L.length = 0; w(0); return null;
      case 'stream': return new Stream(L.slice());
      case 'toArray': return a[0] instanceof Arr ? new Arr(a[0].t, a[0].d, L.slice()) : new Arr('Object', 1, L.slice());
      case 'iterator': { let i = 0; return Object.assign(new Cls('iter'), { next: () => L[i++], hasNext: () => i < L.length }); }
      case 'equals': return same(o, a[0]);
    }
    throw new Error(o.kind + '.' + m + args.length);
  }
  function onStream(o, m, a) {
    switch (m) {
      case 'max': return new Stream([o.a.reduce((x, y) => (compare(x, y) >= 0 ? x : y))]);
      case 'min': return new Stream([o.a.reduce((x, y) => (compare(x, y) <= 0 ? x : y))]);
      case 'getAsInt': case 'get': return o.a[0];
      case 'sum': return o.a.reduce((x, y) => arith('+', x, y), 0);
      case 'boxed': case 'mapToInt': return o;
      case 'map': return new Stream(o.a.map((x) => a[0](x)));
      case 'toArray': return new Arr('int', 1, o.a.slice());
      case 'toList': return new List('ArrayList', o.a.slice());
    }
    throw new Error('Stream.' + m);
  }
  function onClass(o, m, a) {
    switch (o.n + '.' + m) {
      case 'Math.max': case 'Math.min': { let [x, y] = a; if (x instanceof Dbl || y instanceof Dbl) { x = coerce(x, { n: 'double' }); y = coerce(y, { n: 'double' }); } else if (typeof x === 'bigint' || typeof y === 'bigint') { x = BigInt(raw(x)); y = BigInt(raw(y)); } else { x = raw(x); y = raw(y); } return (m === 'max') === (compare(x, y) >= 0) ? x : y; }
      case 'Math.abs': { const x = a[0]; return typeof x === 'bigint' ? (x < 0n ? -x : x) : x instanceof Dbl ? new Dbl(Math.abs(x.d)) : Math.abs(x) | 0; }
      case 'Math.pow': return new Dbl(Math.pow(Number(raw(a[0])), Number(raw(a[1]))));
      case 'Math.sqrt': return new Dbl(Math.sqrt(Number(raw(a[0]))));
      case 'Integer.parseInt': case 'Integer.valueOf': { const v = Number(a[0]); if (!/^[-+]?\d+$/.test(a[0])) throw new JavaError(`"${a[0]}" is not a number`); return v; }
      case 'Long.parseLong': return BigInt(a[0]);
      case 'Integer.compare': case 'Long.compare': case 'Character.compare': return compare(a[0], a[1]);
      case 'Integer.bitCount': { let x = a[0] >>> 0, c = 0; while (x) { c += x & 1; x >>>= 1; } return c; }
      case 'Integer.sum': return arith('+', a[0], a[1]);
      case 'String.valueOf': case 'Integer.toString': return a[0] instanceof Arr ? a[0].a.map(str).join('') : str(a[0]);
      case 'Character.isDigit': return a[0].c >= 48 && a[0].c <= 57;
      case 'Character.isLetter': return /[a-z]/i.test(str(a[0]));
      case 'Character.isLetterOrDigit': return /[a-z0-9]/i.test(str(a[0]));
      case 'Character.toLowerCase': return chr(str(a[0]).toLowerCase().charCodeAt(0));
      case 'Character.getNumericValue': return a[0].c - 48;
      case 'Arrays.fill': { const [x, v] = a; x.a.fill(coerce(v, x.d === 1 ? { n: x.t, d: 0 } : null)); x.touch(); x.a.forEach((_, i) => ev.w.push({ o: x.id, i })); return null; }
      case 'Arrays.sort': { const x = a[0], f = typeof a[1] === 'function' ? cmpOf(a[1]) : compare; x.a = x.a.map((v, i) => [v, i]).sort((p, q) => f(p[0], q[0]) || p[1] - q[1]).map((v) => v[0]); x.touch(); x.a.forEach((_, i) => ev.w.push({ o: x.id, i })); return null; }
      case 'Arrays.equals': return a[0].a.length === a[1].a.length && a[0].a.every((x, i) => same(x, a[1].a[i]));
      case 'Arrays.copyOfRange': return new Arr(a[0].t, a[0].d, a[0].a.slice(a[1], a[2]));
      case 'Arrays.copyOf': return new Arr(a[0].t, a[0].d, Array.from({ length: a[1] }, (_, i) => a[0].a[i] ?? zero(a[0].t, a[0].d - 1)));
      case 'Arrays.stream': return new Stream(a[0].a.slice());
      case 'Arrays.asList': case 'List.of': return new List('ArrayList', a.length === 1 && a[0] instanceof Arr ? a[0].a.slice() : a);
      case 'Arrays.toString': return '[' + a[0].a.map(str).join(', ') + ']';
      case 'Map.of': { const x = new JMap('HashMap'); for (let i = 0; i < a.length; i += 2) x.put(a[i], a[i + 1]); return x; }
      case 'Set.of': { const x = new JMap('HashSet', true); a.forEach((k) => x.put(k, true)); return x; }
      case 'Collections.reverse': a[0].a.reverse(); a[0].touch(); a[0].a.forEach((_, i) => ev.w.push({ o: a[0].id, i })); return null;
      case 'Collections.sort': a[0].a.sort(a[1] ? cmpOf(a[1]) : compare); a[0].touch(); return null;
      case 'Collections.reverseOrder': return new Fn((x, y) => compare(y, x), 'reverse').f;
      case 'Collections.emptyList': return new List('ArrayList');
      case 'IntStream.range': return new Stream(Array.from({ length: a[1] - a[0] }, (_, i) => a[0] + i));
      case 'rand.nextInt': return o.next(a[0]);
      case 'iter.next': return o.next();
      case 'iter.hasNext': return o.hasNext();
    }
    throw new Error('Unknown ' + o.n + '.' + m);
  }

  const cond = (n, c, extra) => { const v = E(c); step(n, 'cond', { yes: v, c, ...extra }); return v; };
  function S(n) {
    tick();
    switch (n.k) {
      case 'empty': case 'fn': case 'class': return null;
      case 'block': return inBlock(() => { hoist(n.body); for (const x of n.body) { const r = S(x); if (r) return r; } return null; });
      case 'decl': for (const v of n.vars) { if (v.init) { const x = init(v); declare(v.n, v.ty.n === 'var' ? null : v.ty, x); } else declare(v.n, v.ty, zero(v.ty.n, v.ty.d)); ev.w.push({ n: v.n, to: find(v.n).v, fresh: 1 }); } step(n, 'decl'); return null;
      case 'expr': n.list.forEach(E); step(n, 'expr'); return null;
      case 'if': return cond(n.c, n.c) ? S(n.a) : n.b ? S(n.b) : null;
      case 'while': while (cond(n.c, n.c, { loop: 1 })) { const r = S(n.a); if (r === BRK) break; if (r instanceof Ret) return r; } return null;
      case 'dowhile': do { const r = S(n.a); if (r === BRK) break; if (r instanceof Ret) return r; } while (cond(n.c, n.c, { loop: 1 })); return null;
      case 'for': return inBlock(() => {
        if (n.init) { if (n.init.k === 'decl') for (const v of n.init.vars) { declare(v.n, v.ty, v.init ? init(v) : 0); ev.w.push({ n: v.n, to: find(v.n).v, fresh: 1 }); } else n.init.list.forEach(E); }
        for (let go = 0; ; go++) {
          if (n.c) { const v = E(n.c); step(n, 'cond', { yes: v, c: n.c, loop: 1, u: go ? n.u : n.init, first: !go }); if (!v) return null; }
          const r = S(n.a); if (r === BRK) return null; if (r instanceof Ret) return r;
          if (n.u) n.u.list.forEach(E);
        }
      });
      case 'foreach': { const o = E(n.o); const list = iter(o); let i = 0; for (; i < list.length; i++) { const at = i; const r = inBlock(() => { declare(n.n, n.ty.n === 'var' ? null : n.ty, list[at]); declare('#' + n.n, null, at); const text = n.o.k === 'call' && n.o.m === 'toCharArray' ? nameOf(n.o.o) : null; if (text) ev.r.push({ s: text, i: at, each: 1 }); else if (o.id && !(o instanceof JMap)) ev.r.push({ o: o.id, i: at, each: 1 }); step(n, 'each', { i: at, of: list.length, item: list[at] instanceof Entry ? null : list[at] }); return S(n.a); }); if (r === BRK) break; if (r instanceof Ret) return r; } return null; }
      case 'return': { const v = n.a ? E(n.a) : null; step(n, 'return', { ret: flat(v), has: !!n.a, deep: frames.length - 1 }); return new Ret(v); }
      case 'break': step(n, 'jump'); return BRK;
      case 'continue': step(n, 'jump'); return CONT;
    }
    throw new Error('Cannot run ' + n.k);
  }
  function hoist(list) {
    for (const x of list) {
      if (x.k === 'fn') { const s = top().s; x.env = s; s.m.set(x.n, { v: new Fn((...a) => invoke(x, a, null, s), x.n), ty: null }); }
      if (x.k === 'class') { x.methods.forEach((m) => { m.env = top().s; }); classes.set(x.n, { ...x, env: top().s }); }
    }
  }

  let result = null, error = null;
  const outer = scope(null), root = scope(outer);
  frames.push({ fn: sig ? sig.n : 'main', s: root, own: [root], call: -1 });
  if (sig) {
    sig.ps.forEach((q, i) => declare(q.n, q.ty, args[i]));
    const me = { ...sig, k: 'fn', id: -2, body: { k: 'block', body: prog.body } };
    // the snippet is the method's body, so calling its own name starts it again
    if (JSON.stringify(prog.body.map((b) => strip(b))).includes('"m":"' + sig.n + '"') && !prog.body.some((b) => b.k === 'fn' && b.n === sig.n)) outer.m.set(sig.n, { v: new Fn((...a) => invoke(me, a, null, outer), sig.n), ty: null });
  }
  try {
    step(null, 'start');
    hoist(prog.body); if (main) hoist(main.body);
    let r = null;
    for (const x of prog.body) { r = S(x); if (r) break; }
    if (main && !(r instanceof Ret)) for (const x of main.body) { r = S(x); if (r) break; }
    result = r instanceof Ret ? r.v : null;
    step(steps.at(-1)?.node ?? null, 'end', { ret: flat(result), has: r instanceof Ret && r.v !== null });
  } catch (e) {
    if (!(e instanceof JavaError)) throw e;
    error = e.message;
    step(steps.at(-1)?.node ?? null, 'end', { error });
  }
  const finals = sig ? sig.ps.map((q) => root.m.get(q.n).v) : [];
  return { steps, calls, result, error, finals, skipped };
}
const strip = (n) => { if (Array.isArray(n)) return n.map(strip); if (n && typeof n === 'object') { if (n instanceof Dbl || n instanceof Chr) return 0; const o = {}; for (const k in n) if (k !== 's' && k !== 'env') o[k] = strip(n[k]); return o; } return typeof n === 'bigint' ? 0 : n; };

/* ---------- inputs ---------- */
export function signature(text) {
  const f = parse(text + ' {}').body[0];
  return { n: f.n, ty: f.ty, ps: f.ps, text };
}
export function toJava(v, ty, seen = {}) {
  if (v === null || v === undefined) return null;
  if (ty.n === 'ListNode' && ty.d === 0) {
    const vals = v.list || v, ns = vals.map((x) => new Inst('ListNode', { val: x, next: null })); ns.forEach((x, i) => { x.f.next = ns[i + 1] ?? null; });
    if (v.cycle >= 0) ns.at(-1).f.next = ns[v.cycle]; return ns[0] ?? null;
  }
  if (ty.n === 'TreeNode' || (ty.n === 'Node' && v.tree)) {
    if (!Array.isArray(v) && v.find !== undefined) { const q = [seen.root]; while (q.length) { const n = q.shift(); if (!n) continue; if (n.f.val === v.find) return n; q.push(n.f.left, n.f.right); } return null; }
    const a = v.tree || v; if (!a.length || a[0] === null) return null;
    const mk = (x) => new Inst(ty.n, ty.n === 'Node' ? { val: x, left: null, right: null, next: null } : { val: x, left: null, right: null });
    const root = mk(a[0]), q = [root]; let i = 1;
    while (q.length && i < a.length) { const n = q.shift(); if (i < a.length && a[i] !== null) { n.f.left = mk(a[i]); q.push(n.f.left); } i++; if (i < a.length && a[i] !== null) { n.f.right = mk(a[i]); q.push(n.f.right); } i++; }
    seen.root = root; return root;
  }
  if (ty.n === 'Node' && v.graph) { const ns = v.graph.map((_, i) => new Inst('Node', { val: i + 1, neighbors: new List('ArrayList') })); v.graph.forEach((l, i) => { ns[i].f.neighbors.a = l.map((x) => ns[x - 1]); }); return ns[0] ?? null; }
  if (ty.n === 'Node' && v.random) { const ns = v.list.map((x) => new Inst('Node', { val: x, next: null, random: null })); ns.forEach((x, i) => { x.f.next = ns[i + 1] ?? null; x.f.random = v.random[i] === null ? null : ns[v.random[i]]; }); return ns[0] ?? null; }
  if (ty.d > 0) return new Arr(ty.n, ty.d, [...v].map((x) => toJava(x, { ...ty, d: ty.d - 1 }, seen)));
  if (/^(List|ArrayList)$/.test(ty.n)) return new List('ArrayList', v.map((x) => toJava(x, ty.g?.[0] ?? { n: 'Object', d: 0 }, seen)));
  if (ty.n === 'char' || ty.n === 'Character') return chr(String(v).charCodeAt(0));
  if (ty.n === 'long') return BigInt(v);
  if (ty.n === 'double') return new Dbl(v);
  return v;
}
export function toPlain(v, depth = 0) {     // back to JSON, for showing and for the checks
  if (v === null || v === undefined || depth > 40) return null;
  if (typeof v === 'bigint') return Number(v);
  if (v instanceof Chr) return String.fromCharCode(v.c);
  if (v instanceof Dbl) return v.d;
  if (v instanceof SB) return v.s;
  if (v instanceof Arr || v instanceof List || v instanceof PQ) return v.a.map((x) => toPlain(x, depth + 1));
  if (v instanceof JMap) return v.set ? v.entries().map((e) => toPlain(e[0])) : Object.fromEntries(v.entries().map((e) => [str(e[0]), toPlain(e[1], depth + 1)]));
  if (v instanceof Inst && v.cls === 'ListNode') { const o = [], seen = new Set(); for (let n = v; n && !seen.has(n); n = n.f.next) { seen.add(n); o.push(toPlain(n.f.val)); } return o; }
  if (v instanceof Inst && 'left' in v.f) { const o = [], q = [v]; while (q.length) { const n = q.shift(); if (!n) { o.push(null); continue; } o.push(toPlain(n.f.val)); q.push(n.f.left, n.f.right); } while (o.at(-1) === null) o.pop(); return o; }
  if (v instanceof Inst) return toPlain(v.f.val);
  return v;
}
export { show };
