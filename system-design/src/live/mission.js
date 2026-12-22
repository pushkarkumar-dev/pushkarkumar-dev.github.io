/* Missions: the system is in trouble, keep it answering with as few copies as possible.
   { name, story, traffic, off?, goal, lesson }. solve() finds the fewest copies that do it, so the page can say how good an answer is. */
import { createSim } from './sim.js';

/* the page shows whole numbers out of 100, and so does the goal */
export const outOf100 = (sim) => Math.floor(sim.answered * 100 + .3);
export const enough = (sim, m) => outOf100(sim) >= m.goal;
export function begin(sim, m) { sim.reset(); sim.traffic = m.traffic; if (m.off) sim.switch(m.off, true); }
export function solve(design, m) {
  const sim = createSim(design), ids = [...sim.nodes.keys()].filter((id) => id !== m.off && sim.nodes.get(id).k !== 'people' && isFinite(sim.nodes.get(id).room)); begin(sim, m); sim.settle(9); const before = sim.answered, full = ids.filter((id) => sim.nodes.get(id).util > 1.02);
  for (let i = 0; i < 14; i++) { let more = 0; for (const id of ids) { const n = sim.nodes.get(id); if (n.util > 1) { const add = Math.max(1, Math.ceil(n.util * (n.copies + 1)) - n.copies - 1); for (let j = 0; j < add; j++) sim.copy(id); more += add; } } sim.settle(3); if (!more) break; }
  if (!enough(sim, m)) return { par: null, before, full };
  const ok = () => { sim.settle(4); return enough(sim, m); };
  /* take copies away again in two orders, and keep the cheaper result */
  const all = ids.map((id) => sim.nodes.get(id).copies); let best = null;
  for (const dir of [-1, 1]) {
    ids.forEach((id, i) => { sim.nodes.get(id).copies = all[i]; }); sim.settle(4);
    for (let round = 0; round < 2; round++) for (const id of [...ids].sort((a, b) => dir * (sim.nodes.get(a).copies - sim.nodes.get(b).copies))) while (sim.nodes.get(id).copies) { sim.uncopy(id); if (!ok()) { sim.copy(id); sim.settle(4); break; } }
    const now = ids.map((id) => sim.nodes.get(id).copies), sum = now.reduce((a, b) => a + b, 0); if (!best || sum < best.sum) best = { sum, now };
  }
  ids.forEach((id, i) => { sim.nodes.get(id).copies = best.now[i]; });
  const need = Object.fromEntries(ids.filter((id) => sim.nodes.get(id).copies).map((id) => [id, sim.nodes.get(id).copies])); return { par: Object.values(need).reduce((a, b) => a + b, 0), need, before, full };
}
