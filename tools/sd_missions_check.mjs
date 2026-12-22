// Checks the missions of the system designs and shows what solves them.
//   node tools/sd_missions_check.mjs [slug ...]      node tools/sd_missions_check.mjs --try slug [off-box]   prints the fewest copies at every traffic level
import fs from 'node:fs'; import { solve } from '../system-design/src/live/mission.js';
const D = new URL('../system-design/src/live/', import.meta.url), read = (f) => JSON.parse(fs.readFileSync(new URL(f, D), 'utf8')), a = process.argv.slice(2);
if (a[0] === '--try') { const d = read(`designs/${a[1]}.json`); for (const off of a[2] ? [a[2]] : [undefined, ...Object.keys(d.nodes).filter((id) => d.flows.some((f) => f.steps.some((s) => s[1] === id && s[3] && s[3].stop)))]) for (const t of off ? [1, 2, 3] : [2, 3, 4, 5, 6, 8, 10, 12, 15, 20]) { const r = solve(d, { traffic: t, off, goal: 99 }); console.log(`${off ? off + ' off, ' : ''}traffic ${t}: answers ${Math.round(r.before * 100)} of 100 at first, fewest copies ${r.par}`, r.need ? JSON.stringify(r.need) : '', 'over the limit:', r.full.join(' ')); } process.exit(); }
const LONG = { name: [6, 34], story: [50, 170], lesson: [60, 200] }, BAD = /[—–→←↗·•…*`]|\bjust\b|\bsimply\b/i, all = fs.readdirSync(new URL('designs/', D)).map((f) => f.slice(0, -5)), list = a.length ? a : all; let good = 0;
for (const slug of list) {
  const bad = [], see = []; let d, l; try { d = read(`designs/${slug}.json`); l = read(`missions/${slug}.json`); } catch (e) { console.log(`${slug}: ${e.code === 'ENOENT' ? 'not made yet' : e.message}`); continue; }
  if (!Array.isArray(l) || l.length !== 2) bad.push('there must be two missions'); else for (const m of l) {
    const at = `"${m.name}"`; for (const [k, [lo, hi]] of Object.entries(LONG)) { const t = m[k]; if (typeof t !== 'string') bad.push(`${at}: ${k} is missing`); else { if (t.length < lo || t.length > hi) bad.push(`${at}: ${k} has ${t.length} characters, wanted ${lo} to ${hi}`); const b = BAD.exec(t); if (b) bad.push(`${at}: ${k} has "${b[0]}"`); } }
    if (!(m.traffic >= 1 && m.traffic <= 20)) bad.push(`${at}: traffic must be 1 to 20`); if (![95, 99].includes(m.goal)) bad.push(`${at}: goal must be 95 or 99`); if (m.off && !d.nodes[m.off]) bad.push(`${at}: no box ${m.off}`); if (Object.keys(m).some((k) => !['name', 'story', 'traffic', 'off', 'goal', 'lesson'].includes(k))) bad.push(`${at}: unknown field`);
    if (bad.length) continue; const r = solve(d, m); if (r.par === null) bad.push(`${at}: cannot be solved with copies`); else { if (r.par < 2 || r.par > 7) bad.push(`${at}: needs ${r.par} copies, wanted 2 to 7`); if (r.before * 100 > m.goal - 10) bad.push(`${at}: already answers ${Math.round(r.before * 100)} of 100, not a problem yet`); console.log(`  ${slug} ${at}: ${Math.round(r.before * 100)} of 100 at first, fewest copies ${r.par} ${JSON.stringify(r.need)}, over the limit at first: ${r.full.join(' ')}`); }
  }
  if (bad.length) console.log(`${slug}:\n   ${bad.join('\n   ')}`); else good++; if (see.length) console.log(`   look at: ${see.join('; ')}`);
}
console.log(`${good} of ${list.length} fine`); process.exit(good === list.length ? 0 : 1);
