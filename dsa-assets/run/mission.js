/* "Break the shortcut": the same problem solved a little too simply. It is right on the example and wrong somewhere else.
   Used by the page and by tools/dsa_missions_check.mjs. */
import { parse, run, signature, toJava, toPlain } from './java.js';

export function shortcut(code, swap) {
  for (const [a, b] of swap) { const n = code.split(a).length - 1; if (n !== 1) throw new Error(`"${a.slice(0, 40)}" is in the code ${n} times, it must be there once`); code = code.replace(a, () => b); }
  return code;
}
/* any 1: neither the order of the answers nor the order inside one matters; any 2: only the order of the answers does not */
const key = (v, any) => (any && Array.isArray(v) ? v.map((x) => JSON.stringify(Array.isArray(x) && any === 1 ? [...x].sort() : x)).sort().join() : JSON.stringify(v));

/* runs one version on one input; args for a plain method, a script (text) for problems that are a set of methods */
export function answerOf(code, c, input) {
  const sig = signature(c.sig), script = c.main ? (typeof input === 'string' ? input : c.main) : null, vals = c.main && typeof input === 'string' ? c.a : input, seen = {};
  try {
    const r = run(parse(code), sig, vals.map((v, i) => toJava(v, sig.ps[i].ty, seen)), { main: script && parse(script) });
    if (r.error) return { error: r.error }; return { value: toPlain(c.out ? r.finals[sig.ps.findIndex((q) => q.n === c.out)] : r.result), steps: r.steps.length + r.skipped };
  } catch (e) { return { error: e.message }; }
}
/* { ok: 'broken' | 'same' | 'illegal' | 'cannot', why, right, wrong } */
export function attempt(p, c, m, input) {
  const rule = m.legal ? m.legal(...(typeof input === 'string' ? [input] : input)) : true; if (rule !== true) return { ok: 'illegal', why: rule || 'That input breaks the rules of the problem.' };
  const right = answerOf(p.code, c, input); if (right.error) return { ok: 'cannot', why: right.error };
  const wrong = answerOf(shortcut(p.code, m.swap), c, input); return { ok: wrong.error || key(wrong.value, c.any) !== key(right.value, c.any) ? 'broken' : 'same', right, wrong };
}
