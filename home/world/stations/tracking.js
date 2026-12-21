// Station 7, "Tracking scans: package in transit". Not one of the built systems, so no yellow.
//
// A scan gantry spans the lane (two portals with scanner heads looking down at the parcels).
// Behind the lane sits a relay site: three lattice masts with dishes and antenna panels, an
// equipment hut with a lit window, cable runs and a fence. Two dishes turn slowly, and pale ping
// rings spread out from the tallest mast.
//
// Local space: footprint 16 x 16 centred on the origin, ground at y = 0, front toward +Z.
// The lane (z = -1.7 .. 1.7) stays clear below y = 2.6: only the portal legs stand beside it.
export default function build(ctx) {
  const { THREE, M, G } = ctx;
  const group = new THREE.Group();
  const b = new G.Batch(M);          // static parts, merged: one draw call per material
  const kit = new G.Kit(M);          // the ping rings, one instanced mesh

  // --- the relay compound: a low slab behind the lane, a fence along its front edge
  b.box('clayDark', 16, 0.25, 6.2, 0, 0, -4.9);
  b.box('paper', 16, 0.05, 0.1, 0, 0.25, -1.82);                   // painted slab edge
  const FZ = -2.05;
  for (let i = 0; i <= 16; i++) {
    const x = -7.9 + i * 0.99;
    if (Math.abs(x + 2.2) < 0.9 || Math.abs(x - 2.0) < 0.9) continue;   // gaps where the portal legs stand
    b.beam('metal', 0.08, x, 0.25, FZ, x, 1.15, FZ);
  }
  for (const y of [0.6, 1.1]) {
    b.beam('metal', 0.05, -8, y, FZ, -3.2, y, FZ);
    b.beam('metal', 0.05, -1.2, y, FZ, 1.1, y, FZ);
    b.beam('metal', 0.05, 2.9, y, FZ, 8, y, FZ);
  }
  for (const z of [-7.9, -4.9]) {                                  // side fence at the left edge
    b.beam('metal', 0.08, -7.9, 0.25, z, -7.9, 1.15, z);
  }
  b.beam('metal', 0.05, -7.9, 1.1, -7.9, -7.9, 1.1, -1.9);

  // --- lattice masts: four tapering legs, level rings and alternating diagonals
  function mast(mx, mz, H, wb, wt, n, t) {
    const hw = (y) => wb + (wt - wb) * (y / H);
    const corner = (i, y) => [mx + (i === 0 || i === 3 ? -1 : 1) * hw(y), mz + (i < 2 ? -1 : 1) * hw(y)];
    b.box('clayLight', wb * 2 + 0.6, 0.3, wb * 2 + 0.6, mx, 0.25, mz);          // plinth
    for (let i = 0; i < 4; i++) {
      const [x0, z0] = corner(i, 0.5), [x1, z1] = corner(i, H);
      b.beam('metal', t * 1.5, x0, 0.5, z0, x1, H, z1);
    }
    for (let k = 0; k <= n; k++) {
      const y = 0.5 + (H - 0.5) * k / n;
      for (let i = 0; i < 4; i++) {
        const [x0, z0] = corner(i, y), [x1, z1] = corner((i + 1) % 4, y);
        b.beam('metal', t, x0, y, z0, x1, y, z1);
      }
      if (k === n) break;
      const y2 = 0.5 + (H - 0.5) * (k + 1) / n;
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, flip = (k + i) % 2 === 0;
        const [xa, za] = corner(flip ? i : j, y), [xb, zb] = corner(flip ? j : i, y2);
        b.beam('metal', t * 0.8, xa, y, za, xb, y2, zb);
      }
    }
  }
  const M1 = { x: -5.4, z: -5.4, H: 11.4 }, M2 = { x: 3.4, z: -6.0, H: 8.6 }, M3 = { x: 6.6, z: -3.7, H: 5.8 };
  mast(M1.x, M1.z, M1.H, 0.75, 0.22, 7, 0.07);
  mast(M2.x, M2.z, M2.H, 0.62, 0.2, 6, 0.06);
  mast(M3.x, M3.z, M3.H, 0.46, 0.16, 5, 0.055);

  // Tips: whip antennas with a pale beacon, work platforms below.
  b.cyl('metal', 0.04, 1.1, M1.x, M1.H, M1.z);
  b.box('lamp', 0.2, 0.2, 0.2, M1.x, M1.H + 1.1, M1.z);
  b.cyl('metal', 0.035, 0.8, M2.x, M2.H, M2.z);
  b.box('lamp', 0.16, 0.16, 0.16, M2.x, M2.H + 0.8, M2.z);
  b.cyl('metal', 0.03, 0.6, M3.x, M3.H, M3.z);
  b.box('lamp', 0.14, 0.14, 0.14, M3.x, M3.H + 0.6, M3.z);
  b.box('clayDark', 1.5, 0.08, 1.5, M1.x, 8.9, M1.z);               // platform under the big dish
  b.box('clayDark', 1.2, 0.08, 1.2, M2.x, 6.8, M2.z);

  // Dish yokes (the dishes themselves turn, see below) and antenna panels on the masts.
  const D1 = { x: M1.x, y: 9.6, z: M1.z + 0.95 }, D2 = { x: M2.x, y: 7.5, z: M2.z + 0.8 };
  for (const d of [D1, D2]) {
    b.box('clayLight', 0.5, 0.5, 0.5, d.x, d.y - 0.25, d.z - 0.25);
    b.cyl('metal', 0.09, 0.5, d.x, d.y - 0.5, d.z);
  }
  b.beam('metal', 0.08, M1.x, D1.y - 0.2, M1.z + 0.2, D1.x, D1.y - 0.2, D1.z - 0.2);
  b.beam('metal', 0.08, M2.x, D2.y - 0.2, M2.z + 0.2, D2.x, D2.y - 0.2, D2.z - 0.2);
  for (const [sx, sz, a] of [[-1, 0, 1], [1, 0, 1], [0, -1, 0]]) {      // three sector panels near the top of mast 1
    const px = M1.x + sx * 0.55, pz = M1.z + sz * 0.55;
    b.beam('metal', 0.05, M1.x, 10.6, M1.z, px, 10.6, pz);
    b.rbox('paper', a ? 0.12 : 0.6, 1.2, a ? 0.6 : 0.12, px + sx * 0.12, 9.95, pz + sz * 0.12, 0, 0.04);
  }
  for (const [sx, sz] of [[-1, 0], [1, 0], [0, 1]]) {                   // and on mast 2
    const px = M2.x + sx * 0.5, pz = M2.z + sz * 0.5;
    b.beam('metal', 0.05, M2.x, 8.1, M2.z, px, 8.1, pz);
    b.rbox('paper', sz ? 0.5 : 0.1, 1.0, sz ? 0.1 : 0.5, px + sx * 0.1, 7.55, pz + sz * 0.1, 0, 0.03);
  }
  for (let i = 0; i < 3; i++) {                                         // microwave stubs on mast 3
    const y = 3.6 + i * 0.7, a = i * 0.9;
    b.cyl('paper', 0.22, 0.12, M3.x + Math.sin(a) * 0.45, y, M3.z + Math.cos(a) * 0.45 + 0.1);
  }

  // --- equipment hut: soft box, roof unit, door, lit window, vent
  const HX = -0.6, HZ = -4.2;
  b.rbox('clayLight', 3.4, 2.3, 2.6, HX, 0.25, HZ, 0, 0.1);
  b.box('clayDark', 3.7, 0.18, 2.9, HX, 2.55, HZ);                      // roof slab
  b.box('metal', 1.0, 0.6, 0.8, HX - 0.9, 2.73, HZ - 0.2);              // roof cooling unit
  b.cyl('metal', 0.3, 0.1, HX - 0.9, 3.33, HZ - 0.2);
  b.cyl('metal', 0.12, 0.7, HX + 1.0, 2.73, HZ + 0.3);                  // vent stack
  b.box('lamp', 1.0, 0.7, 0.08, HX - 0.8, 1.2, HZ + 1.3);              // lit window
  b.box('paper', 1.16, 0.06, 0.1, HX - 0.8, 1.9, HZ + 1.31);
  b.box('clayDark', 0.7, 1.4, 0.1, HX + 0.95, 0.25, HZ + 1.3);          // door
  b.box('paper', 0.12, 0.1, 0.06, HX + 0.8, 1.0, HZ + 1.37);
  b.box('metal', 0.8, 0.3, 0.45, HX + 1.2, 0.25, HZ - 1.6);             // generator at the back
  // Cable runs from the hut to each mast, and a low cable tray over to the third.
  b.box('metal', 0.14, 0.1, 3.0, HX - 2.1, 0.25, HZ - 0.3);
  b.beam('metal', 0.1, HX - 1.7, 0.3, HZ - 1.5, M1.x + 0.5, 0.3, M1.z + 0.1);
  b.beam('metal', 0.1, HX + 1.7, 0.3, HZ - 0.2, M2.x - 0.4, 0.3, M2.z + 0.3);
  b.beam('metal', 0.1, M2.x + 0.5, 0.3, M2.z + 0.6, M3.x - 0.3, 0.3, M3.z - 0.3);
  b.beam('metal', 0.07, M1.x + 0.6, 0.4, M1.z - 0.2, M1.x + 0.6, 9.0, M1.z - 0.2);   // feeder running up mast 1
  b.beam('metal', 0.07, M2.x - 0.5, 0.4, M2.z - 0.2, M2.x - 0.5, 7.0, M2.z - 0.2);   // and mast 2
  // Lamp mast at the back-right corner of the compound.
  b.cyl('metal', 0.06, 3.4, 7.4, 0.25, -7.2);
  b.box('lamp', 0.5, 0.1, 0.24, 7.4, 3.65, -7.2);
  b.cyl('metal', 0.06, 3.0, -7.3, 0.25, -2.6);
  b.box('lamp', 0.4, 0.1, 0.2, -7.3, 3.25, -2.6);

  // --- scan gantry: two portals across the lane, the first with five scanner heads
  function portal(x, H, heads, wide) {
    const ZL = 2.4;
    for (const z of [-ZL, ZL]) {
      b.box('metal', 0.34, H, 0.34, x, 0, z);
      b.box('clayLight', 0.7, 0.18, 0.7, x, 0, z);                       // foot
    }
    b.rbox('clayLight', wide, 0.55, ZL * 2 + 0.6, x, H - 0.05, 0, 0, 0.08);   // crossbeam
    b.box('clayDark', wide * 0.5, 0.06, ZL * 2 + 0.4, x, H + 0.5, 0);     // cable tray on top
    for (let i = 0; i < heads; i++) {
      const z = (i - (heads - 1) / 2) * (3.2 / Math.max(1, heads - 1));
      b.box('clay', 0.46, 0.4, 0.46, x, H - 0.45, z);                    // scanner head
      b.box('lamp', 0.26, 0.05, 0.26, x, H - 0.5, z);                    // lens, looking down
    }
    for (let i = 0; i < 7; i++) b.box('lamp', 0.1, 0.1, 0.1, x, H + 0.56, (i - 3) * 0.78);   // status lights, a row across the top
  }
  portal(-2.2, 3.6, 5, 1.0);
  portal(2.0, 3.3, 3, 0.7);
  b.box('paper', 3.0, 0.02, 0.5, -2.2, 0.14, 0);                           // faint scan line on the strip: a pale stripe
  b.box('paper', 3.0, 0.02, 0.3, 2.0, 0.14, 0);

  // --- dishes (they turn): a thin lathe shell opening along local +Z
  const dishGeo = G.lathe([[0, 0], [0.25, 0.02], [0.5, 0.08], [0.75, 0.18], [1, 0.32], [1, 0.28], [0.75, 0.14], [0.5, 0.04], [0.25, -0.02], [0, -0.04]], 28);
  function dish(r, pivot, tilt) {
    const g = new THREE.Group();
    const db = new G.Batch(M);
    db.add('paper', dishGeo, G.placeR(0, 0.02, 0.45 * r, Math.PI / 2 - tilt, 0, 0, r, r, r));
    db.beam('paper', 0.05, 0, 0.15 * r, 0.2, 0, 0.45 * r, 0.9 * r);         // feed horn arm
    db.box('paper', 0.14, 0.14, 0.22, 0, 0.42 * r, 0.9 * r);
    db.box('paper', 0.3, 0.3, 0.3, 0, -0.15, 0.1);                           // hub
    db.build(g);
    g.position.set(pivot.x, pivot.y, pivot.z);
    group.add(g);
    return g;
  }
  const dish1 = dish(1.0, D1, 0.28);
  const dish2 = dish(0.78, D2, 0.2);

  // --- ping rings on mast 1: a flat thin ring in a lathe profile, so only its height shrinks as it grows
  const ringGeo = G.lathe([[0.985, -0.06], [1.0, -0.06], [1.0, 0.06], [0.985, 0.06], [0.985, -0.06]], 48);
  kit.def('ring', ringGeo, 'lamp', { cast: false });
  for (let k = 0; k < 3; k++) kit.add('ring', G.place(M1.x, M1.H, M1.z));

  b.build(group);
  const rings = kit.build(group).ring;
  rings.frustumCulled = false;

  function update(time) {
    // Dish 1 turns once in 16 s; dish 2 sweeps back and forth over about 12 s.
    dish1.rotation.y = (time / 16) * Math.PI * 2;
    dish2.rotation.y = Math.sin((time / 12) * Math.PI * 2) * 1.1 + 0.2;
    // Three rings share a 9 s cycle, a third of it apart: radius grows, height shrinks and they rise a little.
    for (let k = 0; k < 3; k++) {
      const u = (((time / 9 + k / 3) % 1) + 1) % 1;
      const s = 0.4 + u * 3.6;
      rings.setMatrixAt(k, G.place(M1.x, M1.H - 0.4 + u * 0.6, M1.z, 0, s, 1.6 * (1 - u) * (1 - u) + 0.08, s));
    }
    rings.instanceMatrix.needsUpdate = true;
  }
  update(0);

  return { group, anchor: new THREE.Vector3(-2.5, 13.3, -4.5), update };
}
