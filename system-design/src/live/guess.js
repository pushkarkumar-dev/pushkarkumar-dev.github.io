/* Guess first: which steps of a trip are worth a question, and which boxes could be the answer. */
const MOST = 4;

/* step number -> { from, right, options } */
export function questions(design, f) {
  const steps = design.flows[f].steps, links = design.links, N = design.nodes, out = new Map(), forth = (a, b) => links.some(([x, y]) => x === a && y === b), l = [];
  const near = (a) => links.flatMap(([x, y]) => (x === a ? [y] : y === a ? [x] : []));
  steps.forEach(([a, b], i) => {
    if (!i || !forth(a, b)) return; const soon = new Set(steps.filter(([x], j) => j !== i && x === a).map((s) => s[1])), was = steps[i - 1][0];
    const no = (id) => id === a || id === b || N[id].k === 'people' || soon.has(id), first = near(a).filter((id) => !no(id) && id !== was), rest = Object.keys(N).filter((id) => !no(id) && !first.includes(id)).sort((p, q) => (Math.hypot(N[p].at[0] - N[a].at[0], N[p].at[1] - N[a].at[1])) - Math.hypot(N[q].at[0] - N[a].at[0], N[q].at[1] - N[a].at[1]));
    const wrong = [...first, ...rest].slice(0, 2); if (wrong.length < 2) return; l.push({ i, from: a, right: b, options: [b, ...wrong], good: first.length });
  });
  /* the ones where the picture itself offers a choice first, then spread over the trip */
  const pick = l.length <= MOST ? l : [...l].sort((p, q) => Math.min(2, q.good) - Math.min(2, p.good) || p.i - q.i).slice(0, MOST);
  for (const q of pick) { const turn = (q.i * 7 + f * 3 + q.right.length) % 3; q.options = [...q.options.slice(turn), ...q.options.slice(0, turn)]; out.set(q.i, q); }
  return out;
}

export function words(design, f, i) {
  const [a, b, , o = {}] = design.flows[f].steps[i], prev = design.flows[f].steps[i - 1], name = `**${design.nodes[a].t}**`;
  if (design.nodes[a].k === 'queue') return `The work waits in ${name}. Who takes it from there?`;
  if (o.later) return `${name} also has work that nobody waits for. Where does that go?`;
  return prev[1] === a ? `The request is at ${name}. Where does it go next?` : `Back at ${name}. Where does it go next?`;
}
