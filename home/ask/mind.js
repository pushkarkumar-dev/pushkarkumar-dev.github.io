// ============================================================
// The model reading a question, drawn from the numbers of that very run:
// words along the bottom, one row per layer above them. A line from a word
// to a word above it is attention: how much the upper one took from the
// lower one (the strongest of the 12 heads). At the top every word is
// averaged into the one vector that is compared with this page. The start and end
// marks the model adds are left out.
// ============================================================

const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (x) => x * x * (3 - 2 * x);

export function createMind(canvas) {
  const cx = canvas.getContext('2d');
  let raf = 0, stop = null;

  function prepare({ tokens, attention, layers, heads }) {
    const T = tokens.length, edges = [], ids = tokens.map((s, i) => i).filter((i) => tokens[i][0] !== '[');
    for (let l = 0; l < layers; l++) for (const [b, to] of ids.entries()) {
      const row = [];
      for (const [a, from] of ids.entries()) {
        let w = 0;
        for (let h = 0; h < heads; h++) w = Math.max(w, attention[((l * heads + h) * T + to) * T + from]);
        row.push([a, w]);
      }
      row.sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([a, w]) => edges.push({ l, from: a, to: b, w }));
    }
    const top = Math.max(...edges.map((e) => e.w), 0.01);
    edges.forEach((e) => { e.w = Math.pow(e.w / top, 0.8); });
    return { edges, words: ids.map((i) => tokens[i]) };
  }

  function draw(run, { edges, words }, t, turn, area) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), W = canvas.clientWidth, H = canvas.clientHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    const { x: x0, y, w: w0, h } = area(W, H), lead = W < 700 ? 0.3 : 0.2, x = x0 + w0 * lead, w = w0 * (1 - lead), T = words.length, L = run.layers;
    const yaw = -0.95 + turn * 0.7, cos = Math.cos(yaw), sin = Math.sin(yaw), size = Math.min(w * 1.04, h * 1.1);
    // words sit on a gentle arc, layers stack upwards
    const at = (l, i) => {
      const a = T > 1 ? i / (T - 1) - 0.5 : 0, px = a * 0.98, pz = (0.25 - a * a) * 1.5 - 0.2;
      const rx = px * cos + pz * sin, rz = -px * sin + pz * cos, k = 1 / (1 + rz * 0.5);
      return [x + w / 2 + rx * k * size, y + h * (0.86 - (l / (L + 1)) * 0.8) + rz * k * size * 0.24, k];
    };
    const head = t * (L + 1.6);                                  // which layer is running
    for (const e of edges) {
      const p = ease(clamp(head - e.l)); if (!p) continue;
      const [ax, ay] = at(e.l, e.from), [bx, by] = at(e.l + 1, e.to), now = clamp(1.4 - Math.abs(head - e.l - 0.7));
      cx.strokeStyle = now > 0.4 ? `rgba(255,198,40,${e.w * 0.9})` : `rgba(190,204,216,${e.w * 0.55})`;
      cx.lineWidth = 0.6 + e.w * 1.8;
      cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(ax + (bx - ax) * p, ay + (by - ay) * p); cx.stroke();
    }
    const end = ease(clamp(head - L)), top = at(L + 0.95, (T - 1) / 2);
    if (end) for (let i = 0; i < T; i++) { const [ax, ay] = at(L, i); cx.strokeStyle = 'rgba(255,198,40,.55)'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(ax + (top[0] - ax) * end, ay + (top[1] - ay) * end); cx.stroke(); }
    for (let l = 0; l <= L; l++) for (let i = 0; i < T; i++) {
      const [px, py, k] = at(l, i), on = head >= l, r = 3.2 * k;
      cx.fillStyle = on ? '#ECEEEF' : '#3A4754'; cx.fillRect(px - r, py - r, r * 2, r * 2);
    }
    if (end > 0.95) { cx.fillStyle = '#FFC628'; cx.fillRect(top[0] - 7, top[1] - 7, 14, 14); }

    const say = (s, px, py, color, align = 'left') => { cx.textAlign = align; cx.lineJoin = 'round'; cx.lineWidth = 4; cx.strokeStyle = 'rgba(4,6,13,.95)'; cx.strokeText(s, px, py); cx.fillStyle = color; cx.fillText(s, px, py); };
    const small = W < 700, step = Math.ceil(T / (small ? 7 : 14));
    cx.font = `600 ${small ? 12 : 15}px Archivo, sans-serif`;
    words.forEach((s, i) => { if (i % step) return; const [px, py] = at(0, i); say(s.replace('##', ''), px, py + (i % (2 * step) ? 40 : 22), '#ECEEEF', 'center'); });
    cx.font = `500 ${small ? 11 : 13}px Archivo, sans-serif`;
    for (let l = 0; l < L; l++) if (head >= l + 0.3) say(`Layer ${l + 1}${run.layerMs ? `   ${run.layerMs[l].toFixed(2)} ms` : ''}`, x0, y + h * (0.86 - ((l + 1) / (L + 1)) * 0.8) + 4, '#B3BCC6');
  }

  return {
    // resolves when the vector has formed; the picture may come back then
    play(run, { area, seconds = 2.6, still = false }) {
      stop?.(); cancelAnimationFrame(raf);
      const edges = prepare(run);
      if (still) { draw(run, edges, 1, 0.6, area); return Promise.resolve(); }
      return new Promise((done) => {
        const t0 = performance.now();
        stop = () => { stop = null; done(); };
        const tick = (now) => {
          const t = clamp((now - t0) / 1000 / seconds);
          draw(run, edges, t, ease(t), area);
          if (t < 1) raf = requestAnimationFrame(tick); else stop?.();
        };
        raf = requestAnimationFrame(tick);
      });
    },
    cancel() { cancelAnimationFrame(raf); stop?.(); },
  };
}
