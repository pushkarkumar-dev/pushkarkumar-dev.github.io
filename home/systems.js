// ============================================================
// The four systems, running: one small simulation per role, drawn on a canvas.
//
// They show the shape of each system and what it is good at, with made-up traffic:
// no company code, data or real carrier names. The visitor can break each one.
//
// A simulation is { action, control?, legend, step(dt), draw(v), status(), press?(x, y), drag?(x, y) }.
// Yellow marks the part he built. Blue goes in, paler cyan has been handled.
// ============================================================
const TAU = Math.PI * 2;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random());
const count = (n) => Math.round(n).toLocaleString('en-US');

const PLATE = '#111B26', EDGE = '#3A4754', FAINT = 'rgba(125, 137, 148, .26)', TEXT = '#ECEEEF', SUB = '#B3BCC6', MINE = '#FFC628', INK = '#15202B';
const sprite = (r, g, b) => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), f = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, `rgba(${mix(r, 255, 0.75)}, ${mix(g, 255, 0.75)}, ${mix(b, 255, 0.75)}, 1)`); f.addColorStop(0.16, `rgba(${r}, ${g}, ${b}, .95)`); f.addColorStop(0.42, `rgba(${r}, ${g}, ${b}, .26)`); f.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  x.fillStyle = f; x.fillRect(0, 0, 64, 64); return c;
};
const BLUE = sprite(22, 100, 255), CYAN = sprite(64, 205, 255), GOLD = sprite(255, 178, 38), GREY = sprite(120, 134, 148);
const RGB = new Map([[BLUE, '40, 116, 255'], [CYAN, '84, 210, 255'], [GOLD, '255, 190, 60'], [GREY, '125, 137, 148']]);

// ------------------------------------------------------------
// drawing helpers over one canvas, in CSS pixels
// ------------------------------------------------------------
function createView(canvas) {
  const cx = canvas.getContext('2d');
  const v = {
    cx, W: 0, H: 0, k: 1, small: false,
    fit() {
      const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      if (!r.width) return false;
      if (canvas.width !== Math.round(r.width * d) || canvas.height !== Math.round(r.height * d)) { canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); }
      v.k = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16; v.W = r.width; v.H = r.height; v.small = r.width < 620;
      cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, v.W, v.H); return true;
    },
    text(s, x, y, { size = 14, weight = 500, color = SUB, align = 'left' } = {}) { cx.font = `${weight} ${size * v.k}px Archivo, system-ui, sans-serif`; cx.textAlign = align; cx.textBaseline = 'middle'; cx.fillStyle = color; cx.fillText(s, x, y); },
    plate(x, y, w, h, { fill = PLATE, edge = EDGE, dash = false, line = 1.5 } = {}) {
      cx.beginPath(); cx.roundRect(x, y, w, h, 4); if (fill) { cx.fillStyle = fill; cx.fill(); }
      if (edge) { cx.setLineDash(dash ? [4, 4] : []); cx.strokeStyle = edge; cx.lineWidth = line; cx.stroke(); cx.setLineDash([]); }
    },
    mine(x, y, w, h, label) { v.plate(x, y, w, h, { fill: MINE, edge: null }); const l = [].concat(label); l.forEach((s, i) => v.text(s, x + w / 2, y + h / 2 + (i - (l.length - 1) / 2) * 17 * v.k, { size: 14, weight: 700, color: INK, align: 'center' })); },
    trace(at, a = 0, b = 1, color = FAINT, width = 1.25, n = 26) { cx.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = at(mix(a, b, i / n)); if (i) cx.lineTo(x, y); else cx.moveTo(x, y); } cx.strokeStyle = color; cx.lineWidth = width; cx.stroke(); },
    dot(x, y, s, r = 9, alpha = 1) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = alpha; cx.drawImage(s, x - r, y - r, r * 2, r * 2); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; },
    comet(at, p, s, { tail = 0.16, r = 9, alpha = 1 } = {}) {
      const n = 6; cx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) { const a = p - tail * (1 - i / n), b = p - tail * (1 - (i + 1) / n); if (b <= 0) continue; const [x0, y0] = at(Math.max(0, a)), [x1, y1] = at(b); cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.strokeStyle = `rgba(${RGB.get(s)}, ${0.5 * alpha * (i + 1) / n})`; cx.lineWidth = 0.8 + 1.4 * i / n; cx.stroke(); }
      cx.globalCompositeOperation = 'source-over'; const [x, y] = at(clamp(p)); v.dot(x, y, s, r, alpha);
    },
  };
  return v;
}
const across = (a, b) => (t) => { const m = (a[0] + b[0]) / 2, u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * m + 3 * u * t * t * m + t * t * t * b[0], u * u * u * a[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * b[1]]; };
const down = (a, b) => (t) => { const f = across([a[1], a[0]], [b[1], b[0]])(t); return [f[1], f[0]]; };
const join = (f, g, k) => (t) => (t < k ? f(t / k) : g((t - k) / (1 - k)));

