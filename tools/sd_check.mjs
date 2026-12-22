/* Checks the running system designs: node tools/sd_check.mjs [slugs]
   Shape, layout (cables that run through a box), paths, numbers that are not in the article, and the simulation. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { curve, at } from '../system-design/src/live/geom.js';
import { createSim, KINDS } from '../system-design/src/live/sim.js';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '../system-design/src/'), A = R + 'content/system-design/', D = R + 'live/designs/';
const all = fs.readdirSync(A).filter((f) => f.endsWith('.mdx')).map((f) => f.slice(0, -4)), pick = process.argv.slice(2), slugs = pick.length ? pick : all;
const plain = (s) => s.toLowerCase().replace(/[,\\{}$*`]/g, '').replace(/[×✕]/g, 'x').replace(/[–—−]/g, '-').replace(/~|≈/g, '').replace(/\s+/g, ' ');
let bad = 0, missing = [];
for (const slug of slugs) {
  const e = [], w = [], f = D + slug + '.json';
  if (!all.includes(slug)) { console.log(`${slug}: there is no such article`); bad++; continue; }
  if (!fs.existsSync(f)) { missing.push(slug); continue; }
  let d; try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (x) { console.log(`${slug}: ${x.message}`); bad++; continue; }
  const art = plain(fs.readFileSync(A + slug + '.mdx', 'utf8')), tight = art.replace(/ /g, '');
  const known = (t) => art.includes(plain(t)) || tight.includes(plain(t).replace(/ /g, ''));
  const words = (where, s, max) => {
    if (typeof s !== 'string' || !s) return e.push(`${where}: text is missing`);
    if (s.length > max) e.push(`${where}: ${s.length} characters, at most ${max}: "${s}"`);
    if (/[—·→↗;]|\*\*|`/.test(s)) e.push(`${where}: no dashes, middle dots, arrows, semicolons or markdown: "${s}"`);
    for (const m of s.matchAll(/\d[\d,.]*\d|\d/g)) { const n = m[0].replace(/,/g, ''); if (+n > 3 && !new RegExp(`(^|[^\\d.])${n.replace('.', '\\.')}([^\\d]|$)`).test(art)) e.push(`${where}: ${m[0]} is not in the article: "${s}"`); }
  };
  try {
    words('one', d.one, 135); if (!(d.load?.n > 0)) e.push('load.n must be a number'); words('load.unit', d.load?.unit, 34);
    if (!(d.numbers?.length >= 3 && d.numbers.length <= 4)) e.push('numbers: give 3 or 4');
    for (const [v, t] of d.numbers || []) { if (!known(v)) e.push(`numbers: "${v}" is not in the article`); if (v.length > 13) e.push(`numbers: "${v}" is too long`); words('numbers', t, 44); }
    const ids = Object.keys(d.nodes), seen = new Map(); if (ids.length < 5 || ids.length > 12) e.push(`${ids.length} boxes, use 5 to 12`);
    for (const id of ids) { const n = d.nodes[id]; if (!KINDS[n.k]) e.push(`${id}: kind "${n.k}" does not exist`); words(id + '.t', n.t, 18); words(id + '.sub', n.sub, 26); words(id + '.what', n.what, 130); if (n.spare) words(id + '.spare', n.spare, 130); const p = n.at + ''; if (seen.has(p)) e.push(`${id} and ${seen.get(p)} stand on the same place`); seen.set(p, id); if (!(n.at?.[0] >= 0 && n.at[0] <= 6 && n.at[1] >= 0 && n.at[1] <= 3)) e.push(`${id}: at must be within [0..6, 0..3]`); }
    if (!ids.some((i) => d.nodes[i].at[0] === 0) || !ids.some((i) => d.nodes[i].at[1] === 0)) e.push('start the grid at column 0 and row 0');
    const linked = new Set(), used = new Set(), segs = [];
    for (const [a, b, o] of d.links) { if (!d.nodes[a] || !d.nodes[b]) { e.push(`link ${a} > ${b}: no such box`); continue; } linked.add(a + '>' + b); const c = curve(d.nodes[a].at, d.nodes[b].at, o?.bend); for (const id of ids) { if (id === a || id === b) continue; const [x, y] = d.nodes[id].at; for (let t = .04; t < .97; t += .02) { const p = at(c, t); if (Math.abs(p[0] - x) < .3 && p[1] > y - .3 && p[1] < y + .42) { e.push(`cable ${a} > ${b} runs through ${id}: move a box or add {"bend": 0.5} (or negative)`); break; } } } segs.push([a, b, Array.from({ length: 25 }, (_, i) => at(c, i / 24))]); }
    let cross = 0; const X = (p, q, r, s) => { const o = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); return o(p, q, r) * o(p, q, s) < 0 && o(r, s, p) * o(r, s, q) < 0; };
    for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) { const [a, b, p] = segs[i], [c, g, q] = segs[j]; if ([c, g].includes(a) || [c, g].includes(b)) continue; let hit = false; for (let m = 0; m < 24 && !hit; m++) for (let n = 0; n < 24; n++) if (X(p[m], p[m + 1], q[n], q[n + 1])) { hit = true; break; } if (hit) { cross++; w.push(`cables ${a}>${b} and ${c}>${g} cross`); } } if (cross > 2) e.push(`${cross} crossing cables, at most 2`);
    if (!(d.flows.length >= 2 && d.flows.length <= 4)) e.push('flows: give 2 to 4');
    d.flows.forEach((fl) => { words('flow name', fl.name, 30); if (!(fl.share > 0)) e.push(`${fl.name}: share is missing`); if (fl.steps.length < 3 || fl.steps.length > 10) e.push(`${fl.name}: ${fl.steps.length} steps, use 3 to 10`); const been = new Set([fl.steps[0][0]]); fl.steps.forEach(([a, b, s, o], i) => { const k = `${fl.name}, step ${i + 1}`; if (!linked.has(a + '>' + b) && !linked.has(b + '>' + a)) { const via = !!d.nodes[b] && d.nodes[b].k === 'people'; if (!via) e.push(`${k}: no cable between ${a} and ${b}`); } if (!been.has(a)) e.push(`${k}: starts at ${a}, but the request has not been there`); been.add(b); used.add(b); used.add(a); words(k, s, 130); if (o) for (const q of Object.keys(o)) if (!['stop', 'later', 'skip'].includes(q)) e.push(`${k}: unknown option ${q}`); if (o?.stop && !(o.stop > 0 && o.stop < 1)) e.push(`${k}: stop is a share between 0 and 1`); }); });
    for (const id of ids) if (!used.has(id)) e.push(`${id} is in no flow`);
    const br = Object.keys(d.breaks || {}); if (br.length < 2 || br.length > 5) e.push('breaks: give 2 to 5'); br.forEach((b) => { if (!d.nodes[b]) e.push(`breaks: no box ${b}`); words(`breaks.${b}`, d.breaks[b], 170); const l = d.breaks[b].toLowerCase().match(/[a-z]{6,}/g) || [], miss = l.filter((x) => !art.includes(x.slice(0, 5))); if (miss.length > l.length * .3) w.push(`breaks.${b}: words that are not in the article: ${miss.join(', ')}`); });
    if (!e.length) {
      const s = createSim(d); s.settle(6); if (s.answered < .995 || s.waiting > .02) e.push(`on a normal day only ${(s.answered * 100).toFixed(1)}% is answered (waiting ${s.waiting.toFixed(2)})`);
      s.traffic = 10; s.settle(8); if (s.answered > .98 && s.waiting < .05) e.push('ten times the traffic changes nothing: lower a cap'); let quiet = 0;
      for (const id of ids) { if (d.nodes[id].k === 'people') continue; s.reset(); s.switch(id); s.settle(3); const t = s.tell(); if (/undefined|NaN/.test(t.text)) e.push(`${id} off: ${t.text}`); if (t.bad < .001 && s.waiting < .001 && s.slower < 1.02) quiet++; } if (quiet > ids.length * .6) w.push(`${quiet} boxes can be switched off without anyone noticing`);
    }
  } catch (x) { e.push('broken file: ' + x.message); }
  if (e.length) { bad++; console.log(`\n${slug}: ${e.length} to fix`); e.forEach((x) => console.log('  - ' + x)); } else if (pick.length) console.log(`${slug}: fine${w.length ? '\n  look at: ' + w.join('\n  look at: ') : ''}`);
}
console.log(`\n${slugs.length - bad - missing.length} of ${slugs.length} fine${missing.length ? `, ${missing.length} not made yet` : ''}`); process.exit(bad ? 1 : 0);
