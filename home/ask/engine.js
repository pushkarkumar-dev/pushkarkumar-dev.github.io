// ============================================================
// A small inference engine for the browser: WebGPU, no library.
//
// It runs all-MiniLM-L6-v2 (22.7M parameters, 6 layers, 12 heads), a model that
// turns a sentence into 384 numbers so that sentences with a similar meaning land
// close together. Weights are 8-bit with one scale per row (tools/ask_model.py).
//
//   const engine = await createEngine({ onProgress })
//   const { vector, tokens, attention, layerMs, ms } = await engine.run('text')
//
// attention: Float32Array [layer][head][from][to], the real values from this run.
// ============================================================

const DIM = 384, HEADS = 12, LAYERS = 6, FF = 1536;
const here = (f) => new URL(f, import.meta.url);

const DENSE = `
struct U { T: u32, inV: u32, outV: u32, gelu: u32 }
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read> W: array<u32>;        // int8 x 4, row major
@group(0) @binding(2) var<storage, read> S: array<vec4f>;      // one scale per output
@group(0) @binding(3) var<storage, read> B: array<vec4f>;
@group(0) @binding(4) var<storage, read> X: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> Y: array<vec4f>;
fn erf(x: vec4f) -> vec4f {                                     // Abramowitz and Stegun 7.1.26
  let a = abs(x); let t = 1.0 / (1.0 + 0.3275911 * a);
  let p = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  return sign(x) * (1.0 - p * exp(-min(a * a, vec4f(80.0))));
}
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= u.outV || g.y >= u.T) { return; }
  let r = g.x * 4u * u.inV; let x0 = g.y * u.inV;
  var a = vec4f(0.0);
  for (var i = 0u; i < u.inV; i++) {
    let x = X[x0 + i];
    a += vec4f(dot(unpack4x8snorm(W[r + i]), x), dot(unpack4x8snorm(W[r + u.inV + i]), x),
               dot(unpack4x8snorm(W[r + 2u * u.inV + i]), x), dot(unpack4x8snorm(W[r + 3u * u.inV + i]), x));
  }
  var y = a * S[g.x] + B[g.x];
  if (u.gelu == 1u) { y = 0.5 * y * (1.0 + erf(y * 0.70710678)); }
  Y[g.y * u.outV + g.x] = y;
}`;

const ATTENTION = `
struct U { T: u32, layer: u32, max: u32, pad: u32 }
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read> Q: array<vec4f>;
@group(0) @binding(2) var<storage, read> K: array<vec4f>;
@group(0) @binding(3) var<storage, read> V: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> Y: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> A: array<f32>;   // kept: the page draws it
@compute @workgroup_size(4, 8) fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= 12u || g.y >= u.T) { return; }
  let h = g.x * 8u; let q = g.y * 96u + h;
  var s: array<f32, 64>; var top = -1e30;
  for (var t = 0u; t < u.T; t++) {
    var d = 0.0;
    for (var i = 0u; i < 8u; i++) { d += dot(Q[q + i], K[t * 96u + h + i]); }
    s[t] = d * 0.17677669; top = max(top, s[t]);                // 1 / sqrt(32)
  }
  var sum = 0.0;
  for (var t = 0u; t < u.T; t++) { s[t] = exp(s[t] - top); sum += s[t]; }
  var y: array<vec4f, 8>;
  let base = ((u.layer * 12u + g.x) * u.T + g.y) * u.T;
  for (var t = 0u; t < u.T; t++) {
    let p = s[t] / sum; A[base + t] = p;
    for (var i = 0u; i < 8u; i++) { y[i] += p * V[t * 96u + h + i]; }
  }
  for (var i = 0u; i < 8u; i++) { Y[q + i] = y[i]; }
}`;

const NORM = `
struct U { T: u32, add: u32, a: u32, b: u32 }
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read> G: array<vec4f>;
@group(0) @binding(2) var<storage, read> B: array<vec4f>;
@group(0) @binding(3) var<storage, read> R: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> X: array<vec4f>;  // X = norm(X + R)
@compute @workgroup_size(16) fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= u.T) { return; }
  let o = g.x * 96u; var y: array<vec4f, 96>; var m = 0.0; var v = 0.0;
  for (var i = 0u; i < 96u; i++) { y[i] = X[o + i] + R[o + i]; m += dot(y[i], vec4f(1.0)); }
  m /= 384.0;
  for (var i = 0u; i < 96u; i++) { let d = y[i] - m; v += dot(d, d); }
  let k = inverseSqrt(v / 384.0 + 1e-12);
  for (var i = 0u; i < 96u; i++) { X[o + i] = (y[i] - m) * k * G[i] + B[i]; }
}`;