// ------------------------------------------------------------
// ByteDance: many carriers behind one interface, and an engine that picks one for each return
// ------------------------------------------------------------
function carriers() {
  const N = 15, cs = Array.from({ length: N }, () => ({ base: rand(4.4, 8.4), phase: rand(0, TAU), down: 0, load: [], coming: 0, flash: 0 }));
  let dots = [], t = 0, owed = 0, routed = 0, again = 0, G = null;
  const price = (c) => c.base + Math.sin(t * 0.22 + c.phase) * 1.1 + c.load.length * 0.55 + c.coming * 0.3;
  const pick = () => cs.reduce((a, c, i) => (c.down > 0 || (a >= 0 && price(cs[a]) <= price(c)) ? a : i), -1);
  const drop = (i) => {
    if (i < 0) return; const c = cs[i]; if (c.down > 0) { c.down = 0; return; }
    c.down = 11; c.load.forEach((_, k) => { dots.push({ at: 'back', p: 1 + k * 0.05, i, off: 0 }); again += 1; routed -= 1; }); c.load = [];   // what it was still holding goes back
  };
  const lay = (v) => {
    const s = v.small, mid = v.H / 2 + 8, top = 34, row = (v.H - top - 10) / N, x = v.W - (s ? 82 : 164), bar = s ? v.W * 0.56 : v.W * 0.6, w = s ? 92 : 148;
    const e = [s ? 26 : v.W * 0.2, mid - 30, w, 60], y = (i) => top + row * (i + 0.5);
    return { mid, top, row, x, bar, e, y, into: across([0, mid], [e[0], mid]), out: cs.map((_, i) => join(across([e[0] + w, mid], [bar, y(i)]), (p) => [mix(bar, x, p), y(i)], 0.66)) };
  };
  return {
    label: 'Returns flow into an allocation engine, which picks one of 15 carriers for each through a single interface.',
    legend: 'Blue: a return on its way. Every price moves with load, and the engine takes the best one.',
    action: { text: 'Take the busiest carrier down', run() { drop(cs.reduce((a, c, i) => (c.down > 0 ? a : a < 0 || c.load.length + c.coming > cs[a].load.length + cs[a].coming ? i : a), -1)); } },
    press(x, y) { if (G && x > G.bar) drop(clamp(Math.floor((y - G.top) / G.row), 0, N - 1)); },
    step(dt) {
      t += dt; owed += dt * 20;
      while (owed > 1) { owed -= 1; dots.push({ at: 'in', p: -rand(0, 0.12), i: -1, off: rand(-9, 9) }); }
      for (const c of cs) { c.down = Math.max(0, c.down - dt); c.flash = Math.max(0, c.flash - dt * 2.2); c.load = c.load.map((x) => x - dt).filter((x) => x > 0); }
      for (const d of dots) {
        if (d.at === 'in') { d.p += dt / 1.0; if (d.p >= 1) d.at = 'ask'; }
        if (d.at === 'ask') { const i = pick(); if (i >= 0) { d.at = 'out'; d.p = 0; d.i = i; cs[i].coming += 1; } continue; }
        if (d.at === 'out') {
          d.p += dt / 1.5;
          if (cs[d.i].down > 0 && d.p > 0.62) { d.at = 'back'; cs[d.i].coming -= 1; again += 1; }
          else if (d.p >= 1) { cs[d.i].coming -= 1; cs[d.i].load.push(rand(1.4, 2.4)); cs[d.i].flash = 1; routed += 1; d.at = 'done'; }
        } else if (d.at === 'back') { d.p -= dt / 0.75; if (d.p <= 0) d.at = 'ask'; }
      }
      dots = dots.filter((d) => d.at !== 'done');
    },
    status: () => { const w = dots.filter((d) => d.at === 'ask').length; return `${count(routed)} returns placed, ${count(again)} sent again after a failure, ${w ? `${w} waiting` : '0 lost'}`; },
    draw(v) {
      G = lay(v); const { e, mid, bar, x, y, row } = G;
      v.trace(G.into);
      G.out.forEach((f, i) => v.trace(f, 0, 1, cs[i].down > 0 ? 'rgba(125, 137, 148, .1)' : FAINT));
      for (const d of dots) {
        const c = d.at === 'out' && d.p > 0.62 ? CYAN : d.at === 'back' ? GOLD : BLUE;
        if (d.at === 'in') v.comet((p) => { const [a, b] = G.into(p); return [a, b + d.off * (1 - p)]; }, d.p, c, { tail: 0.12 });
        else if (d.at !== 'ask') v.comet(G.out[d.i], d.p, c, { tail: d.at === 'back' ? -0.08 : 0.13 });
      }
      const w = dots.filter((d) => d.at === 'ask').length;
      for (let i = 0; i < Math.min(w, 60); i++) v.dot(e[0] + 8 + (i % 14) * ((e[2] - 16) / 13), e[1] - 12 - Math.floor(i / 14) * 9, BLUE, 6);
      v.mine(...e, v.small ? ['Allocation', 'engine'] : 'Allocation engine');
      v.mine(bar - 5, G.top - 2, 10, v.H - G.top - 6, '');
      v.text('One interface', bar, 16, { color: TEXT, weight: 600, align: 'center' });
      v.text(v.small ? '' : 'Returns', 4, mid - 26, { color: TEXT, weight: 600 });
      cs.forEach((c, i) => {
        const off = c.down > 0, h = Math.min(16, row - 4), W = v.W - x - 2;
        v.plate(x, y(i) - h / 2, W, h, { edge: off ? EDGE : c.flash > 0 ? `rgba(84, 210, 255, ${0.35 + 0.65 * c.flash})` : EDGE, dash: off, fill: off ? null : PLATE, line: 1.25 });
        if (!off) { v.cx.fillStyle = `rgba(40, 116, 255, .42)`; v.cx.fillRect(x + 1, y(i) - h / 2 + 1, (W - 2) * clamp((c.load.length + c.coming) / 8), h - 2); }
        v.text(v.small ? `${i + 1}` : `Carrier ${i + 1}`, x + 7, y(i) + 0.5, { size: 12, color: off ? '#8894A0' : TEXT });
        v.text(off ? 'down' : `$${price(c).toFixed(2)}`, v.W - 9, y(i) + 0.5, { size: 12, color: off ? '#8894A0' : SUB, align: 'right' });
      });
    },
  };
}

