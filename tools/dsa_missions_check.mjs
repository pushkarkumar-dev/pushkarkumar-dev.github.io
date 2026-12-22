// Checks the "break the shortcut" missions of the DSA page.
//   node tools/dsa_missions_check.mjs [id ...]
import fs from 'node:fs';
import { CASES } from '../dsa-assets/run/cases.js';
import { attempt, answerOf, shortcut } from '../dsa-assets/run/mission.js';
import { parse } from '../dsa-assets/run/java.js';

globalThis.window = {}; const dir = new URL('../dsa-assets/data/', import.meta.url), here = new URL('../dsa-assets/run/missions/', import.meta.url);
for (const f of fs.readdirSync(dir)) (0, eval)(fs.readFileSync(new URL(f, dir), 'utf8'));
const want = process.argv.slice(2).map(Number), list = window.PROBLEMS.filter((p) => !want.length || want.includes(p.id));
const LONG = { tempt: [40, 130], hint: [15, 90], why: [30, 170] }, BAD = /[—–→←↗·•…*`]|\bjust\b|\bsimply\b|\bobviously\b/i;
let seed = 7; const rnd = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >>> 8) % n; };
const flat = (v, o = []) => (Array.isArray(v) ? v.forEach((x) => flat(x, o)) : o.push(v), o);
function shake(v, pool) {
  if (typeof v === 'number') return rnd(3) ? v + rnd(5) - 2 : pool[rnd(pool.length)] ?? v; if (typeof v === 'boolean') return !v;
  const cut = (l) => { l = [...l]; const i = rnd(l.length || 1); switch (rnd(5)) { case 0: l.splice(i, 1); break; case 1: if (l.length < 9) l.splice(i, 0, l[rnd(l.length || 1)]); break; case 2: { const j = rnd(l.length || 1); [l[i], l[j]] = [l[j], l[i]]; break; } default: if (l.length) l[i] = typeof l[i] === 'string' && l[i].length === 1 ? 'ab01('[rnd(5)] : shake(l[i], pool); } return l.filter((x) => x !== undefined); };
  if (typeof v === 'string') return rnd(2) ? cut([...v]).join('') : (([...v]).map((x) => (rnd(3) ? x : v[rnd(v.length)])).join('')); if (Array.isArray(v)) return cut(v); return v;
}
let good = 0;
for (const p of list) {
  const c = CASES[p.id], bad = [], see = []; let m;
  try { m = (await import(new URL(p.id + '.js', here))).default; } catch (e) { console.log(`#${p.id} ${p.name}: ${e.code === 'ERR_MODULE_NOT_FOUND' ? 'not made yet' : 'cannot be read: ' + e.message}`); continue; }
  for (const [k, [lo, hi]] of Object.entries(LONG)) { const t = m[k]; if (typeof t !== 'string') bad.push(`${k} is missing`); else { if (t.length < lo || t.length > hi) bad.push(`${k} has ${t.length} characters, wanted ${lo} to ${hi}`); const b = BAD.exec(t); if (b) bad.push(`${k} has "${b[0]}"`); if (!/[.?!]$/.test(t)) bad.push(`${k} needs a full stop`); } }
  if (!Array.isArray(m.swap) || !m.swap.length) bad.push('swap is missing'); if (!Array.isArray(m.breaks) || !m.breaks.length) bad.push('breaks is missing'); if (!c.main && typeof m.legal !== 'function') bad.push('legal is missing');
  if (!bad.length) try {
    const code = shortcut(p.code, m.swap); parse(code); const first = c.main ? c.main : c.a, a = attempt(p, c, m, first);
    if (a.ok === 'illegal' || a.ok === 'cannot') bad.push('the example itself: ' + a.why); else if (a.ok === 'broken') bad.push(`already wrong on the example: says ${JSON.stringify(a.wrong.value ?? a.wrong.error)}, right is ${JSON.stringify(a.right.value)}`);
    for (const b of m.breaks) { const r = attempt(p, c, m, b); if (r.ok !== 'broken') bad.push(`breaks ${JSON.stringify(b)}: ${r.ok} ${r.why || JSON.stringify(r.right.value)}`); else { if (r.wrong.error) see.push(`on ${JSON.stringify(b)} the shortcut stops with "${r.wrong.error}"`); console.log(`  #${p.id} ${JSON.stringify(b)}: shortcut ${JSON.stringify(r.wrong.value ?? r.wrong.error)}, right ${JSON.stringify(r.right.value)}`); if (JSON.stringify(b).length > 90) see.push('a shorter breaking input would be easier to read'); } }
    if (!c.main && c.a.length) { let n = 0, f = 0, left = 0; const pool = flat(c.a).filter((x) => typeof x === 'number'); for (let i = 0; i < 1500 && n < 250; i++) { let x = structuredClone(c.a); for (let j = 0; j <= rnd(4); j++) { const k = rnd(x.length); x[k] = shake(x[k], pool); } const r = attempt(p, c, m, x); if (r.ok === 'illegal') { left++; continue; } if (r.ok === 'cannot') { bad.push(`legal() lets in ${JSON.stringify(x)}, but the right solution stops there: ${r.why}`); break; } n++; if (r.ok === 'broken') f++; } console.log(`  #${p.id} random legal inputs: ${n}, the shortcut fails on ${Math.round(f / Math.max(1, n) * 100)}%`); if (f / n > .85) see.push('almost any input breaks it: a bit too easy'); }
  } catch (e) { bad.push(e.message); }
  if (bad.length) console.log(`#${p.id} ${p.name}:\n   ${bad.join('\n   ')}`); else good++; if (see.length) console.log(`   look at #${p.id}: ${see.join('; ')}`);
}
console.log(`${good} of ${list.length} fine`); process.exit(good === list.length ? 0 : 1);