// ------------------------------------------------------------
// words to token numbers (BERT WordPiece, uncased)
// ------------------------------------------------------------
function tokenizer(vocabText) {
  const vocab = new Map(vocabText.split('\n').map((w, i) => [w.trimEnd(), i]));
  return (text, max) => {
    const clean = text.normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase();
    const words = clean.match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) || [];
    const names = ['[CLS]'];
    for (const w of words) {
      const parts = []; let a = 0;
      while (a < w.length) {
        let b = w.length, hit = null;
        for (; b > a; b--) { const p = (a ? '##' : '') + w.slice(a, b); if (vocab.has(p)) { hit = p; break; } }
        if (!hit) { parts.length = 0; parts.push('[UNK]'); break; }
        parts.push(hit); a = b;
      }
      names.push(...parts);
    }
    names.length = Math.min(names.length, max - 1);
    names.push('[SEP]');
    return { names, ids: names.map((x) => vocab.get(x)) };
  };
}

async function download(url, onProgress) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const size = Number(r.headers.get('content-length')) || 0;
  if (!r.body || !size || r.headers.get('content-encoding')) { const b = await r.arrayBuffer(); onProgress?.(1); return b; }
  const all = new Uint8Array(size); let n = 0;
  for (const rd = r.body.getReader(); ;) {
    const { done, value } = await rd.read();
    if (done) break;
    all.set(value, n); n += value.length; onProgress?.(n / size);
  }
  return all.buffer;
}