// ------------------------------------------------------------
// Amazon Business: every payment scored by a model while it waits
// ------------------------------------------------------------
function fraud() {
  let dots = [], t = 0, owed = 0, line = 0.56, wave = 0, G = null; const seen = [], fire = new Float32Array(8);
  const score = (a, b) => 1 / (1 + Math.exp(-(0.92 * a + 0.8 * b - 1.55)));           // a real two-input logistic model
  const lay = (v) => { const s = v.small, m = s ? [54, v.H * 0.46] : [v.W * 0.27, v.H * 0.46], x0 = s ? v.W * 0.36 : v.W * 0.46, x1 = v.W - 14; return { m, x0, x1, base: v.H - 50, X: (q) => mix(x0, x1, q), r: s ? 40 : 58 }; };
  const rates = () => { let f = 0, c = 0, g = 0, h = 0; for (const s of seen) if (s.bad) { f += 1; c += s.q >= line; } else { g += 1; h += s.q >= line; } return { caught: f ? c / f : 1, held: g ? h / g : 0 }; };
  return {
    label: 'Payments pass a fraud model, land on a scale from safe to fraud, and are held when they score above a line the visitor can move.',
    legend: 'Blue: good payments. Yellow: fraud. Drag the white line. There is far more fraud here than in real life, so you can see it.',
    action: { text: 'Start a new kind of fraud', run() { wave = 9; } },
    control: { type: 'range', text: 'Strictness', min: 5, max: 95, get: () => Math.round((1 - line) * 100), set: (x) => { line = 1 - x / 100; } },
    press(x, y) { this.drag(x, y); }, drag(x) { if (G && x > G.x0 - 20) line = clamp((x - G.x0) / (G.x1 - G.x0), 0.05, 0.95); },
    step(dt) {
      t += dt; wave = Math.max(0, wave - dt); owed += dt * (wave ? 24 : 17);
      while (owed > 1) {
        owed -= 1; const bad = Math.random() < (wave ? 0.42 : 0.14), sly = bad && wave && Math.random() < 0.8;
        const q = bad ? (sly ? score(gauss() * 0.7 + 0.8, gauss() * 0.8 + 0.7) : score(gauss() + 2, gauss() + 1.7)) : score(gauss() * 0.95 - 0.5, gauss() * 0.95 - 0.4);
        dots.push({ p: -rand(0, 0.1), q, bad, off: rand(-60, 60), age: 0, y: null, k: Math.floor(rand(0, 8)) });
      }
      for (let i = 0; i < 8; i++) fire[i] = Math.max(0, fire[i] - dt * 3);
      for (const d of dots) {
        const was = d.p; if (d.p < 2) d.p += dt / (d.p < 1 ? 1.05 : 0.95); else d.age += dt;
        if (was < 1 && d.p >= 1) { for (let i = 0; i < 8; i++) if (Math.random() < 0.45) fire[i] = 1; fire[7] = d.q; seen.push(d); if (seen.length > 500) seen.shift(); }
      }
      dots = dots.filter((d) => d.age < 11);
    },
    status: () => { const r = rates(); return `Fraud caught: ${Math.round(r.caught * 100)}%. Good payments held by mistake: ${(r.held * 100).toFixed(1)}%`; },
    draw(v) {
      G = lay(v); const { m, x0, x1, base, X, r } = G, cx = v.cx, lx = X(line), into = across([0, m[1]], [m[0] - r, m[1]]);
      cx.fillStyle = 'rgba(255, 198, 40, .07)'; cx.fillRect(lx, 34, x1 - lx + 8, base - 34);
      v.trace((p) => [mix(x0, x1 + 8, p), base], 0, 1, EDGE, 1.5, 1);
      const bin = v.small ? 7 : 9, stack = new Map(), top = Math.max(24, (base - 44) / 5.4);
      for (const d of dots) {
        if (d.p < 1) { v.comet((p) => { const [a, b] = into(p); return [a, b + d.off * (1 - ease(clamp(p)))]; }, d.p, d.bad ? GOLD : BLUE, { tail: 0.12 }); continue; }
        const b = Math.round(X(d.q) / bin), n = stack.get(b) || 0; stack.set(b, n + 1); if (n > top) continue;
        const y = base - 7 - n * 5.4, x = b * bin; d.y = d.y === null ? y : mix(d.y, y, 0.16);
        if (d.p < 2) v.comet(across([m[0] + r, m[1]], [x, d.y]), ease(d.p - 1), d.bad ? GOLD : BLUE, { tail: 0.12 });
        else v.dot(x, d.y, d.bad ? GOLD : d.q >= line ? CYAN : BLUE, 6.5, clamp(11 - d.age));
      }
      // the model
      const layers = [[-1, 3], [0, 4], [1, 1]], at = []; layers.forEach(([lx2, n]) => { for (let i = 0; i < n; i++) at.push([m[0] + lx2 * r * 0.62, m[1] + (i - (n - 1) / 2) * r * 0.46, lx2]); });
      v.plate(m[0] - r, m[1] - r - 4, r * 2, r * 2 + 8, { edge: MINE, line: 2 });
      for (const [i, a] of at.entries()) for (const [j, b] of at.entries()) if (b[2] === a[2] + 1) { cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); cx.strokeStyle = `rgba(84, 210, 255, ${0.14 + 0.5 * Math.min(fire[i], fire[j])})`; cx.lineWidth = 1; cx.stroke(); }
      at.forEach((a, i) => { cx.beginPath(); cx.arc(a[0], a[1], v.small ? 4 : 5.5, 0, TAU); cx.fillStyle = `rgba(84, 210, 255, ${0.25 + 0.75 * fire[i]})`; cx.fill(); });
      v.text(v.small ? 'Model' : 'Live ML model', m[0], m[1] - r - 20, { color: TEXT, weight: 600, align: 'center' });
      if (!v.small) v.text('Payments', 4, m[1] - 76, { color: TEXT, weight: 600 });
      // the line
      cx.beginPath(); cx.moveTo(lx, 34); cx.lineTo(lx, base + 8); cx.strokeStyle = TEXT; cx.lineWidth = 2; cx.stroke(); v.plate(lx - 7, base - 4, 14, 20, { fill: TEXT, edge: null });
      const right = x1 - lx, held = right > 120 ? 'Held for review' : right > 46 ? 'Held' : '';
      if (lx - x0 > 40) v.text('Approved', lx - 10, 18, { color: TEXT, weight: 600, align: 'right' }); v.text(held, lx + 10, 18, { color: MINE, weight: 600 });
      v.text('Looks safe', x0, v.H - 20, { size: 13 }); v.text('Looks like fraud', x1 + 6, v.H - 20, { size: 13, align: 'right' });
    },
  };
}

