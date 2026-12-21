// Station 8, "Delay detection: it watches billions of package signals a day and predicts which
// packages will be late". BUILT, so it carries yellow: one hero (the rim of the clock) and thin
// accents (the radar arm's stripe, the data hall's roof edge).
//
// A watchtower with a big clock face looking toward the camera, a radar arm turning on its roof,
// a low open-bay data hall with rack rows, and a row of signal posts along the lane.
//
// Local space: footprint 16 x 16 centred on the origin, ground at y = 0, front toward +Z.
// Everything stands behind the lane (z < -1.8); the signal posts are slim and tall but sit behind it too.
export default function build(ctx) {
  const { THREE, M, G } = ctx;
  const group = new THREE.Group();
  const b = new G.Batch(M);          // static parts, merged: one draw call per material

  // --- ground: a slab behind the lane
  b.box('clayDark', 16, 0.25, 6.4, 0, 0, -4.8);
  b.box('paper', 16, 0.05, 0.1, 0, 0.25, -1.62);                     // painted edge

  // --- the tower: a tall soft block with pilasters, a cornice and a roof deck
  const TX = -3.8, TZ = -5.4, TW = 5.4, TD = 3.6, TH = 10;
  const FRONT = TZ + TD / 2;                                          // z of the tower's front face
  b.rbox('clay', TW, TH, TD, TX, 0.25, TZ, 0, 0.12);
  b.box('clayLight', TW + 0.5, 0.35, TD + 0.5, TX, 0.25, TZ);         // plinth
  b.rbox('clayDark', TW + 0.6, 0.5, TD + 0.6, TX, TH + 0.2, TZ, 0, 0.08);   // cornice
  for (const sx of [-1, 1]) b.box('clayLight', 0.35, TH - 0.2, 0.3, TX + sx * (TW / 2 - 0.05), 0.5, FRONT + 0.02);   // pilasters
  b.box('clayDark', 1.3, 2.1, 0.12, TX, 0.25, FRONT);                 // door
  b.box('paper', 1.6, 0.08, 0.2, TX, 2.4, FRONT + 0.05);              // lintel
  for (const sx of [-1.7, 1.7]) {                                    // lit slit windows under the clock
    b.box('lamp', 0.4, 1.3, 0.08, TX + sx, 1.2, FRONT + 0.02);
  }
  b.box('lamp', 0.5, 0.35, 0.08, TX, TH - 0.55, FRONT + 0.02);        // lit slit above the clock
  for (const sx of [-1, 1]) {                                        // lit slits on the side faces
    b.box('lamp', 0.08, 1.2, 0.35, TX + sx * (TW / 2 + 0.0), 4.0, TZ + 0.6);
    b.box('lamp', 0.08, 1.2, 0.35, TX + sx * (TW / 2 + 0.0), 4.0, TZ - 0.6);
  }
  // Roof deck: railing, a small plant box, the radar mast.
  const RY = TH + 0.7;                                               // roof top
  for (let i = 0; i <= 8; i++) {
    const x = TX - TW / 2 - 0.1 + i * (TW + 0.2) / 8;
    b.beam('metal', 0.05, x, RY, FRONT + 0.2, x, RY + 0.75, FRONT + 0.2);
  }
  b.beam('metal', 0.05, TX - TW / 2 - 0.1, RY + 0.75, FRONT + 0.2, TX + TW / 2 + 0.1, RY + 0.75, FRONT + 0.2);
  b.beam('metal', 0.05, TX - TW / 2 - 0.1, RY + 0.4, FRONT + 0.2, TX + TW / 2 + 0.1, RY + 0.4, FRONT + 0.2);
  b.box('clayLight', 1.0, 0.6, 0.8, TX - 1.8, RY, TZ - 0.6);
  b.box('clayLight', 0.7, 0.5, 0.7, TX + 1.8, RY, TZ - 0.5);
  b.cyl('metal', 0.18, 0.5, TX, RY, TZ);                              // radar pedestal
  b.cyl('metal', 0.09, 1.0, TX, RY + 0.5, TZ);
  b.cyl('metal', 0.03, 1.8, TX + 2.2, RY, TZ - 1.2);                  // lightning rod
  b.box('lamp', 0.16, 0.16, 0.16, TX + 2.2, RY + 1.8, TZ - 1.2);

  // --- the clock: dark disc, thick yellow rim (the hero), twelve pale ticks, hub
  const CX = TX, CY = 6.9, DZ = FRONT + 0.05;                         // centre of the disc
  b.add('clayDark', new THREE.CylinderGeometry(2.25, 2.25, 0.34, 56), G.placeR(CX, CY, DZ, Math.PI / 2));
  b.add('signal', new THREE.TorusGeometry(2.4, 0.22, 14, 72), G.place(CX, CY, DZ + 0.05));
  b.add('metal', new THREE.CylinderGeometry(0.28, 0.28, 0.2, 24), G.placeR(CX, CY, DZ + 0.3, Math.PI / 2));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, major = i % 3 === 0;
    const r = major ? 1.72 : 1.8, len = major ? 0.42 : 0.26, w = major ? 0.17 : 0.1;
    b.add('lamp', new THREE.BoxGeometry(w, len, 0.08), new THREE.Matrix4().makeRotationZ(-a).setPosition(CX + Math.sin(a) * r, CY + Math.cos(a) * r, DZ + 0.19));
  }

  // --- the data hall: an open bay with rack rows, a flat roof with cooling units, a glass door at each end
  const HX0 = 0.6, HX1 = 7.4, HZ0 = -6.9, HZ1 = -3.7, HH = 2.7;
  const HC = (HX0 + HX1) / 2, HW = HX1 - HX0;
  b.rbox('clay', HW, HH, 0.3, HC, 0.25, HZ0 + 0.15, 0, 0.05);        // back wall
  b.box('clay', 0.3, HH, HZ1 - HZ0, HX0 + 0.15, 0.25, (HZ0 + HZ1) / 2);   // end walls
  b.box('clay', 0.3, HH, HZ1 - HZ0, HX1 - 0.15, 0.25, (HZ0 + HZ1) / 2);
  b.box('clayDark', HW + 0.3, 0.3, HZ1 - HZ0 + 0.3, HC, HH + 0.25, (HZ0 + HZ1) / 2);   // roof
  b.box('signal', HW + 0.32, 0.07, 0.1, HC, HH + 0.55, HZ1 + 0.18);   // thin yellow edge on the roof's front
  b.box('clayLight', HW, 0.25, 0.3, HC, 0.25, HZ1 - 0.15);             // low front sill
  b.box('glass', 1.3, 1.9, 0.08, HX0 + 0.95, 0.5, HZ1 - 0.1);           // glass doors at the ends of the bay
  b.box('glass', 1.3, 1.9, 0.08, HX1 - 0.95, 0.5, HZ1 - 0.1);
  for (const x of [HX0 + 0.3, HX0 + 1.6, HX1 - 1.6, HX1 - 0.3]) b.box('metal', 0.08, 2.0, 0.12, x, 0.5, HZ1 - 0.1);   // door frames
  // Racks: two rows, the front row cut short so the back row shows. Status lights in a seeded pattern.
  const rackW = 0.62;
  for (let row = 0; row < 2; row++) {
    const z = row === 0 ? HZ0 + 1.2 : HZ0 + 2.35;
    const n = row === 0 ? 9 : 6;
    const x0 = row === 0 ? HX0 + 0.55 : HX0 + 1.9 + 0.0;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * (rackW + 0.1);
      b.box(i % 3 === 1 ? 'clayLight' : 'clayDark', rackW, 1.9, 0.8, x, 0.25, z);
      for (let k = 0; k < 5; k++) {
        if (ctx.rng() < 0.3) continue;
        b.box('lamp', rackW * 0.55, 0.05, 0.04, x, 0.65 + k * 0.32, z + 0.42);
      }
    }
  }
  // Roof: cooling units with fans, and a short exhaust duct.
  for (let i = 0; i < 3; i++) {
    const x = HX0 + 1.2 + i * 2.2;
    b.box('metal', 1.4, 0.55, 1.2, x, HH + 0.4, HZ0 + 1.4);
    b.cyl('clayDark', 0.42, 0.06, x, HH + 0.95, HZ0 + 1.4);
  }
  b.cyl('metal', 0.14, 0.6, HX1 - 0.7, HH + 0.4, HZ1 - 0.6);
  // Covered walkway from the tower to the hall.
  b.box('clayLight', HX0 - (TX + TW / 2) + 0.2, 0.9, 1.0, (HX0 + TX + TW / 2) / 2, 1.4, TZ + 0.2);
  b.box('lamp', HX0 - (TX + TW / 2) - 0.3, 0.14, 0.06, (HX0 + TX + TW / 2) / 2, 1.9, TZ + 0.72);

  // --- signal posts along the lane, with pale lamp heads
  for (let i = 0; i < 8; i++) {
    const x = -7.4 + i * 2.0 + (i >= 4 ? 0.0 : 0.0);
    b.cyl('metal', 0.06, 1.9, x, 0.25, -2.25);
    b.box('clayDark', 0.34, 0.46, 0.26, x, 2.1, -2.25);
    b.box('lamp', 0.2, 0.2, 0.06, x, 2.2, -2.1);
  }
  b.cyl('metal', 0.06, 3.6, 7.5, 0.25, -7.5);                         // lamp mast, back right
  b.box('lamp', 0.5, 0.1, 0.24, 7.5, 3.85, -7.5);

  b.build(group);

  // --- moving parts: clock hands and the radar arm
  const HZ_ = DZ + 0.22;
  const hour = new THREE.Group(), minute = new THREE.Group();
  const hb = new G.Batch(M); hb.box('lamp', 0.22, 1.35, 0.08, 0, -0.35, 0); hb.build(hour);
  const mb = new G.Batch(M); mb.box('lamp', 0.14, 1.95, 0.08, 0, -0.4, 0); mb.build(minute);
  hour.position.set(CX, CY, HZ_); minute.position.set(CX, CY, HZ_ + 0.1);
  group.add(hour, minute);

  const radar = new THREE.Group();
  const rb = new G.Batch(M);
  rb.rbox('clayLight', 3.8, 0.32, 0.4, 0, -0.16, 0, 0, 0.06);        // the antenna bar
  rb.box('metal', 0.5, 0.25, 0.5, -1.55, 0.16, 0);                    // counterweight
  rb.box('signal', 3.6, 0.05, 0.1, 0, 0.16, 0.12);                    // thin yellow stripe along the bar
  rb.box('metal', 0.3, 0.5, 0.3, 0, -0.5, 0);                         // hub
  rb.build(radar);
  radar.position.set(TX, RY + 1.5, TZ);
  group.add(radar);

  function update(time) {
    // Minute hand: one turn in 12 s. Hour hand: twelve times slower. Start near ten past ten.
    const m = 0.14 + time / 12;
    minute.rotation.z = -m * Math.PI * 2;
    hour.rotation.z = -((10 + 0.14) / 12 + time / 144) * Math.PI * 2;
    radar.rotation.y = (time / 8) * Math.PI * 2;                     // radar arm: one turn in 8 s
  }
  update(0);

  return { group, anchor: new THREE.Vector3(TX, 13.4, TZ), update };
}
