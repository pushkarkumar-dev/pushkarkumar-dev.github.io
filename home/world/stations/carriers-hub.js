// Station 5, "Carrier integrations". Built by Pushkar, so it carries the yellow: one hero, a few thin accents.
//
// The idea: one generic integration interface, many identical ports. A yellow-banded hex core stands
// behind the lane. Fifteen spokes fan out from it to fifteen copies of the same dock socket on an arc
// around the back and sides, and a different vehicle is parked at most of them: the carriers. A feed
// conveyor lifts parcels from the lane into the core. Every few seconds a yellow pulse runs out along
// the spokes one after another.
//
// Local space: footprint 16 x 16 centred on the origin, ground at y = 0, front toward +Z.
export default function build(ctx) {
  const { THREE, M, G } = ctx;
  const group = new THREE.Group();
  const b = new G.Batch(M);          // static parts, merged: one draw call per material

  // --- ground: a slab behind the lane, a low apron in front
  const SL = 0.5;                                    // the dock terrace stands a little above the lane, so the back reads
  b.box('clayDark', 16, SL, 6.2, 0, 0, -4.9);
  b.box('paper', 16, 0.05, 0.1, 0, SL, -1.86);                    // painted edge along the lane
  b.box('clayDark', 16, 0.2, 5.6, 0, 0, 5.0);
  b.box('clayLight', 15, 0.16, 0.18, 0, 0.2, 2.35);                // kerb in front of the lane

  const loc = (cx, cz, ry, lx, lz) => [cx + lx * Math.cos(ry) + lz * Math.sin(ry), cz - lx * Math.sin(ry) + lz * Math.cos(ry)];

  // --- the core: a hex tower with a yellow band, the hero
  const CX = 0, CZ = -3.6, R = 1.55;
  b.cyl('clayDark', 1.75, 0.3, CX, SL, CZ, { seg: 6 });             // plinth
  b.cyl('clayLight', R + 0.1, 1.0, CX, SL + 0.3, CZ, { seg: 6 });
  b.cyl('clay', R, 5.4, CX, SL + 1.3, CZ, { seg: 6 });             // tower, top at TOP
  const TOP = SL + 1.3 + 5.4;
  b.cyl('signal', R + 0.07, 1.0, CX, TOP - 2.35, CZ, { seg: 6 });          // the band
  b.cyl('clayLight', R + 0.2, 0.35, CX, TOP, CZ, { seg: 6 });     // cap
  b.cyl('metal', 0.55, 0.35, CX, TOP + 0.35, CZ, { r2: 0.3, seg: 12 });
  b.cyl('metal', 0.06, 1.5, CX, TOP + 0.7, CZ);                          // mast
  b.box('lamp', 0.14, 0.14, 0.14, CX, TOP + 2.2, CZ);
  const apo = R * Math.cos(Math.PI / 6);
  for (let k = 0; k < 6; k++) {                                     // lit slits on every face
    const th = Math.PI / 6 + k * Math.PI / 3, ry = Math.atan2(-Math.cos(th), Math.sin(th));
    for (const y of [SL + 1.75, SL + 2.85]) {
      const [x, z] = loc(CX, CZ, 0, Math.sin(th) * (apo + 0.02), Math.cos(th) * (apo + 0.02));
      b.box('lamp', 0.05, 0.6, 0.55, x, y, z, ry);
    }
    const [x, z] = loc(CX, CZ, 0, Math.sin(th) * (apo + 0.02), Math.cos(th) * (apo + 0.02));
    b.box('glass', 0.05, 0.8, 0.55, x, TOP - 1.1, z, ry);
  }

  // --- ports: fifteen identical sockets on an arc, spaced evenly along it
  const RX = 6.0, RZ = 3.0, N = 15, T0 = -95 * Math.PI / 180, T1 = 95 * Math.PI / 180;
  const ell = (t) => [CX + RX * Math.sin(t), CZ - RZ * Math.cos(t)];
  const dense = []; let acc = 0;
  for (let i = 0, p = ell(T0); i <= 400; i++) {
    const t = T0 + (T1 - T0) * i / 400, q = ell(t);
    acc += Math.hypot(q[0] - p[0], q[1] - p[1]); dense.push([t, acc]); p = q;
  }
  const ports = [];
  for (let i = 0; i < N; i++) {
    const want = acc * i / (N - 1);
    const t = dense.find(([, a]) => a >= want - 1e-9)[0];
    const [x, z] = ell(t);
    let nx = Math.sin(t) / RX, nz = -Math.cos(t) / RZ; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    ports.push({ x, z, nx, nz, ry: Math.atan2(-nz, nx), t });
  }
  // The socket is one geometry, used fifteen times: two posts, a lintel, a dark door, a lamp.
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
  const frame = G.mergeGeometries([box(0.45, 0.55, 0.16, 0, 0, -0.5), box(0.45, 0.55, 0.16, 0, 0, 0.5), box(0.45, 0.16, 1.16, 0, 0.55, 0)], false);
  const door = box(0.08, 0.6, 0.86, -0.14, 0, 0);
  const lamp = box(0.22, 0.1, 0.56, 0, 0.71, 0);
  for (const p of ports) {
    const at = G.place(p.x, SL, p.z, p.ry);
    b.add('clayLight', frame, at); b.add('clayDark', door, at); b.add('lamp', lamp, at);
  }

  // --- spokes: a pale slab with a thin yellow strip, from the core to every socket
  const spokes = ports.map((p) => {
    const dx = p.x - CX, dz = p.z - CZ, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    const r0 = R + 0.05, r1 = len - 0.2, mid = (r0 + r1) / 2, ry = Math.atan2(-uz, ux);
    b.box('clayLight', r1 - r0, 0.06, 0.5, CX + ux * mid, SL, CZ + uz * mid, ry);
    b.box('signal', r1 - r0, 0.02, 0.08, CX + ux * mid, SL + 0.06, CZ + uz * mid, ry);
    return { ux, uz, r0: r0 + 0.2, r1: r1 - 0.2, ry };
  });

  // --- the carriers: a different vehicle at most sockets, rear to the dock, cab outward
  const free = new Set([2, 8, 12]);
  const tones = ['clayLight', 'metal', 'paper', 'clayLight', 'metal'];
  const wheel = new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10);
  ports.forEach((p, i) => {
    if (free.has(i)) return;
    const side = Math.abs(Math.sin(p.t));
    const kind = ctx.rng();
    const L = side > 0.8 && kind < 0.4 ? 2.4 : kind < 0.6 ? 2.0 : 1.6;        // van, box truck, long truck
    const tone = tones[Math.floor(ctx.rng() * tones.length)], cab = ctx.rng() < 0.5 ? 'clayDark' : 'clay';
    const ox = p.x + p.nx * 0.25, oz = p.z + p.nz * 0.25;                       // rear of the vehicle
    const part = (m, w, h, d, lx, y, lz) => { const [x, z] = loc(ox, oz, p.ry, lx, lz); b.box(m, w, h, d, x, y, z, p.ry); };
    if (L < 1.8) {                                                              // van
      part(tone, L, 0.9, 0.92, L / 2, SL + 0.2, 0);
      part('glass', 0.34, 0.3, 0.94, L - 0.32, SL + 0.82, 0);
      part(tone, 1.0, 0.16, 0.88, 0.6, SL + 1.1, 0);
    } else {                                                                    // truck: cargo box and cab
      part(tone, L - 0.7, 1.25, 0.94, (L - 0.7) / 2, SL + 0.2, 0);
      part(cab, 0.66, 0.8, 0.9, L - 0.33, SL + 0.18, 0);
      part('glass', 0.06, 0.3, 0.8, L - 0.02, SL + 0.62, 0);
      part('clayDark', L - 0.5, 0.1, 0.5, (L - 0.4) / 2, SL + 0.14, 0);          // chassis
    }
    for (const lx of [0.4, L - 0.3]) for (const lz of [-0.47, 0.47]) {
      const [x, z] = loc(ox, oz, p.ry, lx, lz);
      b.add('clayDark', wheel, G.placeR(x, SL + 0.17, z, Math.PI / 2, p.ry, 0));
    }
  });

  // --- feed conveyor: lifts parcels from the lane into the core
  {
    const S = [-4.5, SL + 0.5, -2.25], E = [-1.2, SL + 2.4, -3.0];
    const d = [E[0] - S[0], E[1] - S[1], E[2] - S[2]];
    const h = Math.hypot(d[0], d[2]), len = Math.hypot(h, d[1]);
    const ry = Math.atan2(-d[2], d[0]), pitch = Math.atan2(d[1], h);
    const mid = [(S[0] + E[0]) / 2, (S[1] + E[1]) / 2, (S[2] + E[2]) / 2];
    const tilt = (w, hh, dd, off, up, m) => {
      const [x, z] = loc(mid[0], mid[2], ry, 0, off);
      b.add(m, new THREE.BoxGeometry(w, hh, dd), G.placeR(x, mid[1] + up, z, 0, ry, pitch));
    };
    tilt(len, 0.12, 0.85, 0, 0, 'clayLight');
    tilt(len, 0.2, 0.05, 0.45, 0.14, 'metal'); tilt(len, 0.2, 0.05, -0.45, 0.14, 'metal');
    tilt(len, 0.03, 0.1, 0, 0.08, 'signal');                                    // thin yellow strip
    for (let i = 1; i < 6; i++) tilt(0.06, 0.06, 0.7, 0, 0.1, 'clayDark');      // rollers
    for (const f of [0.15, 0.5, 0.85]) {
      const px = S[0] + d[0] * f, py = S[1] + d[1] * f, pz = S[2] + d[2] * f;
      b.cyl('metal', 0.07, py - 0.1 - SL, px, SL, pz);
    }
    b.box('clayDark', 1.0, 0.2, 1.2, S[0] - 0.4, SL, S[2], ry);                   // intake plate
  }

  // --- lamp masts and low kit in front
  for (const [lx, lz] of [[-7.4, 7.3], [7.4, 7.3], [-7.6, -2.2]]) { b.cyl('metal', 0.07, 5.2, lx, 0.2, lz); b.box('lamp', 0.5, 0.1, 0.24, lx, 5.4, lz); }
  for (let i = 0; i < 4; i++) b.rbox('paper', 0.8, 0.6, 0.5, -6.2 + (i % 2) * 0.9, 0.2, 4.6 + Math.floor(i / 2) * 0.65, 0.05, 0.04);   // roll cages
  b.rbox('clayLight', 1.8, 0.9, 0.9, 5.2, 0.2, 5.0, -0.1, 0.06);                 // dispatcher booth
  b.box('lamp', 1.2, 0.18, 0.04, 5.2, 0.72, 5.47, -0.1);
  b.rbox('clay', 2.0, 0.6, 0.9, -1.0, 0.2, 5.6, 0.05, 0.05);

  b.build(group);

  // --- moving: a pulse runs out along every spoke, one after another; the ring on the core turns
  const pulse = new G.Kit(M);       // the pulse sliders: one instanced part, moved every frame
  pulse.def('pulse', new THREE.BoxGeometry(0.5, 0.16, 0.4), 'signal', { cast: false });
  spokes.forEach(() => pulse.add('pulse', G.place(0, -5, 0)));
  const pm = pulse.build(group).pulse;
  pm.frustumCulled = false;
  const ring = new THREE.Group();
  const rb = new G.Batch(M);
  rb.add('metal', new THREE.TorusGeometry(R + 0.55, 0.06, 6, 36), G.placeR(0, 0, 0, Math.PI / 2, 0, 0));
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; rb.box('metal', 0.5, 0.3, 0.3, Math.sin(a) * (R + 0.55), -0.15, Math.cos(a) * (R + 0.55), a + Math.PI / 2); }
  rb.build(ring);
  ring.position.set(CX, TOP - 0.5, CZ);
  group.add(ring);

  const smooth = (u) => u * u * (3 - 2 * u);
  function update(time) {
    // A wave of pulses goes round the arc: each spoke fires 0.3 s after its neighbour, every 7 s.
    spokes.forEach((s, i) => {
      const u = (((time - i * 0.3) % 7) + 7) % 7 / 1.8;
      if (u >= 1) { pm.setMatrixAt(i, G.place(0, -5, 0)); return; }
      const r = s.r0 + (s.r1 - s.r0) * smooth(u), k = Math.sin(Math.PI * u) * 0.9 + 0.1;
      pm.setMatrixAt(i, G.place(CX + s.ux * r, SL + 0.08, CZ + s.uz * r, s.ry, k, 1, k));
    });
    pm.instanceMatrix.needsUpdate = true;
    ring.rotation.y = time * 0.3;                                     // one turn every 21 s
  }
  update(0);

  return { group, anchor: new THREE.Vector3(CX, TOP + 3.4, CZ), update };
}