// ------------------------------------------------------------
// Amazon SCOT: each arrival at the port is fanned out to the centers that need it
// ------------------------------------------------------------
function inventory() {
  const N = 10, FULL = 60, cs = [2.4, 5.6, 1.6, 3.4, 6.4, 2, 4.8, 1.2, 4, 2.8].map((rate) => ({ rate, stock: rate * 4.3, spike: 0, short: 0 }));
  let dots = [], t = 0, next = 0.4, missed = 0, need = true, G = null, queue = [], owed = 0;
  const want = (c) => c.rate * (c.spike > 0 ? 3 : 1);
  function ship() {
    const total = cs.reduce((n, c) => n + want(c), 0) * 3.06, coming = cs.map((_, i) => dots.filter((d) => d.i === i).length * 2);
    const gap = cs.map((c, i) => (need ? Math.max(0.2, want(c) * 4.7 - c.stock - coming[i]) : 1)), sum = gap.reduce((a, b) => a + b, 0);
    const give = cs.map((_, i) => Math.round((total * gap[i]) / sum / 2)); queue = give.flatMap((n, i) => Array(n).fill(i)).sort(() => Math.random() - 0.5);
  }
  const lay = (v) => { const top = v.H * 0.5, h = v.H - top - 32, step = (v.W - 8) / N, w = step * 0.62; return { top, h, step, w, a: [v.W / 2, 62], x: (i) => 4 + step * (i + 0.5) }; };
  return {
    label: 'Shipments arrive at a port, and an allocator splits each one across ten fulfillment centers with different demand.',
    legend: 'The tick on each tank is what it needs before the next shipment. Click a tank to triple its demand.',
    action: { text: 'Spike demand somewhere', run() { const calm = cs.filter((c) => c.spike <= 0); if (calm.length) calm[Math.floor(rand(0, calm.length))].spike = 12; } },
    control: { type: 'choice', text: 'Split each shipment', options: ['By need', 'Evenly'], get: () => (need ? 0 : 1), set: (i) => { need = i === 0; missed = 0; } },
    press(x, y) { if (G && y > G.top - 26) { const c = cs[clamp(Math.floor((x - 4) / G.step), 0, N - 1)]; c.spike = c.spike > 0 ? 0 : 12; } },
    step(dt) {
      t += dt; next -= dt; if (next <= 0) { next = 3; ship(); }
      owed += dt * 85; while (owed > 1) { owed -= 1; if (queue.length) dots.push({ i: queue.pop(), p: -0.75, off: rand(-7, 7) }); }
      for (const c of cs) { c.spike = Math.max(0, c.spike - dt); const use = want(c) * dt; if (c.stock >= use) { c.stock -= use; c.short = Math.max(0, c.short - dt); } else { missed += use - c.stock; c.stock = 0; c.short = 0.8; } }
      for (const d of dots) { d.p += dt / 0.95; if (d.p >= 1) cs[d.i].stock = Math.min(FULL, cs[d.i].stock + 2); }
      dots = dots.filter((d) => d.p < 1);
    },
    status: () => `${cs.filter((c) => c.short > 0).length} of ${N} centers are out of stock. Orders missed: ${count(missed)}`,
    draw(v) {
      G = lay(v); const { a, top, h, w, x } = G, cx = v.cx, start = [v.small ? 10 : v.W * 0.1, 62], f = across(start, [a[0], 62]);
      v.trace(f, 0, 1, FAINT, 1.25, 2);
      const legs = cs.map((_, i) => down([a[0], a[1] + 22], [x(i), top - 2])); legs.forEach((l) => v.trace(l));
      for (const d of dots) { if (d.p < 0) v.comet((p) => { const [q, y] = f(p); return [q, y + d.off * (1 - p)]; }, (d.p + 0.75) / 0.75, BLUE, { tail: 0.08 }); else v.comet(legs[d.i], d.p, CYAN, { tail: 0.14 }); }
      cs.forEach((c, i) => {
        const X = x(i) - w / 2, lv = clamp(c.stock / FULL), y = top + h * (1 - lv), out = c.short > 0;
        v.plate(X, top, w, h, { edge: out ? MINE : EDGE, line: out ? 2 : 1.5 });
        const g = cx.createLinearGradient(0, top, 0, top + h); g.addColorStop(0, 'rgba(84, 210, 255, .9)'); g.addColorStop(1, 'rgba(22, 100, 255, .75)'); cx.fillStyle = g; cx.fillRect(X + 2, y, w - 4, Math.max(0, top + h - y - 2));
        const n = top + h * (1 - clamp(want(c) * 3 / FULL)); cx.fillStyle = TEXT; cx.fillRect(X - 4, n - 1, w + 8, 2);
        v.text(out ? (v.small ? '0' : 'Empty') : String(i + 1), x(i), v.H - 14, { size: 13, weight: out ? 700 : 500, color: out ? MINE : SUB, align: 'center' });
        if (c.spike > 0) { cx.fillStyle = '#0B1118'; cx.fillRect(x(i) - 13, top - 24, 26, 18); v.text('3×', x(i), top - 14, { size: 14, weight: 700, color: TEXT, align: 'center' }); }
      });
      v.mine(a[0] - 66, a[1] - 22, 132, 44, 'Allocation');
      v.text('Port', start[0], 38, { color: TEXT, weight: 600, align: v.small ? 'left' : 'center' });
    },
  };
}

