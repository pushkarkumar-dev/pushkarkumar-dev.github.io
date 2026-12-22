// ============================================================
// Finding an answer: the question becomes a vector on the visitor's GPU
// (engine.js), and the closest passage of this page is shown as it is
// written. Nothing is generated, so nothing can be made up, and the
// question never leaves the browser.
//
//   const a = await search('…', { model: true, onProgress })
//   a.best, a.more: passages (best.fact: which of its published numbers matched, if one did); a.run: what the engine did, or null for plain word search
// ============================================================

const here = (f) => new URL(f, import.meta.url);
const DIM = 384, FLOOR = 0.3;                         // closest match below this: say so instead

let index;
const loadIndex = () => (index ??= fetch(here('index.json')).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((list) => {
  const seen = new Map();
  for (const p of list) {
    const raw = Uint8Array.from(atob(p.v), (c) => c.charCodeAt(0)), q = new Int8Array(raw.buffer);
    p.vectors = Array.from({ length: q.length / DIM }, (_, k) => {
      const v = Float32Array.from(q.subarray(k * DIM, (k + 1) * DIM)), n = Math.hypot(...v);
      return v.map((x) => x / n);
    });
    p.title = new Set(words(p.from));
    p.count = (w) => p.bag.filter((x) => x === w).length;
    p.facts ??= [];
    p.bag = words(`${p.from} ${p.text} ${p.text ? p.asks.join(' ') : ''} ${p.facts.join(' ')}`);
    p.words = new Set(p.bag);
    p.words.forEach((w) => seen.set(w, (seen.get(w) || 0) + 1));
  }
  list.rare = (w) => Math.log(1 + list.length / (seen.get(w) || 0.5));
  list.knows = (w) => seen.has(w);
  return list;
}).catch((e) => { index = undefined; throw e; }));

const STOP = new Set('many much time best good tell any a an and are at be can could did do does for from had has have he her him his how i in is it me my of on or she show tell that the their them they this to was were what when where which who why will with work you your about know use used experience pushkar kumar'.split(' '));
const words = (s) => (s.toLowerCase().match(/[\p{L}\p{N}.+#]+/gu) || []).map((w) => w.replace(/^\.+|\.+$/g, '').replace(/(izations?|ized|izing|ize|ations?|ing|ed|es|s)$/, (m, _, i) => (i > 3 ? '' : m))).filter((w) => w && !STOP.has(w));

let engine;
export const hasGPU = () => 'gpu' in navigator;
export function loadEngine(onProgress) {
  return (engine ??= import('./engine.js').then((m) => m.createEngine({ onProgress })).then(async (e) => {
    await e.run('hello');                       // the first run also compiles: keep that out of the timing
    e.lost.then(() => { engine = undefined; });
    return e;
  }).catch((e) => { engine = undefined; throw e; }));
}

export async function search(question, { model = true, onProgress } = {}) {
  const [list, net] = await Promise.all([loadIndex(), model ? loadEngine(onProgress) : null]);
  const run = net ? await net.run(question) : null;
  const asked = [...new Set(words(question))], weight = asked.reduce((n, w) => n + list.rare(w), 0) || 1;
  // words the page never uses count against every passage: "Do you know Kafka?" must not be answered with another tool
  const strange = asked.reduce((n, w) => n + (list.knows(w) ? 0 : list.rare(w)), 0) / weight;
  const ranked = list.map((p) => {
    const shared = asked.reduce((n, w) => n + (p.words.has(w) ? list.rare(w) : 0), 0) / weight;
    let near = 0, fact = null, top = 0.45;               // a number is marked only when it clearly fits the question
    if (run) p.vectors.forEach((v, k) => {
      let d = 0; for (let i = 0; i < DIM; i++) d += v[i] * run.vector[i];
      const n = p.facts.length, j = k - (p.vectors.length - 2 * n), f = j < 0 ? null : p.facts[j % n];      // each number twice: alone, and with its project's name
      near = Math.max(near, d); if (f && d > top) { top = d; fact = f; }
    });
    else { const hits = p.facts.map((f) => words(f).filter((w) => asked.includes(w)).length), most = Math.max(0, ...hits); if (most) fact = p.facts[hits.indexOf(most)]; }
    return { ...p, fact, near, score: run ? near + 0.2 * shared - (p.text ? 0.32 * strange : 0) : p.text ? shared + 0.05 * asked.reduce((n, w) => n + (p.title.has(w) ? 6 : 0) + Math.min(4, p.count(w)), 0) : 0 };
  }).sort((a, b) => b.score - a.score);
  const found = ranked[0].score >= (run ? FLOOR : 0.55) && ranked[0].text;
  const real = ranked.filter((p) => p.text);
  return {
    best: found ? real[0] : null,
    more: found ? real.slice(1).filter((p, i, a) => p.from !== real[0].from && a.findIndex((q) => q.from === p.from) === i && p.score > FLOOR).slice(0, 2) : [],
    run, gpu: net?.gpu,
  };
}
