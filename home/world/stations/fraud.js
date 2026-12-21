// Station 4, "Fraud detection". Built by Pushkar, so it carries the yellow: one hero, a few thin accents.
//
// The idea: every parcel is scored live before it goes through. The hero is a scanner gate that spans
// the flow strip, turned a little toward the camera so its yellow-framed opening can be seen; a thin
// yellow bar sweeps up and down inside it. Behind the lane stands the compute hall (racks seen through
// an open glazed front, status lights in a grid, cooling units on the roof), wired to the gate by a
// cable tray. On the back-left a short spur ends in a fenced cage holding the flagged crates.
//
// Local space: footprint 16 x 16 centred on the origin, ground at y = 0, front toward +Z.
export default function build(ctx) {
  const { THREE, M, G } = ctx;
  const group = new THREE.Group();
  const b = new G.Batch(M);          // static parts, merged: one draw call per material
  const kit = new G.Kit(M);          // repeated parts, instanced

  // --- ground: a slab behind the lane, a low apron in front
  b.box('clayDark', 16, 0.3, 6.2, 0, 0, -4.9);
  b.box('paper', 16, 0.05, 0.1, 0, 0.3, -1.86);                  // painted edge along the lane
  b.box('clayDark', 16, 0.2, 5.6, 0, 0, 5.0);
  b.box('clayLight', 15, 0.16, 0.18, 0, 0.2, 2.35);               // kerb in front of the lane

  // --- the compute hall, behind the lane: open glazed front, racks inside
  const HX0 = -4.0, HX1 = 1.9, HZ0 = -8, HZ1 = -3.6, FL = 0.3, HH = 3.6;
  const HW = HX1 - HX0, HC = (HX0 + HX1) / 2;
  b.box('clayLight', HW, 0.06, HZ1 - HZ0, HC, FL, (HZ0 + HZ1) / 2);          // floor
  b.box('clay', HW + 0.6, HH - FL, 0.3, HC, FL, HZ0 + 0.15);                  // back wall
  b.box('clay', 0.3, HH - FL, HZ1 - HZ0, HX0 - 0.15, FL, (HZ0 + HZ1) / 2);    // side walls
  b.box('clay', 0.3, HH - FL, HZ1 - HZ0, HX1 + 0.15, FL, (HZ0 + HZ1) / 2);
  b.rbox('clayLight', HW + 0.9, 0.35, 5.0, HC, HH, -5.5, 0, 0.08);           // roof, overhanging the front
  b.box('glass', HW + 0.3, 0.7, 0.1, HC, HH - 0.7, HZ1 - 0.05);              // transom glazing
  b.box('clayLight', HW + 0.3, 0.3, 0.22, HC, FL, HZ1);                       // sill
  b.box('signal', HW + 0.3, 0.05, 0.1, HC, FL + 0.3, HZ1 + 0.12);            // thin yellow line on the sill
  for (let k = 0; k <= 4; k++) b.box('metal', 0.12, HH - 0.7 - FL, 0.12, HX0 + k * (HW / 4), FL, HZ1);   // mullions
  b.box('metal', HW, 0.12, 0.12, HC, 2.0, HZ1);                                // mid rail
  b.beam('metal', 0.1, HX0, 3.3, -5.2, HX1, 3.3, -5.2);                        // cable ladder under the roof
  b.beam('metal', 0.1, HX0, 3.3, -6.7, HX1, 3.3, -6.7);

  // racks: two rows of one instanced part, a lamp grid on every front
  const rack = new G.RoundedBoxGeometry(1.0, 2.3, 0.9, 1, 0.04);
  kit.def('rack', rack, 'clayDark');
  const rows = [{ z: -4.65, s: 1.0 }, { z: -6.2, s: 1.2 }];
  for (const { z, s } of rows) {
    for (let k = 0; k < 5; k++) {
      const x = -3.4 + k * 1.2;
      kit.add('rack', G.place(x, FL + 0.06 + 1.15 * s, z, 0, 1, s, 1));
      const fz = z + 0.45 + 0.02;
      const n = Math.floor(7 * s);
      for (let c = -1; c <= 1; c++) for (let r = 0; r < n; r++) {
        if (ctx.rng() < 0.28) continue;
        b.box('lamp', 0.11, 0.07, 0.04, x + c * 0.27, FL + 0.4 + r * 0.29, fz);
      }
      b.box('metal', 0.9, 0.05, 0.05, x, FL + 0.06 + 2.3 * s - 0.15, fz);     // handle bar
    }
  }

  // roof units: three cooling drums with fans, a chiller block, pipes, a vent and a mast
  const roofY = HH + 0.35;
  for (const x of [-2.9, -0.9, 1.1]) {
    b.cyl('clayLight', 0.8, 0.75, x, roofY, -5.3, { seg: 24 });
    b.cyl('metal', 0.64, 0.08, x, roofY + 0.75, -5.3, { seg: 24 });
    b.box('clayDark', 1.1, 0.05, 0.12, x, roofY + 0.83, -5.3, 0.5);
    b.box('clayDark', 1.1, 0.05, 0.12, x, roofY + 0.83, -5.3, 0.5 + Math.PI / 2);
  }
  b.rbox('clay', 2.4, 1.0, 1.3, -2.6, roofY, -7.0, 0, 0.08);
  for (let i = 0; i < 6; i++) b.box('paper', 0.05, 0.6, 0.04, -3.5 + i * 0.4, roofY + 0.2, -6.34);   // louvres
  b.beam('metal', 0.12, -2.9, roofY + 0.5, -5.3, -2.9, roofY + 0.5, -6.3);
  b.beam('metal', 0.12, -2.9, roofY + 0.5, -5.3, 1.1, roofY + 0.5, -5.3);
  b.beam('metal', 0.12, 1.1, roofY + 0.5, -5.3, 1.1, roofY + 0.5, -7.2);
  b.cyl('metal', 0.2, 1.3, 1.0, roofY, -7.1);
  b.cyl('clayDark', 0.26, 0.1, 1.0, roofY + 1.3, -7.1);
  b.cyl('metal', 0.06, 3.2, -3.4, roofY, -7.5);                               // antenna mast
  b.box('lamp', 0.14, 0.14, 0.14, -3.4, roofY + 3.2, -7.5);
  b.add('paper', G.lathe([[0, 0], [0.34, 0.05], [0.5, 0.18], [0.46, 0.2], [0.3, 0.1], [0, 0.04]], 16), G.placeR(-3.4, roofY + 2.5, -7.28, 1.1, 0, 0));

  // --- the scanner gate across the lane, turned toward the camera
  const GX = 4.5, GR = -0.5;
  const gc = Math.cos(GR), gs = Math.sin(GR);
  const gp = (lx, lz) => [GX + lx * gc + lz * gs, -lx * gs + lz * gc];       // gate frame to station frame
  const gbox = (m, d, h, w, lx, y, lz, rounded = false) => {
    const [x, z] = gp(lx, lz);
    if (rounded) b.rbox(m, d, h, w, x, y, z, GR, 0.14); else b.box(m, d, h, w, x, y, z, GR);
  };
  const OPEN = 2.75, TOPY = 3.2, PZ = 3.35;                                   // half width and clear height of the opening; pylon offset
  for (const sz of [-1, 1]) {
    gbox('clayDark', 2.0, 0.3, 1.7, 0, 0, sz * PZ);                            // footings
    gbox('clayLight', 1.4, 4.7, 1.2, 0, 0.1, sz * PZ, true);                   // pylons
    for (const sx of [-1, 1]) {
      gbox('glass', 0.06, 2.4, 0.4, sx * 0.72, 0.9, sz * PZ);                  // sensor slits
      for (let i = 0; i < 4; i++) gbox('lamp', 0.05, 0.1, 0.1, sx * 0.72, 3.6 + i * 0.25, sz * PZ);
      gbox('signal', 0.06, 2.9, 0.3, sx * 0.72, 0.3, sz * (OPEN + 0.15));      // yellow frame, side bars
    }
  }
  gbox('clayLight', 1.6, 1.4, 8.0, 0, TOPY, 0, true);                          // lintel
  gbox('clay', 1.3, 0.2, 7.4, 0, TOPY + 1.4, 0);
  for (const sx of [-1, 1]) gbox('signal', 0.06, 0.3, 6.1, sx * 0.82, TOPY + 0.05, 0);   // yellow frame, top bar
  gbox('signal', 1.42, 0.06, 5.5, 0, TOPY - 0.06, 0);                          // yellow band inside the opening: roof
  for (const sz of [-1, 1]) gbox('signal', 1.42, 0.35, 0.06, 0, 1.0, sz * (OPEN - 0.03));   // and both walls
  { const [x, z] = gp(0, 0); b.cyl('metal', 0.45, 0.35, x, TOPY + 1.6, z); }
  // conduit up the rear pylon and over the lintel
  gbox('metal', 0.14, 4.3, 0.14, -0.85, 0.3, -PZ);
  gbox('metal', 0.14, 0.14, 3.4, -0.9, TOPY + 1.0, -PZ / 2 - 0.1);

  // --- cable tray from the hall to the gate
  const trayY = 2.6;
  const tray = (x0, z0, x1, z1) => {
    const lx = Math.abs(x1 - x0), lz = Math.abs(z1 - z0);
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    b.box('clayLight', lx + 0.5, 0.1, lz + 0.5, mx, trayY, mz);
    b.box('metal', lx + 0.5, 0.16, 0.04, mx, trayY + 0.1, mz - lz / 2 - 0.23);
    b.box('metal', lx + 0.5, 0.16, 0.04, mx, trayY + 0.1, mz + lz / 2 + 0.23);
    b.box('signal', lx + 0.3, 0.03, 0.12, mx, trayY + 0.1, mz);
  };
  const [jx, jz] = gp(-1.1, -PZ);
  tray(2.2, -5.0, jx, -5.0);
  tray(jx, -5.0, jx, jz);
  for (const [sx, sz] of [[3.4, -5.0], [jx, -4.2]]) b.cyl('metal', 0.07, trayY, sx, 0.3, sz);
  b.box('clayLight', 0.4, 0.4, 0.4, jx, 2.4, jz, GR);
  { const [x, z] = gp(-0.4, -3.0);                                              // overhead cable run, roof to lintel
    b.beam('metal', 0.14, 1.5, HH + 0.35, -4.4, x, TOPY + 1.5, z);
    b.beam('metal', 0.14, 1.2, HH + 0.35, -4.9, x - 0.3, TOPY + 1.5, z - 0.3); }

  // --- spur on the back-left to the holding cage
  b.box('clay', 1.8, 0.07, 3.3, -6.4, 0.3, -3.5);
  b.box('paper', 0.08, 0.02, 3.0, -6.4, 0.37, -3.5);                          // centre line
  b.box('metal', 0.1, 1.0, 0.1, -5.3, 0.3, -2.4);                              // barrier post and raised arm
  b.box('paper', 0.08, 0.1, 1.9, -6.35, 1.3, -2.4);
  b.box('clayLight', 3.4, 0.08, 3.0, -6.3, 0.3, -6.5);                         // cage floor
  const post = new THREE.CylinderGeometry(0.04, 0.04, 1.7, 6); post.translate(0, 0.85, 0);
  kit.def('post', post, 'metal');
  const cx0 = -8.0, cx1 = -4.6, cz0 = -8.0, cz1 = -5.0;
  const side = (x0, z0, x1, z1) => {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.7));
    for (let i = 0; i <= n; i++) kit.add('post', G.place(x0 + (x1 - x0) * i / n, 0.38, z0 + (z1 - z0) * i / n));
    for (const y of [0.7, 1.35, 2.0]) b.beam('metal', 0.04, x0, y, z0, x1, y, z1);
  };
  side(cx0 + 0.1, cz0 + 0.05, cx1, cz0 + 0.05); side(cx1, cz0 + 0.05, cx1, cz1);
  side(cx0 + 0.1, cz0 + 0.05, cx0 + 0.1, cz1); side(cx0 + 0.1, cz1, cx1 - 1.0, cz1);
  b.box('clayDark', 1.1, 0.8, 0.9, -7.0, 0.38, -7.0, 0.2);                     // the flagged crates
  b.box('clayDark', 1.0, 0.8, 0.9, -5.6, 0.38, -7.1, -0.15);
  b.box('clayDark', 0.9, 0.7, 0.8, -6.5, 0.38, -5.7, 0.1);
  b.box('clayDark', 0.9, 0.7, 0.8, -7.0, 1.18, -7.0, 0.5);
  for (const [x, z] of [[-7.0, -6.52], [-5.6, -6.64], [-6.5, -5.28]]) b.box('paper', 0.4, 0.05, 0.05, x, 0.9, z);   // tags
  b.cyl('metal', 0.06, 3.0, -4.7, 0.3, -4.6); b.box('lamp', 0.4, 0.1, 0.2, -4.7, 3.3, -4.6);

  // --- lamp masts and low kit in front
  for (const [lx, lz] of [[-7.4, 7.3], [7.4, 7.3]]) { b.cyl('metal', 0.07, 5.2, lx, 0.2, lz); b.box('lamp', 0.5, 0.1, 0.24, lx, 5.4, lz); }
  b.rbox('clayLight', 1.8, 0.9, 0.9, -3.5, 0.2, 5.4, 0.1, 0.06);               // queue booth
  b.box('lamp', 1.2, 0.18, 0.04, -3.5, 0.72, 5.87, 0.1);
  for (let i = 0; i < 5; i++) b.cyl('paper', 0.1, 0.45, -1.2 + i * 0.8, 0.2, 3.3);   // bollards
  b.rbox('clay', 2.2, 0.7, 0.9, 5.6, 0.2, 5.2, -0.1, 0.06);                      // cabinet

  b.build(group);
  kit.build(group);

  // --- moving: the scan bar sweeps the opening, the sensor head turns on the lintel
  const bar = new THREE.Group();
  const sb = new G.Batch(M);
  sb.box('signal', 0.14, 0.12, 5.3, 0, 0, 0);
  sb.build(bar);
  const [gx0, gz0] = gp(0, 0);
  bar.position.set(gx0, 0.3, gz0);
  bar.rotation.y = GR;
  group.add(bar);

  const head = new THREE.Group();
  const hb = new G.Batch(M);
  hb.rbox('metal', 0.9, 0.4, 0.5, 0, 0, 0, 0, 0.08);
  hb.cyl('metal', 0.34, 0.1, 0.3, 0.4, 0, { r2: 0.05, seg: 14 });
  hb.box('lamp', 0.1, 0.1, 0.16, -0.5, 0.15, 0);
  hb.build(head);
  head.position.set(gx0, TOPY + 1.95, gz0);
  group.add(head);

  const tri = (u) => 1 - Math.abs(2 * (u - Math.floor(u)) - 1);   // 0..1..0
  function update(time) {
    // The bar travels from the floor to the top of the opening and back: 8 s.
    const p = tri(time / 8);
    const e = p * p * (3 - 2 * p);
    bar.position.y = 0.3 + e * (TOPY - 0.55);
    head.rotation.y = time * 0.5;                                   // one turn every 12.6 s
  }
  update(0);

  const [ax, az] = [0.2, -4.2];
  return { group, anchor: new THREE.Vector3(ax, roofY + 4.4, az), update };
}