// ------------------------------------------------------------
// Amazon Transportation: a flood of package signals becomes predictions, and nothing is dropped
// ------------------------------------------------------------
function delay() {
  const CAP = 140, ROOM = 2600, WORKERS = 6; let dots = [], fall = [], q = 0, t = 0, owed = 0, work = 0, read = 0, lost = 0, flood = 0, found = 0, held = true, cells = [], lit = new Float32Array(WORKERS), G = null;
  const lay = (v) => {
    const s = v.small, mid = v.H / 2 + 6, qx = s ? v.W * 0.16 : v.W * 0.17, qw = s ? v.W * 0.24 : v.W * 0.2, wx = s ? v.W * 0.52 : v.W * 0.5, gx = s ? v.W * 0.62 : v.W * 0.62, c = s ? 13 : 17;
    const cols = Math.floor((v.W - gx - 2) / c), rows = Math.floor((v.H - 48) / c); if (cells.length !== cols * rows) cells = Array.from({ length: cols * rows }, () => ({ on: 0, late: 0 }));
    return { mid, q: [qx, mid - 74, qw, 148], wx, gx, c, cols, rows, wy: (i) => mid + (i - (WORKERS - 1) / 2) * (s ? 30 : 34) };
  };
  return {
    label: 'Package signals fill a queue, workers read them at a steady pace, and packages that will be late light up.',
    legend: 'Each square is a package. Yellow: predicted to be late.',
    action: { text: 'Send ten times the signals', run() { flood = 2.2; } },
    control: { type: 'choice', text: 'Workers read from', options: ['A queue', 'The stream'], get: () => (held ? 0 : 1), set: (i) => { held = i === 0; lost = 0; if (!held) q = Math.min(q, 6); } },
    step(dt) {
      t += dt; const rate = flood > 0 ? 1050 : 105 + 85 * Math.sin(t * 0.7); flood = Math.max(0, flood - dt); owed += dt * rate;
      while (owed > 1) { owed -= 1; dots.push({ p: 0, off: rand(-1, 1), v: rand(0.85, 1.15) }); }
      for (const d of dots) { d.p += (dt / 0.9) * d.v; if (d.p >= 1) { if (held || q < 5) q += 1; else { lost += 1; if (fall.length < 90) fall.push({ x: rand(0, 1), y: d.off, vx: rand(-30, 30), vy: rand(-60, 10), a: 1 }); } } }
      dots = dots.filter((d) => d.p < 1);
      for (const f of fall) { f.vy += 420 * dt; f.a -= dt * 1.1; f.dy = (f.dy || 0) + f.vy * dt; f.dx = (f.dx || 0) + f.vx * dt; } fall = fall.filter((f) => f.a > 0);
      work = Math.min(work + dt * CAP, 12); while (work > 1 && q > 0) { work -= 1; q -= 1; read += 1; if (cells.length) { const c = cells[Math.floor(rand(0, cells.length))]; c.on = 1; c.w = Math.floor(rand(0, WORKERS)); lit[c.w] = 1; if (Math.random() < 0.014) { c.late = 7; found += 1; } } }
      for (const c of cells) { c.on = Math.max(0, c.on - dt * 0.8); c.late = Math.max(0, c.late - dt); } for (let i = 0; i < WORKERS; i++) lit[i] = Math.max(0, lit[i] - dt * 5);
    },
    status: () => `${count(read)} signals read, ${count(q)} waiting, ${count(lost)} lost. ${count(found)} ${found === 1 ? 'package' : 'packages'} flagged as late`,
    draw(v) {
      G = lay(v); const { mid, q: b, wx, gx, c, cols, wy } = G, cx = v.cx;
      for (let i = -4; i <= 4; i++) v.trace(across([0, mid + i * 15], [b[0], mid + i * 13]), 0, 1, 'rgba(125, 137, 148, .16)');
      const busy = dots.length > 220; for (const d of dots) { const f = across([0, mid + d.off * 62], [b[0], mid + d.off * 54]); if (busy) v.dot(...f(d.p), BLUE, 6); else v.comet(f, d.p, BLUE, { tail: 0.14, r: 7 }); }
      for (let i = 0; i < WORKERS; i++) { v.trace(across([b[0] + b[2], mid], [wx - 9, wy(i)])); v.trace(across([wx + 9, wy(i)], [gx - 6, wy(i)]), 0, 1, `rgba(84, 210, 255, ${0.12 + 0.6 * lit[i]})`); }
      v.plate(...b, { edge: held ? MINE : EDGE, dash: !held, fill: held ? PLATE : null, line: 2 });
      if (held) { const s = v.small ? 6 : 7, n = Math.floor((b[2] - 8) / s), r = Math.floor((b[3] - 8) / s), full = Math.min(n * r, Math.ceil((q / ROOM) * n * r)); for (let i = 0; i < full; i++) { cx.fillStyle = i > full - n ? 'rgba(84, 210, 255, .95)' : 'rgba(40, 116, 255, .8)'; cx.fillRect(b[0] + 5 + (i % n) * s, b[1] + b[3] - 4 - s * (Math.floor(i / n) + 1), s - 1.5, s - 1.5); } }
      for (const f of fall) v.dot(b[0] + f.x * b[2] + (f.dx || 0), mid + f.y * 54 + (f.dy || 0), GOLD, 7, f.a);
      v.text(held ? 'Queue' : 'No queue', b[0] + b[2] / 2, b[1] - 16, { color: TEXT, weight: 600, align: 'center' });
      for (let i = 0; i < WORKERS; i++) { cx.beginPath(); cx.arc(wx, wy(i), 9, 0, TAU); cx.fillStyle = PLATE; cx.fill(); cx.strokeStyle = MINE; cx.lineWidth = 2; cx.stroke(); if (lit[i] > 0) v.dot(wx, wy(i), CYAN, 13, lit[i]); }
      v.text('Workers', wx, wy(0) - 24, { color: TEXT, weight: 600, align: 'center' }); if (!v.small) v.text('Signals', 4, b[1] - 16, { color: TEXT, weight: 600 });
      cells.forEach((k, i) => { const x = gx + (i % cols) * c, y = 38 + Math.floor(i / cols) * c; cx.fillStyle = k.late > 0 ? `rgba(255, 198, 40, ${0.35 + 0.65 * clamp(k.late)})` : `rgba(${mix(30, 84, k.on)}, ${mix(44, 190, k.on)}, ${mix(58, 255, k.on)}, ${0.75 + 0.25 * k.on})`; cx.fillRect(x, y, c - 3, c - 3); });
      v.text('Packages', gx, b[1] - 16 < 26 ? b[1] - 16 : 20, { color: TEXT, weight: 600 });
    },
  };
}

