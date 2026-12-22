// Runs every solution on the DSA page and compares it with the known answer.
//   node tools/dsa_check.mjs [id ...]
import fs from 'node:fs';
import { CASES } from '../dsa-assets/run/cases.js';
import { parse, format, run, signature, toJava, toPlain } from '../dsa-assets/run/java.js';

globalThis.window = {};
const dir = new URL('../dsa-assets/data/', import.meta.url);
for (const f of fs.readdirSync(dir)) (0, eval)(fs.readFileSync(new URL(f, dir), 'utf8'));
const want = process.argv.slice(2).map(Number);
const list = window.PROBLEMS.filter((p) => !want.length || want.includes(p.id));
// Problem 116: the values alone say nothing, the answer is in the next links
const linked = (root) => { const out = []; for (let first = root; first; first = first.f.left) { const row = []; for (let n = first; n; n = n.f.next) row.push(toPlain(n.f.val)); out.push(row); } return out; };
const norm = (v, any) => (any && Array.isArray(v) ? v.map((x) => JSON.stringify(Array.isArray(x) && any === 1 ? [...x].sort() : x)).sort().join() : JSON.stringify(v));
let good = 0; const long = [];
for (const p of list) {
  const c = CASES[p.id], say = (t) => console.log(`#${p.id} ${p.name}: ${t}`);
  if (!c) { say('no example'); continue; }
  try {
    const sig = signature(c.sig), prog = parse(p.code), seen = {}, args = c.a.map((v, i) => toJava(v, sig.ps[i].ty, seen));
    const quiet = c.quiet && ((get) => get(c.quiet[0]) > c.quiet[1]);
    const r = run(prog, sig, args, { main: c.main && parse(c.main), quiet });
    format(prog, c.sig);
    const got = toPlain(c.out ? r.finals[sig.ps.findIndex((q) => q.n === c.out)] : r.result);
    if (r.error) say('stops: ' + r.error);
    else if (norm(got, c.any) !== norm(c.x, c.any)) say(`gives ${JSON.stringify(got)}, the right answer is ${JSON.stringify(c.x)}`);
    else if (c.levels && JSON.stringify(linked(r.result)) !== JSON.stringify(c.levels)) say(`links ${JSON.stringify(linked(r.result))}, should be ${JSON.stringify(c.levels)}`);
    else { good++; long.push([r.steps.length, p.id]); }
  } catch (e) { say('ENGINE ' + e.message + (want.length ? '\n' + e.stack : '')); }
}
console.log(`${good} of ${list.length} give the right answer`);
long.sort((a, b) => b[0] - a[0]);
console.log('steps: ' + long.slice(0, 24).map(([n, id]) => `#${id} ${n}`).join(', ') + `; middle ${long[long.length >> 1]?.[0]}`);
process.exit(good === list.length ? 0 : 1);