export async function createEngine({ onProgress } = {}) {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error('no WebGPU');
  const timed = adapter.features.has('timestamp-query');
  const dev = await adapter.requestDevice({ requiredFeatures: timed ? ['timestamp-query'] : [] });
  const [bin, vocab] = await Promise.all([download(here('model.bin'), onProgress), fetch(here('vocab.txt')).then((r) => r.text())]);
  const tokenize = tokenizer(vocab);

  const hl = new DataView(bin).getUint32(0, true);
  const { max: MAX, tensors } = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, hl)));
  const at = (name) => [4 + hl + tensors[name][0], tensors[name][1]];
  const { STORAGE, COPY_SRC, COPY_DST, UNIFORM, MAP_READ, QUERY_RESOLVE } = GPUBufferUsage;
  const make = (size, usage) => dev.createBuffer({ size, usage });
  const weights = (name) => {
    const [o, n] = at(name), b = make(Math.ceil(n / 4) * 4, STORAGE | COPY_DST);
    dev.queue.writeBuffer(b, 0, bin, o, n); return b;
  };
  const wordQ = new Int8Array(bin, ...at('words.q')), wordS = new Float32Array(bin, at('words.s')[0], at('words.s')[1] / 4);
  const pos = new Float32Array(bin, at('positions')[0], at('positions')[1] / 4);

  const pipe = async (code) => dev.createComputePipelineAsync({ layout: 'auto', compute: { module: dev.createShaderModule({ code }), entryPoint: 'main' } });
  const [pDense, pAttn, pNorm] = await Promise.all([pipe(DENSE), pipe(ATTENTION), pipe(NORM)]);

  const act = (d) => make(MAX * d * 4, STORAGE | COPY_SRC | COPY_DST);
  const X = act(DIM), Q = act(DIM), K = act(DIM), V = act(DIM), Z = act(DIM), Y = act(DIM), F = act(FF), zero = act(DIM);
  const attBytes = LAYERS * HEADS * MAX * MAX * 4;
  const A = make(attBytes, STORAGE | COPY_SRC);
  const read = make(attBytes + MAX * DIM * 4 + 256, COPY_DST | MAP_READ);

  const uniforms = [];
  const step = (p, u, bufs, groups) => {                     // u: values after T, filled in per run
    const ub = make(16, UNIFORM | COPY_DST); uniforms.push([ub, u]);
    const bind = dev.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [ub, ...bufs].map((buffer, binding) => ({ binding, resource: { buffer } })) });
    return (pass, T) => { pass.setPipeline(p); pass.setBindGroup(0, bind); pass.dispatchWorkgroups(...groups(T)); };
  };
  const dense = (n, from, to, di, dd, gelu) => step(pDense, [di / 4, dd / 4, gelu], [weights(`${n}.q`), weights(`${n}.s`), weights(`${n}.b`), from, to], (T) => [dd / 32, Math.ceil(T / 8)]);
  const norm = (n, res) => step(pNorm, [1, 0, 0], [weights(`${n}.g`), weights(`${n}.b`), res, X], (T) => [Math.ceil(T / 16)]);
  const first = norm('n', zero);
  const layers = Array.from({ length: LAYERS }, (_, i) => [
    dense(`${i}.q`, X, Q, DIM, DIM, 0), dense(`${i}.k`, X, K, DIM, DIM, 0), dense(`${i}.v`, X, V, DIM, DIM, 0),
    step(pAttn, [i, MAX, 0], [Q, K, V, Z, A], (T) => [HEADS / 4, Math.ceil(T / 8)]),
    dense(`${i}.o`, Z, Y, DIM, DIM, 0), norm(`${i}.n1`, Y),
    dense(`${i}.up`, X, F, DIM, FF, 1), dense(`${i}.down`, F, Y, FF, DIM, 0), norm(`${i}.n2`, Y),
  ]);
  const qs = timed ? dev.createQuerySet({ type: 'timestamp', count: LAYERS * 2 }) : null;
  const qb = timed ? make(LAYERS * 16, QUERY_RESOLVE | COPY_SRC) : null;

  let chain = Promise.resolve();
  async function once(text) {
    const { names, ids } = tokenize(text, MAX), T = ids.length;
    const x = new Float32Array(T * DIM);
    ids.forEach((id, t) => { for (let d = 0; d < DIM; d++) x[t * DIM + d] = (wordQ[id * DIM + d] / 127) * wordS[id] + pos[t * DIM + d]; });
    const t0 = performance.now();
    dev.queue.writeBuffer(X, 0, x);
    for (const [ub, u] of uniforms) dev.queue.writeBuffer(ub, 0, new Uint32Array([T, ...u]));
    const enc = dev.createCommandEncoder();
    layers.forEach((ops, i) => {
      const pass = enc.beginComputePass(timed ? { timestampWrites: { querySet: qs, beginningOfPassWriteIndex: i * 2, endOfPassWriteIndex: i * 2 + 1 } } : {});
      if (i === 0) first(pass, T);
      ops.forEach((op) => op(pass, T));
      pass.end();
    });
    const an = LAYERS * HEADS * T * T * 4, xn = T * DIM * 4;
    enc.copyBufferToBuffer(A, 0, read, 0, an); enc.copyBufferToBuffer(X, 0, read, an, xn);
    if (timed) { enc.resolveQuerySet(qs, 0, LAYERS * 2, qb, 0); enc.copyBufferToBuffer(qb, 0, read, an + xn, LAYERS * 16); }
    dev.queue.submit([enc.finish()]);
    await read.mapAsync(GPUMapMode.READ);
    const ms = performance.now() - t0;
    const got = read.getMappedRange().slice(0); read.unmap();
    const h = new Float32Array(got, an, T * DIM), vector = new Float32Array(DIM);
    for (let t = 0; t < T; t++) for (let d = 0; d < DIM; d++) vector[d] += h[t * DIM + d] / T;
    const len = Math.hypot(...vector); for (let d = 0; d < DIM; d++) vector[d] /= len;
    const ts = timed ? new BigUint64Array(got.slice(an + xn, an + xn + LAYERS * 16)) : null;
    const layerMs = ts ? layers.map((_, i) => Number(ts[i * 2 + 1] - ts[i * 2]) / 1e6) : null;
    return { vector, tokens: names, attention: new Float32Array(got, 0, an / 4), layers: LAYERS, heads: HEADS, layerMs, ms };
  }
  return {
    run: (text) => (chain = chain.catch(() => {}).then(() => once(text))),        // one at a time: the buffers are shared
    gpu: (adapter.info?.vendor || '').replace(/^./, (s) => s.toUpperCase()).replace(/^(Nvidia|Amd|Arm)$/, (s) => s.toUpperCase()),
    lost: dev.lost,
  };
}
