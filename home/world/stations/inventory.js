// Station 1, "Inventory allocation: when international shipments reach a port, this system decides
// how the inventory fans out to the fulfillment centers downstream". One of the built systems, so it
// carries the yellow: the lantern at the top of the control tower is the hero, thin guide rails and
// a few small lights are the accents.
//
// A sorting switchyard. A diverter sits beside the lane and five narrow conveyors fan out from it,
// rising gently to five dock bays along the back edge. The tower on the right is what decides.
//
// Local space: footprint 16 x 16 centred on the origin, front toward +Z. The lane (z = 0) stays clear;
// the main mass is behind it and the front yard is kept low.
export default function build(ctx) {
  const { THREE, M, G } = ctx;
  const group = new THREE.Group();
  const b = new G.Batch(M);          // static parts, merged
  const kit = new G.Kit(M);          // repeated parts, instanced

  const SL = 0.3;                    // top of the yard slab behind the lane
  const BAY_Z = -6.7;                // front face of the dock bays
  const BAY_X = [-6.6, -3.9, -1.2, 1.5, 4.2];
  const OX = -1.2, OZ = -3.0;        // where the fan starts (the diverter)

  // --- yards: a slab behind the lane (the system) and a low apron in front of it
  b.box('clayDark', 16, SL, 6.2, 0, 0, -4.9);
  b.box('paper', 16, 0.05, 0.1, 0, SL, -1.84);                   // painted yard edge
  b.box('clayDark', 16, 0.2, 5.8, 0, 0, 4.9);
  for (const x of [-6, -2, 2, 6]) b.box('paper', 1.4, 0.03, 0.1, x, 0.2, 2.3);   // bay marks on the apron

  // --- the back: a low sorting hall wall with the five dock bays in front of it
  b.box('clay', 16, 2.7, 0.8, 0, SL, -7.6);
  b.box('clayLight', 16, 0.14, 1.0, 0, SL + 2.7, -7.6);          // parapet cap
  for (let i = 0; i < 5; i++) {
    const x = BAY_X[i];
    b.box('clayLight', 1.9, 2.0, 1.1, x, SL, -7.15);             // bay body
    b.box('clayDark', 1.1, 1.0, 0.06, x, SL + 0.75, BAY_Z + 0.04); // loading mouth
    b.box('clay', 2.2, 0.12, 1.5, x, SL + 2.0, -7.1);            // canopy
    b.box('lamp', 1.2, 0.07, 0.06, x, SL + 1.84, BAY_Z + 0.06);   // bay light
    b.box('paper', 0.12, 0.7, 0.12, x - 0.82, SL + 0.05, BAY_Z + 0.1);   // door posts
    b.box('paper', 0.12, 0.7, 0.12, x + 0.82, SL + 0.05, BAY_Z + 0.1);
  }
  for (const x of [-7.4, -5.2, -2.6, 0.1, 2.8, 5.4]) b.cyl('metal', 0.22, 0.5, x, SL + 2.84, -7.7, { seg: 12 });   // roof vents
  b.box('clayLight', 1.6, 0.6, 1.0, -7.1, SL + 2.84, -7.5);      // roof unit
  b.box('metal', 1.1, 0.05, 0.7, -7.1, SL + 3.44, -7.5);

  // --- the diverter beside the lane, and its scanner arm that reaches over the lane
  b.rbox('clayLight', 2.0, 0.85, 1.3, OX, SL, OZ - 0.1, 0, 0.1);
  b.box('clayDark', 1.6, 0.1, 0.9, OX, SL + 0.85, OZ - 0.1);
  for (let i = 0; i < 5; i++) b.box('paper', 0.05, 0.02, 1.1, BAY_X[i] + (i < 2 ? -0.7 : i > 2 ? 0.7 : 0), SL, -5.6);   // floor lines at the bay mouths
  b.cyl('metal', 0.12, 3.1, OX - 0.7, SL, OZ + 0.35);            // post
  b.box('clayLight', 0.3, 0.26, 3.4, OX - 0.7, SL + 2.75, OZ + 1.7 - 0.0);   // arm over the lane, 2.8 clear
  b.box('lamp', 0.18, 0.1, 0.5, OX - 0.7, SL + 2.62, OZ + 3.1);
  b.box('signal', 0.06, 0.06, 3.2, OX - 0.5, SL + 2.9, OZ + 1.7);// guide line along the arm
  b.box('paper', 1.4, 0.04, 0.5, OX, 0.15, 1.9);                 // scan mark on the apron

  // --- five conveyors, a hand's fingers: belt, frame, yellow guide rails, legs
  const lane = [];
  const legs = [];
  kit.def('leg', new THREE.BoxGeometry(0.14, 1, 0.14).translate(0, 0.5, 0), 'metal');
  for (let i = 0; i < 5; i++) {
    const sx = OX + (i - 2) * 0.7, sz = OZ - 0.55, sy = SL + 0.9;
    const ex = BAY_X[i], ez = BAY_Z - 0.1, ey = SL + 1.3;
    const dx = ex - sx, dz = ez - sz, dy = ey - sy;
    const horiz = Math.hypot(dx, dz), len = Math.hypot(horiz, dy);
    const ry = Math.atan2(dx, dz), rx = -Math.atan2(dy, horiz);
    const mx = (sx + ex) / 2, my = (sy + ey) / 2, mz = (sz + ez) / 2;
    const fx = Math.cos(ry), fz = -Math.sin(ry);                 // right-hand direction
    b.add('clayLight', new THREE.BoxGeometry(0.6, 0.12, len), G.placeR(mx, my, mz, rx, ry, 0));          // belt
    b.add('metal', new THREE.BoxGeometry(0.72, 0.1, len), G.placeR(mx, my - 0.05, mz, rx, ry, 0));    // frame
    // yellow guide rail on the outer side of each finger, thin
    const side = i < 2 ? -1 : i > 2 ? 1 : 0;
    for (const s of side ? [side] : [-1, 1]) {
      b.add('signal', new THREE.BoxGeometry(0.04, 0.1, len), G.placeR(mx + fx * 0.4 * s, my + 0.1, mz + fz * 0.4 * s, rx, ry, 0));
    }
    for (const t of [0.22, 0.5, 0.78]) {
      const px = sx + dx * t, pz = sz + dz * t, py = sy + dy * t;
      kit.add('leg', G.place(px, 0 + SL - 0.0, pz, ry, 1, py - SL - 0.07, 1));
    }
    lane.push({ sx, sy, sz, ex, ey, ez, ry, rx, len, horiz });
  }

  // --- the control tower: shaft, glazed cabin, and the yellow lantern (the hero)
  const TX = 6.3, TZ = -4.0;
  b.rbox('clayLight', 2.5, 0.7, 2.5, TX, SL, TZ, 0, 0.1);       // plinth
  b.box('clay', 1.2, 6.0, 1.2, TX, SL + 0.7, TZ);                // shaft
  for (const y of [1.6, 3.0, 4.4, 5.6]) b.box('lamp', 0.5, 0.12, 0.05, TX, SL + y, TZ + 0.62);   // slit windows
  b.box('clayLight', 0.1, 0.1, 1.3, TX, SL + 3.6, TZ);           // bands on the shaft
  b.box('clayLight', 1.3, 0.1, 0.1, TX, SL + 3.6, TZ);
  b.box('clayDark', 0.5, 0.9, 0.04, TX, SL + 0.7, TZ + 0.62);    // service door
  for (let i = 0; i < 9; i++) b.box('metal', 0.34, 0.04, 0.05, TX + 0.9, SL + 0.9 + i * 0.6, TZ + 0.55);   // ladder rungs
  b.box('metal', 0.04, 5.6, 0.05, TX + 0.74, SL + 0.9, TZ + 0.55);
  b.box('metal', 0.04, 5.6, 0.05, TX + 1.06, SL + 0.9, TZ + 0.55);
  const CY = SL + 6.7;                                           // cabin floor
  b.rbox('clayLight', 3.4, 0.26, 3.4, TX, CY, TZ, 0, 0.08);      // deck
  b.box('glass', 2.8, 1.45, 2.8, TX, CY + 0.26, TZ);             // glazing
  for (const [sx2, sz2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box('clay', 0.16, 1.45, 0.16, TX + sx2 * 1.4, CY + 0.26, TZ + sz2 * 1.4);
  b.box('lamp', 2.6, 0.08, 0.04, TX, CY + 0.35, TZ + 1.42);       // lit console line seen through the glazing
  b.box('lamp', 0.04, 0.08, 2.6, TX - 1.42, CY + 0.35, TZ);
  b.box('lamp', 0.04, 0.08, 2.6, TX + 1.42, CY + 0.35, TZ);
  b.box('clayDark', 3.5, 0.08, 0.08, TX, CY + 0.7, TZ + 1.7);    // balcony rail
  b.box('clayDark', 3.5, 0.08, 0.08, TX, CY + 0.7, TZ - 1.7);
  b.box('clayDark', 0.08, 0.08, 3.5, TX + 1.7, CY + 0.7, TZ);
  b.box('clayDark', 0.08, 0.08, 3.5, TX - 1.7, CY + 0.7, TZ);
  b.rbox('clay', 3.6, 0.22, 3.6, TX, CY + 1.71, TZ, 0, 0.08);    // roof slab
  b.rbox('signal', 2.2, 0.62, 2.2, TX, CY + 1.93, TZ, 0, 0.1);   // THE LANTERN BAND
  b.rbox('clayLight', 2.5, 0.16, 2.5, TX, CY + 2.55, TZ, 0, 0.05);
  b.cyl('metal', 0.06, 1.6, TX, CY + 2.7, TZ);                   // mast
  b.box('lamp', 0.18, 0.18, 0.18, TX, CY + 4.3, TZ);
  b.beam('metal', 0.04, TX, CY + 3.7, TZ, TX + 0.9, CY + 3.1, TZ);

  // --- lamp masts and bollards
  for (const [lx, lz] of [[-7.5, 7.2], [7.5, 7.2], [-7.6, -1.5]]) {
    b.cyl('metal', 0.07, 5.0, lx, 0.2, lz);
    b.box('lamp', 0.5, 0.1, 0.24, lx, 5.2, lz);
  }
  const bGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.6, 10).translate(0, 0.3, 0);
  kit.def('bollard', bGeo, 'metal');
  for (let i = 0; i < 9; i++) kit.add('bollard', G.place(-7.2 + i * 1.8, 0.2, 7.1));

  // --- crates: stacks in front (static) and the five lanes of moving crates (their own instanced part)
  const crate = new G.RoundedBoxGeometry(1, 0.8, 1, 1, 0.06).translate(0, 0.4, 0);
  kit.def('crate', crate, 'clayLight');
  const stacks = [[-6.2, 3.3, 1], [-5.0, 3.5, 1], [-3.6, 5.8, 2], [-2.4, 6.0, 1], [3.4, 5.6, 2], [4.7, 5.9, 2], [5.9, 3.4, 1], [6.9, 3.9, 1], [0.6, 6.4, 1]];
  for (const [x, z, h] of stacks) for (let iy = 0; iy < h; iy++) {
    const s = 0.8 + ctx.rng() * 0.15;
    kit.add('crate', G.place(x + (ctx.rng() - 0.5) * 0.12, 0.2 + iy * 0.8 * s, z, (ctx.rng() - 0.5) * 0.3, s, s, s));
  }
    const PER = 2, TRAVEL = 4.8, CYCLE = 12, GAP = 2.4;            // crates per branch, seconds on a belt, cycle, delay between branches
  kit.def('pcrate', crate, 'paper');                               // the moving crates are pale so they read on the belts
  for (let i = 0; i < 5 * PER; i++) kit.add('pcrate', G.place(0, -5, 0));

  // indicator lamps above each bay that pop up as a crate arrives
  kit.def('ind', new THREE.BoxGeometry(0.5, 1, 0.12).translate(0, 0.5, 0), 'signal');
  for (let i = 0; i < 5; i++) kit.add('ind', G.place(BAY_X[i], SL + 2.14, -7.1, 0, 1, 0.1, 1));

  b.build(group);
  const parts = kit.build(group);

  // --- moving parts: the diverter flap, and the crates and indicators (matrices rewritten per frame)
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 1.0).translate(0, 0.2, 0.5), M.clay);
  flap.castShadow = true; flap.receiveShadow = true;
  flap.position.set(OX, SL + 0.95, OZ - 0.55);
  group.add(flap);

  const crates = parts.pcrate, inds = parts.ind;
  const smooth = (u) => u * u * (3 - 2 * u);
  const ramp = (a, c, u) => smooth(Math.min(1, Math.max(0, (u - a) / (c - a))));
  const mod = (v, n) => ((v % n) + n) % n;
  const dirAngle = lane.map((l) => l.ry);
  const M4 = new THREE.Matrix4();

  function update(time) {
    // One cycle of 12 s: the diverter turns to each branch in turn and two crates leave on it.
    for (let i = 0; i < 5; i++) {
      const l = lane[i];
      for (let k = 0; k < PER; k++) {
        const u = mod(time - i * GAP - k * 0.9, CYCLE) / TRAVEL;
        const s = u <= 1 ? 0.62 * ramp(0, 0.1, u) * (1 - ramp(0.9, 1, u)) : 0;
        const p = Math.min(u, 1);
        const x = l.sx + (l.ex - l.sx) * p, z = l.sz + (l.ez - l.sz) * p, y = l.sy + (l.ey - l.sy) * p + 0.06;
        crates.setMatrixAt(i * PER + k, s > 0.001 ? G.placeR(x, y, z, l.rx, l.ry, 0, s, s, s) : G.place(0, -5, 0, 0, 0.001, 0.001, 0.001));
      }
      const d = mod(time - (i * GAP + TRAVEL * 0.95) + CYCLE / 2, CYCLE) - CYCLE / 2;   // seconds around the first crate's arrival
      inds.setMatrixAt(i, G.place(BAY_X[i], SL + 2.14, -7.1, 0, 1, 0.1 + 0.9 * Math.exp(-(d * d) / 0.9), 1));
    }
    crates.instanceMatrix.needsUpdate = true;
    inds.instanceMatrix.needsUpdate = true;
    // diverter flap: swings to the branch that is loading, with a quick turn between branches
    const a = time / GAP, idx = Math.floor(a) % 5, nxt = (idx + 1) % 5;
    flap.rotation.y = dirAngle[idx] + (dirAngle[nxt] - dirAngle[idx]) * ramp(0.7, 1, a - Math.floor(a));
  }
  update(0);

  return { group, anchor: new THREE.Vector3(TX, 11.6, TZ), update };
}