// ------------------------------------------------------------
// the roles on the left pick the system on the right
// ------------------------------------------------------------
const MAKE = { 'case-logistics': carriers, 'case-fraud': fraud, 'case-inventory': inventory, 'case-delay': delay };
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

export function initSystems(root) {
  const cases = [...root.querySelectorAll('.paper-case')], runs = new Map();
  let now = null, seen = false, last = 0, raf = 0;
  for (const c of cases) {
    const sim = MAKE[c.id](), box = el('div', 'sys'), canvas = el('canvas'), bar = el('div', 'sys-bar'), say = el('p', 'sys-say'), v = createView(canvas);
    canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `Simulation. ${sim.label}`);
    const run = { sim, v, say, sync: () => {} };
    const go = el('button', 'btn sys-go', sim.action.text); go.type = 'button'; go.addEventListener('click', () => { sim.action.run(); poked(run); });
    bar.append(go);
    if (sim.control?.type === 'range') {
      const l = el('label', 'sys-range'), i = el('input'); i.type = 'range'; i.min = sim.control.min; i.max = sim.control.max; i.value = sim.control.get();
      i.addEventListener('input', () => { sim.control.set(Number(i.value)); poked(run); }); run.sync = () => { if (document.activeElement !== i || Math.abs(sim.control.get() - i.value) > 1) i.value = sim.control.get(); };
      l.append(el('span', '', sim.control.text), i); bar.append(l);
    } else if (sim.control) {
      const g = el('div', 'seg'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', sim.control.text); g.append(el('span', 'seg-name', sim.control.text));
      const bs = sim.control.options.map((o, k) => { const b = el('button', '', o); b.type = 'button'; b.addEventListener('click', () => { sim.control.set(k); run.sync(); poked(run); }); g.append(b); return b; });
      run.sync = () => bs.forEach((b, k) => b.setAttribute('aria-pressed', String(k === sim.control.get()))); run.sync(); bar.append(g);
    }
    bar.append(say); box.append(canvas, bar, el('p', 'sys-legend', sim.legend)); c.prepend(box);
    const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    canvas.addEventListener('pointerdown', (e) => { sim.press?.(...at(e)); if (sim.drag && e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId); run.sync(); poked(run); });
    canvas.addEventListener('pointermove', (e) => { if (sim.drag && e.buttons) { sim.drag(...at(e)); run.sync(); poked(run); } });
    runs.set(c, run);
    for (let i = 0; i < 900; i++) sim.step(1 / 30);                    // already under way when it is first seen
  }
  const paint = (r) => { if (r.v.fit()) { r.sim.draw(r.v); const s = r.sim.status(); if (r.say.textContent !== s) r.say.textContent = s; } };
  // with reduced motion nothing plays: a press moves the system a few seconds on and shows the result
  function poked(r) { if (!reduced) return; for (let i = 0; i < 60; i++) r.sim.step(1 / 30); paint(r); }
  let told = 0;
  function tick(time) {
    raf = 0; if (!seen || !now || document.hidden) return;
    const r = runs.get(now), dt = Math.min(0.05, (time - last) / 1000 || 0.016); last = time;
    r.sim.step(dt);
    if (r.v.fit()) { r.sim.draw(r.v); if (time - told > 180) { told = time; const s = r.sim.status(); if (r.say.textContent !== s) r.say.textContent = s; r.sync(); } }
    raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (reduced) { if (now) paint(runs.get(now)); } else if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (seen) wake(); }).observe(root);
  document.addEventListener('visibilitychange', wake); addEventListener('resize', () => { if (reduced) wake(); });
  document.fonts?.ready.then(wake);
  return { show(c) { now = c; told = 0; wake(); } };
}
