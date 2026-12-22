/* What happens to a design when traffic rises, a box dies or gets a copy.
   A flow model, not a benchmark: each box can take a few times its normal load (`room`), and everything
   else follows from the paths in the design file. The page says it is simulated.
   Pure logic, no drawing, so tools/sd_check.mjs can run it too. */

/* kind: [name in the legend, how many times its normal load it can take, how long it takes (relative)] */
export const KINDS = {
  people: ['People', Infinity, 0], edge: ['Edge', 30, 2], door: ['Gateway', 9, 2], app: ['Service', 5, 4], worker: ['Worker', 2.6, 6],
  cache: ['Cache', 12, 1], db: ['Database', 3, 9], files: ['File store', 14, 12], queue: ['Queue', 40, 1], brain: ['Model or GPU', 2.2, 40],
  clock: ['Coordinator', 8, 3], outside: ['Outside service', 5, 20],
};
const SPARE_AFTER = 3.5, HOLD = 1e-6;

export function createSim(design) {
  const ids = Object.keys(design.nodes), N = new Map(), links = new Set(design.links.map(([a, b]) => a + '>' + b));
  const total = design.flows.reduce((s, f) => s + f.share, 0) || 1;
  for (const id of ids) { const d = design.nodes[id], [, room, time] = KINDS[d.k]; N.set(id, { id, k: d.k, t: d.t, room: d.cap || room, time, spare: d.spare, copies: 0, off: false, offFor: 0, base: 0, load: 0, util: 0, serve: 1, up: 1 }); }

  /* a step against the direction of its link is an answer coming back: it costs nothing here */
  const flows = design.flows.map((f) => {
    const late = new Set(), start = f.steps[0][0]; let after = N.get(start).k === 'queue';
    const steps = f.steps.map(([a, b, , o = {}]) => { const back = !links.has(a + '>' + b); const later = !back && (after || o.later || late.has(a) || N.get(a).k === 'queue'); if (later) late.add(b); return { a, b, back, later, stop: o.stop || 0, skip: !!o.skip, held: N.get(a).k === 'queue' ? 0 : null, in: 0, out: 0 }; });
    return { name: f.name, share: f.share / total, steps, ok: 1, cost: 1, first: 1 };
  });

  let traffic = 1, held = 0;
  const alive = (n) => !n.off || (n.spare && n.offFor > SPARE_AFTER);
  const cap = (n) => n.base * n.room * (1 + n.copies) * (n.off && alive(n) ? .7 : 1);

  function pass(dt, measure) {
    const load = new Map(ids.map((id) => [id, 0])); held = 0;
    for (const f of flows) {
      const src = N.get(f.steps[0].a), lives = alive(src) || src.k === 'people', reach = new Map([[src.id, 1]]), rate = f.share * traffic * (lives ? 1 : 1e-6); let rem = 1, fail = 0, cost = 0;
      load.set(f.steps[0].a, load.get(f.steps[0].a) + rate);
      for (const s of f.steps) {
        if (s.back) continue;
        const to = N.get(s.b), up = alive(to), had = reach.get(s.a) ?? 0;
        if (s.later) {
          let go = had;
          if (s.held !== null) {                       // leaving a queue: what the reader cannot take now waits
            const into = had * rate, room = !up ? 0 : measure ? Infinity : Math.max(0, cap(to) * .98 - (to.load - s.out)), out = Math.min(into + s.held / 1.5, room);
            if (!measure) s.held = Math.max(0, s.held + (into - out) * dt); if (s.held < HOLD) s.held = 0; held += s.held; s.out = out; load.set(s.b, load.get(s.b) + out); reach.set(s.b, up ? out / Math.max(rate, 1e-9) : 0); continue;
          }
          if (up) load.set(s.b, load.get(s.b) + go * rate); reach.set(s.b, Math.max(reach.get(s.b) ?? 0, up ? go * to.serve : 0)); continue;
        }
        const n = Math.min(rem, had || (reach.has(s.a) ? had : 0)); s.in = n;
        if (!up) { if (s.stop || s.skip) { cost += n * 3; reach.set(s.b, s.stop ? n : 0); continue; } fail += n; rem -= n; reach.set(s.b, 0); continue; }
        load.set(s.b, load.get(s.b) + n * rate);
        const good = n * to.serve; if (!(s.stop || s.skip)) { fail += n - good; rem -= n - good; }
        cost += n * to.time / Math.max(.06, 1 - Math.min(.94, to.util)); reach.set(s.b, good); rem -= good * s.stop;
      }
      f.ok = lives ? 1 - fail : 0; f.cost = cost; f.sync = f.steps.some((s) => !s.back && !s.later);
    }
    return load;
  }
  /* the normal day, once: every box's own load at traffic 1 with nothing broken */
  const base = pass(0, true); for (const f of flows) for (const q of f.steps) q.norm = q.in || 0; for (const [id, n] of N) n.base = Math.max(base.get(id), 1e-4);
  for (const n of N.values()) n.util = 1 / n.room; pass(0, true); for (const f of flows) { f.first = f.cost || 1; for (const s of f.steps) if (s.held) s.held = 0; }

  function step(dt) {
    for (const n of N.values()) n.offFor = n.off ? n.offFor + dt : 0;
    const load = pass(dt, false), ease = 1 - Math.exp(-dt * 5);
    for (const [id, n] of N) { n.load += (load.get(id) - n.load) * ease; const c = cap(n); n.util = alive(n) ? n.load / c : 0; n.serve = alive(n) ? Math.min(1, c / Math.max(n.load, 1e-9)) : 0; n.up += ((alive(n) ? 1 : 0) - n.up) * ease; }
  }
  const sum = (g) => { const l = flows.filter((f) => f.sync), t = l.reduce((s, f) => s + f.share, 0); return t ? l.reduce((s, f) => s + f.share * g(f), 0) / t : 1; };
  const say = (n) => `**${n.t}**`, many = (l) => (l.length < 3 ? l.join(' and ') : l.slice(0, 2).join(', ') + ` and ${l.length - 2} more`);

  return {
    nodes: N, flows, step, alive,
    get traffic() { return traffic; }, set traffic(v) { traffic = v; },
    switch(id, off = !N.get(id).off) { const n = N.get(id); n.off = off; n.offFor = 0; },
    copy(id) { N.get(id).copies++; },
    uncopy(id) { const n = N.get(id); if (n.copies) n.copies--; },
    reset() { traffic = 1; for (const n of N.values()) { n.off = false; n.offFor = 0; n.copies = 0; } for (const f of flows) for (const s of f.steps) if (s.held !== null) s.held = 0; },
    settle(s = 12) { for (let t = 0; t < s; t += .05) step(.05); },
    get answered() { return Math.max(0, Math.min(1, sum((f) => f.ok))); },
    get slower() { return sum((f) => f.cost / f.first); },
    get waiting() { return held; },
    /* one or two sentences about the state right now, computed from the model */
    tell() {
      let hit = null; const off = [...N.values()].filter((n) => n.off), out = [], bad = 1 - this.answered, full = [...N.values()].filter((n) => alive(n) && n.util > 1.02).sort((a, b) => b.util - a.util);
      for (const n of off.slice(0, 2)) {
        const uses = flows.flatMap((f) => f.steps.filter((s) => !s.back && s.b === n.id).map((s) => ({ f, s })));
        if (alive(n)) out.push(`With ${say(n)} off, its spare has taken over.`);
        else if (n.spare) out.push(`With ${say(n)} off, requests fail until its spare takes over.`);
        else if (uses.some((u) => u.s.stop)) { const u = uses.find((x) => x.s.stop), i = u.f.steps.indexOf(u.s), nx = u.f.steps.slice(i + 1).find((s) => !s.back && !s.later), more = nx ? 1 + u.f.share * u.s.norm * u.s.stop / N.get(nx.b).base : 1; hit = nx && N.get(nx.b); out.push(nx ? `With ${say(n)} off, ${say(hit)} gets about ${more < 10 ? Math.round(more * 10) / 10 : Math.round(more)} times more.` : `With ${say(n)} off, nothing else can answer.`); }
        else if (uses.length && uses.every((u) => u.s.later) && !flows.some((f) => f.sync && f.steps[0].a === n.id)) { const q = uses.find((u) => u.s.held !== null); out.push(q ? `With ${say(n)} off, people still get their answer, and the work waits in ${say(N.get(q.s.a))}.` : `With ${say(n)} off, people still get their answer, but its work stops.`); }
        else if (n.k === 'people') out.push('Nobody is asking.');
        else if (uses.some((u) => u.s.skip) && uses.every((u) => u.s.skip || u.s.later)) out.push(`With ${say(n)} off, the rest still works, only slower or simpler.`);
        else { const fs = flows.filter((f) => f.steps[0].a === n.id || uses.some((u) => u.f === f && !u.s.later)), dead = fs.filter((f) => f.ok < .05), part = fs.filter((f) => f.ok >= .05 && f.ok < .97), low = (f) => f.name.charAt(0).toLowerCase() + f.name.slice(1); out.push(dead.length ? `With ${say(n)} off, this stops working: ${many(dead.map(low))}.${part.length && !full.length ? ` Some of this fails too: ${many(part.map(low))}.` : ''}` : `With ${say(n)} off, ${Math.max(1, Math.round(bad * 100))} of 100 requests fail.`); }
      }
      if (full.length) { const n = full[0], into = flows.flatMap((f) => f.steps.filter((s) => s.b === n.id && !s.back)), late = into.every((s) => s.later), soft = into.every((s) => s.later || s.stop || s.skip), miss = Math.max(1, Math.round((1 - n.serve) * 100)); const x = n.util < 10 ? Math.round(n.util * 10) / 10 : Math.round(n.util), what = n.util < 1.15 ? `${say(n)}: at the limit` : hit === n ? `That is ${x} times the limit` : `${say(n)}: ${x} times the limit`; out.push(`${what}${late ? ', so its work falls behind' : soft ? `, so ${miss} of 100 requests go on without it` : `, so ${miss} of 100 requests fail there`}.`); }
      else if (held > .02) { const s = flows.flatMap((f) => f.steps).filter((x) => x.held).sort((a, b) => b.held - a.held)[0]; if (s && alive(N.get(s.b)) && !off.length) out.push(N.get(s.b).util > .93 ? `A line builds up in ${say(N.get(s.a))}, because its reader is at the limit: ${say(N.get(s.b))}.` : `${say(N.get(s.a))} still holds a waiting line, and ${say(N.get(s.b))} works through it.`); }
      if (!out.length) { const hot = [...N.values()].filter((n) => n.util > .75 && isFinite(n.room)).sort((a, b) => b.util - a.util)[0]; out.push(hot ? `Still fine, but ${say(hot)} is ${Math.round(hot.util * 100)}% full. It will be the first to break.` : 'Everything keeps up. Raise the traffic, or click a box and switch it off.'); }
      return { text: out.slice(0, 2).join(' '), bad };
    },
  };
}
