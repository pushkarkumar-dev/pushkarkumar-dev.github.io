/* The living diagram: boxes, cables and light on one canvas. Used by the front page (quiet) and by every article. */
import { curve, at } from './geom.js';
import { createSim } from './sim.js';
import { machine, TALL } from './machines.js';

const INK = '#15202B', YELLOW = '#FFC628', ASK = [124, 188, 255], BACK = [226, 238, 248], SIDE = [96, 214, 200], FAIL = [255, 122, 102];
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, lerp = (a, b, t) => a + (b - a) * t, ease = (t) => (t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FONT = "Archivo, system-ui, sans-serif";
function dot(c) { const s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, rgba(c.map((v) => Math.round(v + (255 - v) * .55)), 1)); r.addColorStop(.2, rgba(c, .9)); r.addColorStop(.45, rgba(c, .28)); r.addColorStop(1, rgba(c, 0)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return s; }

export function createStage(canvas, { calm = false, quiet = false, onpick = null, onlayout = null } = {}) {
  const g = canvas.getContext('2d'), glow = { ask: dot(ASK), back: dot(BACK), side: dot(SIDE), fail: dot(FAIL), you: dot([255, 198, 40]) };
  let W = 0, H = 0, D = 1, rem = 1, design = null, sim = null, boxes = new Map(), gone = [], cables = [], wires = new Map(), packets = [], bursts = [], time = 0, raf = 0, last = 0, on = false, fresh = 0;
  let turned = false, CW = 170, CH = 150, view = { x: 0, y: 0, k: 1 }, cam = null, mode = 'run', walk = null, chosen = null, hover = null, spawn = 0, dirty = true, focus = false, marks = null;

  /* ---------- where everything stands ---------- */
  const span = () => { let c = 0, r = 0; for (const id in design.nodes) { c = Math.max(c, design.nodes[id].at[0]); r = Math.max(r, design.nodes[id].at[1]); } return [c, r]; };
  const place = (p) => (turned ? [p[1] * CW, p[0] * CH] : [p[0] * CW, p[1] * CH]);
  let TOPPAD = 84, LOWPAD = 80, SIDEPAD = 75;
  function layout() {
    if (!design || !W) return; const [c, r] = span(); turned = W / H < .95 && c > r; const nx = turned ? r : c, ny = turned ? c : r;
    const slim = turned && W < 520, base = slim ? 108 : 150; SIDEPAD = slim ? 58 : 83; CW = base; CH = 146; TOPPAD = 84; LOWPAD = 80;
    /* cables that swing above the first row or below the last one need their own room */
    let hi = 0, lo = ny; for (const [a, b, o] of design.links) { const c = curve(design.nodes[a].at, design.nodes[b].at, o?.bend); for (let t = 0; t <= 1; t += .1) { const y = at(c, t)[turned ? 0 : 1]; hi = Math.min(hi, y); lo = Math.max(lo, y); } }
    const need = (w, h) => { TOPPAD = Math.max(84, 16 - hi * h); LOWPAD = Math.max(80, 16 + (lo - ny) * h); return [nx * w + SIDEPAD * 2, ny * h + TOPPAD + LOWPAD]; };
    let [w, h] = need(CW, CH); const most = 1.55 * rem; if (W / H > w / h) CW = clamp((h * W / H - SIDEPAD * 2) / Math.max(1, nx), base, turned ? 190 : 250); else CH = clamp((w * H / W - TOPPAD - LOWPAD) / Math.max(1, ny), 146, 210);
    [w, h] = need(CW, CH); let k = Math.min(W / w, H / h, most); focus = k < .7 && !quiet; view = { x: (W - w * k) / 2 + SIDEPAD * k, y: (H - h * k) / 2 + TOPPAD * k, k };
    for (const [id, b] of boxes) { const [x, y] = place(design.nodes[id].at); b.tx = x; b.ty = y; if (b.new || calm) { b.x = x; b.y = y; b.new = false; } }
    cables = design.links.map(([a, b, o]) => ({ a, b, bend: o?.bend })); wires = new Map(cables.map((q) => { wire(q, false); return [q.a + '>' + q.b, q]; }));
    aim(true); dirty = true; if (onlayout) onlayout();
  }
  function wire(q, live) {
    const A = design.nodes[q.a].at, B = design.nodes[q.b].at, c = curve(A, B, q.bend).map((p) => (turned ? [p[1], p[0]] : p)).map((p) => [p[0] * CW, p[1] * CH]);
    if (live) { const a = boxes.get(q.a), b = boxes.get(q.b), dx = [a.x - a.tx, a.y - a.ty], dy = [b.x - b.tx, b.y - b.ty]; c.forEach((p, i) => { p[0] += lerp(dx[0], dy[0], i / 3); p[1] += lerp(dx[1], dy[1], i / 3); }); }
    q.c = c; q.len = 0; let p = c[0]; for (let i = 1; i <= 12; i++) { const n = at(c, i / 12); q.len += Math.hypot(n[0] - p[0], n[1] - p[1]); p = n; }
  }
  const between = (a, b) => { let q = wires.get(a + '>' + b); if (q) return [q, 1]; q = wires.get(b + '>' + a); if (q) return [q, -1]; return null; };
  /* the way back when the next step starts somewhere else */
  function route(a, b) { const seen = new Map([[a, null]]), l = [a]; while (l.length) { const n = l.shift(); if (n === b) break; for (const q of cables) for (const [x, y] of [[q.a, q.b], [q.b, q.a]]) if (x === n && !seen.has(y)) { seen.set(y, n); l.push(y); } } if (!seen.has(b)) return []; const out = []; let n = b; while (n !== a) { out.unshift([seen.get(n), n]); n = seen.get(n); } return out; }

  /* on a small screen the camera goes along with the request, so the words stay readable */
  function aim(now) {
    let to = view; if (focus && design) { let k = Math.max(view.k, .84); const ids = marks ? [chosen, ...marks] : mode === 'walk' && walk ? [walk.from, walk.to] : chosen ? [chosen] : null;
      if (marks) { const p = ids.map((id) => boxes.get(id)), wide = Math.max(...p.map((b) => b.tx)) - Math.min(...p.map((b) => b.tx)), high = Math.max(...p.map((b) => b.ty)) - Math.min(...p.map((b) => b.ty)); k = clamp(Math.min(W / (wide + 132), H / (high + 160)), view.k, k); }
      if (ids) { const p = ids.map((id) => boxes.get(id)).filter(Boolean), cx = p.reduce((s, b) => s + b.tx, 0) / p.length, cy = p.reduce((s, b) => s + b.ty, 0) / p.length, [c, r] = span(), nx = turned ? r : c, ny = turned ? c : r, lim = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : clamp(v, lo, hi)); to = { k, x: lim(W / 2 - cx * k, W - (nx * CW + 72) * k, 72 * k), y: lim(H / 2 - cy * k, H - (ny * CH + LOWPAD) * k, TOPPAD * k) }; } }
    cam = now || calm || !cam ? { ...to } : cam; cam.to = to;
  }

  /* ---------- light that moves ---------- */
  const flowSteps = (f) => sim.flows[f].steps;
  function send(f, i, from, kind, wait = 0) { packets.push({ f, i, node: from, legs: null, leg: 0, t: 0, kind, wait, v: .85 + Math.random() * .3, dy: (Math.random() - .5) * 7, start: from }); }
  function goTo(p, legs, kind, then) { p.legs = legs.filter(([a, b]) => between(a, b)); p.leg = 0; p.t = 0; p.kind = kind; p.then = then; if (!p.legs.length) { p.legs = null; then(p); } }
  const end = (p) => { p.dead = true; };
  function burst(id, kind) { const b = boxes.get(id); if (b) bursts.push({ x: b.x, y: b.y - 14, t: 0, kind }); }
  function answer(p) { goTo(p, route(p.node, p.start), 'back', end); }
  function next(p) {                                    // what does this request do now?
    const st = flowSteps(p.f); while (p.i < st.length) {
      const s = st[p.i];
      if (s.later && p.kind !== 'side') { if (s.a === p.node || !p.i || !st[p.i - 1].later) send(p.f, p.i, s.a, 'side', .05); p.i++; continue; }
      if (p.kind === 'side' && (!s.later || s.a !== p.node)) return end(p);
      if (p.kind === 'side' && s.held !== null) { const c = sim.nodes.get(s.b); if (!sim.alive(c) || Math.random() > 1 / Math.max(1, c.util)) return end(p); }
      if (!between(s.a, s.b)) { p.i = st.length; break; }
      const legs = p.node === s.a ? [] : route(p.node, s.a), kind = p.kind === 'side' ? 'side' : s.back ? 'back' : 'ask';
      const forth = () => goTo(p, [[s.a, s.b]], kind, (q) => { p.node = s.b; p.i++; arrive(q, s); });
      if (legs.length) return goTo(p, legs, 'back', () => { p.node = s.a; forth(); }); return forth();
    }
    if (p.kind === 'side' || p.kind === 'back') return end(p); return design.nodes[p.start].k === 'people' ? answer(p) : end(p);
  }
  function arrive(p, s) {
    const b = boxes.get(s.b), n = sim.nodes.get(s.b); if (s.back) { p.wait = .02; return next(p); }
    if (!sim.alive(n)) { if (s.stop || s.skip) { burst(s.b, 'fail'); p.wait = .3; return next(p); } burst(s.b, 'fail'); return end(p); }
    b.pulse = 1; if (Math.random() > n.serve + .02 && !s.later) { burst(s.b, 'fail'); return end(p); }
    p.wait = .06 + Math.min(1.1, .05 / Math.max(.04, 1 - Math.min(.97, n.util)));
    if (s.stop && Math.random() < s.stop) return answer(p); next(p);
  }
  function traffic(dt) {
    const rate = (quiet ? 5 : 3.5) + 6.5 * Math.log2(1 + sim.traffic * 1.4); spawn += dt * rate; while (spawn > 1 && packets.length < 170) {
      spawn--; const w = sim.flows.map((f) => Math.sqrt(f.share) + .08), t = w.reduce((a, b) => a + b, 0); let r = Math.random() * t, f = 0; while ((r -= w[f]) > 0 && f < w.length - 1) f++;
      const s = flowSteps(f)[0].a, n = sim.nodes.get(s); if (n.off) { burst(s, 'fail'); continue; } send(f, 0, s, 'ask', Math.random() * .25); if (boxes.get(s)) boxes.get(s).pulse = Math.max(boxes.get(s).pulse, .5);
    } if (spawn > 2) spawn = 0;
  }
  function move(p, dt) {
    if (p.wait > 0) { p.wait -= dt; return; } if (!p.legs) { next(p); return; } const [a, b] = p.legs[p.leg], w = between(a, b); if (!w) return end(p);
    p.t += dt * p.v * (p.kind === 'back' ? 460 : p.kind === 'side' ? 250 : 330) / Math.max(90, w[0].len); if (p.t >= 1) { p.t = 0; p.leg++; if (p.leg >= p.legs.length) { const then = p.then; p.legs = null; then(p); } }
  }
  const spot = (p, t) => { const [a, b] = p.legs[p.leg], w = between(a, b); return at(w[0].c, w[1] > 0 ? t : 1 - t); };

  /* ---------- following one request ---------- */
  function follow(f, i, instant) {
    const st = flowSteps(f); mode = 'walk'; const s = st[i], prev = i ? st[i - 1].b : s.a, direct = between(s.a, s.b); const pre = prev === s.a ? [] : route(prev, s.a), legs = direct ? [[s.a, s.b]] : route(s.a, s.b);
    walk = { f, i, from: s.a, to: s.b, pre, legs, t: instant || calm ? 1 : 0, back: s.back || !direct, side: s.later, trail: st.slice(0, i + 1), len: 0 }; walk.all = [...pre.map((l) => [l, 1]), ...legs.map((l) => [l, 0])];
    walk.len = walk.all.reduce((q, [l, quick]) => q + (between(...l)?.[0].len || 100) * (quick ? .4 : 1), 0); aim(instant); dirty = true;
  }
  function walkSpot() { let d = ease(clamp(walk.t, 0, 1)) * walk.len; for (const [l, quick] of walk.all) { const w = between(...l); if (!w) continue; const n = w[0].len * (quick ? .4 : 1); if (d <= n + .01) { const t = clamp(d / n, 0, 1); return [at(w[0].c, w[1] > 0 ? t : 1 - t), l, w, t]; } d -= n; } const [l] = walk.all.at(-1) || [], w = l && between(...l); return w ? [at(w[0].c, w[1] > 0 ? 1 : 0), l, w, 1] : null; }

  /* ---------- drawing ---------- */
  function text(t, x, y, size, weight, color, max) { g.font = `${weight} ${size}px ${FONT}`; const w = g.measureText(t).width; if (w > max) { g.font = `${weight} ${size * max / w}px ${FONT}`; } g.fillStyle = color; g.fillText(t, x, y); return Math.min(w, max); }
  function light(img, x, y, r, a) { g.globalAlpha = a; g.drawImage(img, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; }
  function draw() {
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); if (!design) return; g.setTransform(D * cam.k, 0, 0, D * cam.k, D * cam.x, D * cam.y);
    const inWalk = mode === 'walk' && walk, part = inWalk ? new Set(sim.flows[walk.f].steps.flatMap((s) => [s.a, s.b])) : null, done = inWalk ? new Set(walk.trail.map((s) => s.a + '>' + s.b)) : null, show = clamp(fresh * 1.6 - .35, 0, 1);
    /* floor */
    if (!quiet) { g.fillStyle = 'rgba(130,160,190,.13)'; const x0 = -cam.x / cam.k, y0 = -cam.y / cam.k, x1 = x0 + W / cam.k, y1 = y0 + H / cam.k; for (let y = Math.floor(y0 / 34) * 34; y < y1; y += 34) for (let x = Math.floor(x0 / 34) * 34; x < x1; x += 34) g.fillRect(x, y, 1.2, 1.2); }
    /* cables */
    g.lineCap = 'round'; const line = (c) => { g.beginPath(); g.moveTo(...c[0]); g.bezierCurveTo(...c[1], ...c[2], ...c[3]); g.stroke(); };
    for (const q of cables) {
      const a = sim.nodes.get(q.a), b = sim.nodes.get(q.b), dead = !sim.alive(a) || !sim.alive(b), mine = !part || (done.has(q.a + '>' + q.b) || done.has(q.b + '>' + q.a)), dim = part && !(part.has(q.a) && part.has(q.b)); g.globalAlpha = show * (dim ? .35 : 1);
      g.lineWidth = 8; g.strokeStyle = 'rgba(5,10,15,.9)'; line(q.c); g.lineWidth = 4; g.strokeStyle = dead ? '#2B3138' : '#263A4D'; line(q.c); g.lineWidth = 1.3; g.strokeStyle = dead ? 'rgba(255,122,102,.4)' : inWalk && mine ? 'rgba(255,198,40,.55)' : 'rgba(140,180,220,.42)'; if (dead) g.setLineDash([5, 6]); line(q.c); g.setLineDash([]);
      const up = Math.abs(q.c[3][0] - q.c[0][0]) < 12, mid = !up ? .5 : q.c[3][1] > q.c[0][1] ? .55 : .42, m = at(q.c, mid), n = at(q.c, mid + .03), d = Math.atan2(n[1] - m[1], n[0] - m[0]); g.save(); g.translate(m[0], m[1]); g.rotate(d); g.beginPath(); g.moveTo(-3.5, -5); g.lineTo(4, 0); g.lineTo(-3.5, 5); g.closePath(); g.fillStyle = dead ? '#5A4744' : inWalk && mine ? YELLOW : '#7E9BB8'; g.fill(); g.restore();
    } g.globalAlpha = 1;
    /* requests */
    g.globalCompositeOperation = 'lighter'; const faint = inWalk ? .3 : 1; for (const p of packets) { if (!p.legs || p.wait > 0) continue; const img = glow[p.kind === 'side' ? 'side' : p.kind === 'back' ? 'back' : 'ask'], r = p.kind === 'ask' ? 9 : 7; for (let i = 0; i < 4; i++) { const t = p.t - i * .035; if (t < 0) break; const [x, y] = spot(p, t); light(img, x, y + p.dy * .45, r * (1 - i * .16), faint * show * (.95 - i * .24)); } } g.globalCompositeOperation = 'source-over';
    g.globalCompositeOperation = 'lighter'; for (const b of bursts) { const t = b.t; light(glow[b.kind], b.x, b.y - t * 10, 26 + t * 26, (1 - t) * .8 * show); } g.globalCompositeOperation = 'source-over';
    /* boxes, back to front */
    const list = [...[...boxes].map(([id, b]) => [id, b, design.nodes[id], sim.nodes.get(id)]), ...gone.map((b) => [null, b, b.d, null])].sort((p, q) => p[1].y - q[1].y);
    for (const [id, b, d, n] of list) {
      const out = part && id && !part.has(id) && !marks?.includes(id), al = b.a * (out ? .34 : 1); if (al < .01) continue; g.globalAlpha = al; const off = n && n.off, up = !n || sim.alive(n), u = n ? n.util : 0, hot = up ? clamp((u - .95) * 2.2, 0, 1) : 0, busy = up ? clamp(u * 1.3, 0, 1) : 0, x = b.x, y = b.y, now = inWalk && id === (walk.t >= .98 ? walk.to : null), sel = id && (id === chosen || id === hover);
      const pad = g.createRadialGradient(x, y, 4, x, y, 60); pad.addColorStop(0, 'rgba(6,11,17,.85)'); pad.addColorStop(1, 'rgba(6,11,17,0)'); g.save(); g.translate(x, y); g.scale(1, .5); g.translate(-x, -y); g.fillStyle = pad; g.beginPath(); g.arc(x, y, 60, 0, 7); g.fill(); g.restore();
      if (id && d.k !== 'people') { g.lineWidth = 3; g.strokeStyle = 'rgba(120,150,180,.2)'; g.beginPath(); g.ellipse(x, y, 47, 23.5, 0, 0, 7); g.stroke(); if (up && mode === 'run' && u > .01) { g.lineWidth = 3.4; g.strokeStyle = hot > .02 ? rgba(FAIL, .75 + .25 * Math.sin(time * 8)) : rgba(ASK, .9); g.beginPath(); g.ellipse(x, y, 47, 23.5, 0, Math.PI / 2, Math.PI / 2 + Math.PI * 2 * clamp(u, 0, 1)); g.stroke(); } }
      if (now || sel) { g.lineWidth = 3.4; g.strokeStyle = YELLOW; g.beginPath(); g.ellipse(x, y, 54, 27, 0, 0, 7); g.stroke(); }
      const copies = n ? Math.min(3, n.copies) : 0, s = { t: time + b.seed, act: mode === 'run' ? busy : .25, pulse: b.pulse, off: off && !up, hot, fill: b.fill }; for (let i = copies; i >= 0; i--) { g.globalAlpha = al * (i ? .75 : 1); machine(g, d.k, x - i * 17, y - i * 8.5, s); } g.globalAlpha = al;
      /* words: on a dark plate, or ink on yellow for the box the request is in */
      const small = cam.k < .74, ns = clamp(12.4 / cam.k, 15, 17.5), ss = clamp(10.3 / cam.k, 12.2, 14), ty = y + 46, max = turned ? CW - 6 : Math.min(CW + 6, SIDEPAD * 2 - 8); g.textAlign = 'center'; g.font = `700 ${ns}px ${FONT}`; const tw = Math.min(max, g.measureText(d.t).width), plate = (w, yy, h, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x - w / 2, yy, w, h, 4); g.fill(); };
      g.font = `500 ${ss}px ${FONT}`; const sw = small ? 0 : Math.min(max, g.measureText(d.sub).width); plate(Math.max(tw, sw) + 12, ty - 16, small ? 23 : 39, now ? YELLOW : 'rgba(9,15,22,.8)'); text(d.t, x, ty, ns, 700, now ? INK : '#F1F4F6', max); if (!small) text(d.sub, x, ty + 16, ss, 500, now ? INK : '#A9B7C4', max);
      if (off) { const t = up ? 'Spare is on' : 'Off'; g.font = `700 12.5px ${FONT}`; const w = g.measureText(t).width + 14; g.fillStyle = up ? '#CFE6FF' : '#FFB4A2'; g.beginPath(); g.roundRect(x - w / 2, y - 30, w, 20, 4); g.fill(); text(t, x, y - 15.6, 12.5, 700, INK, 99); }
      else if (n && n.copies) { const t = n.copies === 1 ? '+1 copy' : `+${n.copies} copies`; g.font = `700 12.5px ${FONT}`; const w = g.measureText(t).width + 12; g.fillStyle = '#CFE6FF'; g.beginPath(); g.roundRect(x + 20, y - TALL[d.k] - 4, w, 19, 4); g.fill(); text(t, x + 20 + w / 2, y - TALL[d.k] + 9.6, 12.5, 700, INK, 99); }
      if (hot > .1 && !off) { const t = u < 1.15 ? 'Full' : `${u < 9.95 ? Math.round(u * 10) / 10 : Math.round(u)}× its limit`; g.font = `700 12.5px ${FONT}`; const w = g.measureText(t).width + 14; g.fillStyle = '#FFB4A2'; g.beginPath(); g.roundRect(x - w / 2, y - TALL[d.k] + 2, w, 19, 4); g.fill(); text(t, x, y - TALL[d.k] + 15.6, 12.5, 700, INK, 99); }
    } g.globalAlpha = 1;
    if (marks) { g.textAlign = 'center'; const r = clamp(13 / cam.k, 13, 24); marks.forEach((id, i) => { const b = boxes.get(id), d = design.nodes[id], y = b.y - TALL[d.k] - 6; g.fillStyle = '#ECEEEF'; g.strokeStyle = 'rgba(6,11,17,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(b.x, y, r, 0, 7); g.fill(); g.stroke(); text(String(i + 1), b.x, y + r * .36, r * 1.12, 750, INK, 99); }); }
    g.textAlign = 'left';
    /* the request you follow */
    if (inWalk) { const w = walkSpot(); if (w) { const [[x, y], l, q, t] = w; if (walk.t < 1) { g.lineWidth = 4; g.strokeStyle = YELLOW; const back = q[1] < 0; g.beginPath(); for (let i = 0; i <= 20; i++) { const p = at(q[0].c, back ? 1 - t * i / 20 : t * i / 20); i ? g.lineTo(...p) : g.moveTo(...p); } g.stroke(); g.globalCompositeOperation = 'lighter'; light(glow.you, x, y, 30, 1); light(walk.back ? glow.back : glow.you, x, y, 16, 1); g.globalCompositeOperation = 'source-over'; } } }
  }

  function tick(t) {
    raf = requestAnimationFrame(tick); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if (!on || !design) return;
    let moving = !calm; time += calm ? 0 : dt; fresh = calm ? 1 : Math.min(1, fresh + dt / 1.1);
    sim.step(dt); const e = 1 - Math.exp(-dt * 6); let shift = false;
    for (const [id, b] of boxes) { if (Math.abs(b.x - b.tx) + Math.abs(b.y - b.ty) > .2) { b.x = lerp(b.x, b.tx, e * .8); b.y = lerp(b.y, b.ty, e * .8); shift = true; } else { b.x = b.tx; b.y = b.ty; } b.a = lerp(b.a, 1, e); b.pulse *= Math.exp(-dt * 3.2); if (design.nodes[id].k === 'queue') { let h = 0; for (const f of sim.flows) for (const s of f.steps) if (s.a === id && s.held) h += s.held / Math.max(f.share, .02); b.fill = lerp(b.fill, 1 - Math.exp(-h * .45), e); if (b.fill > .01) moving = true; } }
    gone = gone.filter((b) => (b.a *= Math.exp(-dt * 7)) > .02); if (shift) for (const q of cables) wire(q, true); else if (shift !== wasShift) for (const q of cables) wire(q, false); wasShift = shift;
    if (cam.to) { const c = 1 - Math.exp(-dt * 4.5); for (const k of ['x', 'y', 'k']) cam[k] = lerp(cam[k], cam.to[k], c); }
    if (!calm) { traffic(dt); for (const p of packets) move(p, dt); packets = packets.filter((p) => !p.dead); } for (const b of bursts) b.t += dt * 1.6; bursts = bursts.filter((b) => b.t < 1);
    if (walk && walk.t < 1) { const was = walk.t; walk.t = Math.min(1, walk.t + dt * 330 / Math.max(150, walk.len)); if (walk.t >= 1 && was < 1) { const b = boxes.get(walk.to); if (b) b.pulse = 1; } }
    if (moving || dirty || shift || calm) { draw(); dirty = false; }
  }
  let wasShift = false;

  function resize() { const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return; W = r.width; H = r.height; D = Math.min(2, devicePixelRatio || 1); rem = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16; canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); layout(); if (design && !on) draw(); }
  function show(d, { instant = false } = {}) {
    const old = design, was = boxes; design = d; sim = createSim(d); sim.settle(4); boxes = new Map(); packets = []; bursts = []; walk = null; chosen = hover = null; mode = 'run'; const left = old ? [...was].map(([id, b]) => ({ ...b, d: old.nodes[id] })) : [];
    let seed = 0; for (const id in d.nodes) { const i = instant ? -1 : left.findIndex((b) => b.d.k === d.nodes[id].k), b = i >= 0 ? left.splice(i, 1)[0] : null; boxes.set(id, { x: b ? b.x : 0, y: b ? b.y : 0, new: !b, a: b ? b.a : instant || calm ? 1 : 0, pulse: 0, fill: 0, seed: seed++ * 1.7 }); }
    gone = instant || calm ? [] : left; fresh = instant || calm ? 1 : 0; if (!W) resize(); else layout(); if (!on) draw();
  }
  function hit(e) { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left - cam.x) / cam.k, y = (e.clientY - r.top - cam.y) / cam.k; let best = null, bd = 1e9; for (const [id, b] of boxes) if (Math.abs(x - b.x) < 64 && y > b.y - 66 && y < b.y + 62) { const d = Math.hypot(x - b.x, y - b.y); if (d < bd) { bd = d; best = id; } } return best; }
  const over = (e) => { if (!design || quiet) return; const id = hit(e); if (id !== hover) { hover = id; canvas.style.cursor = id ? 'pointer' : ''; dirty = true; } }, leave = () => { hover = null; dirty = true; }, click = (e) => { if (design && onpick) onpick(hit(e)); };
  if (!quiet) { canvas.addEventListener('pointermove', over); canvas.addEventListener('pointerleave', leave); canvas.addEventListener('click', click); }
  const eye = new ResizeObserver(resize); eye.observe(canvas); const seen = new IntersectionObserver((l) => { vis = l.at(-1).isIntersecting; on = vis && want; }, { rootMargin: '40px' }); let vis = true, want = false; seen.observe(canvas);

  return {
    show, resize, follow, start() { want = true; on = vis; if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }, stop() { want = on = false; },
    run() { mode = 'run'; walk = null; aim(); dirty = true; }, choose(id) { chosen = id; aim(); dirty = true; },
    /* numbers 1, 2, 3 on the boxes that could come next after `from` */
    ask(from, ids) { marks = ids; chosen = from; aim(); dirty = true; },
    clear() { packets = []; bursts = []; },
    destroy() { cancelAnimationFrame(raf); raf = 0; eye.disconnect(); seen.disconnect(); canvas.removeEventListener('pointermove', over); canvas.removeEventListener('pointerleave', leave); canvas.removeEventListener('click', click); },
    get sim() { return sim; }, get walkDone() { return !walk || walk.t >= 1; }, get turned() { return turned; },
    /* where a box is on the canvas, in CSS pixels */
    spot(id) { const b = boxes.get(id); return b ? { x: b.tx * cam.to.k + cam.to.x, y: b.ty * cam.to.k + cam.to.y, k: cam.to.k } : null; },
  };
}
