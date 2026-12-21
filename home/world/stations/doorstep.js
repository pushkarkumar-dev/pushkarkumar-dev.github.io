// Station 9, "Customer email: your package is delayed". The last stop: the customer's home.
// Not one of the built systems, so no yellow.
//
// This station is the END of the route: the flow strip and the parcels stop at the origin and
// shrink to nothing over the last 4 metres, so only x from -8 to 0 of the lane is in use. The
// doormat sits right at the origin with one plain parcel on it. Seen at sunrise, mostly by day, so
// the shapes are calm and friendly and cast long shadows.
//
// Local space: footprint 16 x 16 centred on the origin, ground at y = 0, front toward +Z.
export default function build(ctx) {
  const { THREE, M, G } = ctx;
  const group = new THREE.Group();
  const b = new G.Batch(M);          // static parts, merged: one draw call per material
  const kit = new G.Kit(M);          // pickets, instanced

  // --- the yard: a low lawn slab (lower than the flow strip, so it passes over it) and a painted edge
  b.box('clayDark', 16, 0.1, 12, 0, 0, -2);
  b.box('paper', 16, 0.11, 0.1, 0, 0, 3.9);
  b.box('paper', 16, 0.11, 0.1, 0, 0, -7.95);

  // --- the house: foundation, walls, front trim, a gable roof, a dormer and a chimney
  const HX = 0.5, HZ = -5.6, DX = 0.5;                                // house centre, door x
  const FRONT = -3.05;                                                // z of the front wall (walls are 5.1 deep, centred on HZ)
  b.rbox('clayLight', 9.2, 0.35, 5.5, HX, 0.1, HZ, 0, 0.05);          // foundation
  b.rbox('clayLight', 8.8, 3.3, 5.1, HX, 0.4, HZ, 0, 0.08);           // walls
  b.box('paper', 9.0, 0.12, 0.14, HX, 3.62, FRONT + 0.02);            // eave trim
  b.gable('clayDark', 9.6, 2.4, 6.2, HX, 3.7, HZ);                   // roof
  b.box('clayDark', 9.7, 0.1, 0.18, HX, 3.62, FRONT - 0.5);           // front gutter
  // chimney on the back slope, with a cap and a pot
  b.rbox('clay', 0.95, 2.9, 0.95, -2.0, 4.3, -6.6, 0, 0.05);
  b.box('clayDark', 1.2, 0.16, 1.2, -2.0, 7.2, -6.6);
  b.cyl('clayLight', 0.16, 0.35, -2.0, 7.36, -6.6);
  // dormer on the front slope, with its own lit window
  b.box('clay', 1.7, 1.15, 1.1, 3.0, 4.15, -4.4);
  b.gable('clayDark', 2.1, 0.7, 1.7, 3.0, 5.3, -4.55);
  b.box('paper', 1.0, 0.8, 0.06, 3.0, 4.35, -3.82);
  b.box('lamp', 0.8, 0.6, 0.06, 3.0, 4.45, -3.79);
  b.box('clayDark', 0.05, 0.6, 0.07, 3.0, 4.45, -3.78);
  // front windows: pale frame, lit pane, dark mullions, sill
  for (const wx of [-2.5, 3.5, -0.9]) {
    const small = wx === -0.9;
    const w = small ? 0.6 : 1.2, h = small ? 0.9 : 1.35, y = small ? 1.55 : 1.25;
    b.box('paper', w + 0.2, h + 0.2, 0.06, wx, y - 0.1, FRONT + 0.02);
    b.box('lamp', w, h, 0.06, wx, y, FRONT + 0.05);
    b.box('clayDark', 0.05, h, 0.07, wx, y, FRONT + 0.06);
    if (!small) b.box('clayDark', w, 0.05, 0.07, wx, y + h / 2 - 0.02, FRONT + 0.06);
    b.box('paper', w + 0.4, 0.1, 0.22, wx, y - 0.2, FRONT + 0.08);
  }
  // door with a transom, knob and a lit porch lamp beside it
  b.box('paper', 1.3, 2.4, 0.07, DX, 0.4, FRONT + 0.02);
  b.box('clay', 1.0, 2.15, 0.1, DX, 0.4, FRONT + 0.06);
  b.box('lamp', 0.6, 0.35, 0.06, DX, 1.9, FRONT + 0.12);
  b.cyl('metal', 0.05, 0.06, DX + 0.3, 1.35, FRONT + 0.11, { seg: 10 });
  b.box('lamp', 0.22, 0.34, 0.2, DX - 1.0, 1.9, FRONT + 0.1);         // porch lamp
  b.box('metal', 0.3, 0.06, 0.26, DX - 1.0, 2.24, FRONT + 0.1);

  // --- porch: deck, two posts, a little gabled roof, a step
  b.box('clayLight', 3.2, 0.32, 1.3, DX, 0.1, FRONT + 0.65);
  b.box('clayLight', 1.8, 0.2, 0.35, DX, 0.1, FRONT + 1.45);          // step
  for (const px of [DX - 1.4, DX + 1.4]) {
    b.box('paper', 0.2, 2.4, 0.2, px, 0.42, FRONT + 1.15);
    b.box('paper', 0.3, 0.1, 0.3, px, 0.42, FRONT + 1.15);
  }
  b.gable('clayDark', 1.9, 0.95, 3.6, DX, 2.85, FRONT + 0.65, Math.PI / 2);   // ridge runs front to back
  b.box('paper', 3.1, 0.1, 0.14, DX, 2.78, FRONT + 1.3);
  // planter and a rounded shrub either side of the porch
  for (const [sx, r] of [[-1.35, 0.42], [2.4, 0.36]]) {
    b.add('clayLight', new THREE.SphereGeometry(r, 16, 12), G.place(DX + sx, 0.1 + r * 0.9, FRONT + 0.5, 0, 1, 0.85, 1));
  }

  // --- the doormat at the origin, the parcel on it, and pavers leading from the gate
  b.box('paper', 1.5, 0.08, 1.0, 0.45, 0.1, 0);                         // doormat (top at 0.18, above the strip's end)
  b.box('clayLight', 0.62, 0.52, 0.5, 0.45, 0.18, 0.0, 0.25);           // the parcel
  b.box('paper', 0.12, 0.53, 0.52, 0.45, 0.18, 0.0, 0.25);              // tape
  const pav = [[0.5, -1.0], [1.05, 0.95], [1.5, 1.75], [2.0, 2.55], [2.55, 3.1]];
  for (const [px, pz] of pav) b.box('paper', 0.75, 0.05, 0.52, px, 0.1, pz, -0.35);

  // --- mailbox on a post, flag up, an envelope leaning in it
  const MX = 4.6, MZ = 0.9;
  b.cyl('clayDark', 0.07, 1.15, MX, 0.1, MZ, { seg: 10 });
  b.rbox('clayLight', 0.5, 0.42, 0.85, MX, 1.2, MZ, 0, 0.1);
  b.box('clayDark', 0.4, 0.3, 0.05, MX, 1.26, MZ + 0.43);               // open front
  b.box('paper', 0.04, 0.5, 0.04, MX + 0.31, 1.3, MZ - 0.1);            // flag arm
  b.box('clayLight', 0.26, 0.14, 0.03, MX + 0.44, 1.7, MZ - 0.1);       // flag
  b.add('paper', new THREE.BoxGeometry(0.34, 0.03, 0.26), G.placeR(MX - 0.02, 1.62, MZ + 0.5, 0.0, 0.0, 0.0, 1, 1, 1)); // envelope sticking out of the slot
  b.add('paper', new THREE.BoxGeometry(0.34, 0.025, 0.46), G.placeR(MX - 0.04, 1.52, MZ + 0.5, 0.5, 0.0, 0.18));        // envelope, leaning

  // --- low picket fence along the front and down the right side, a gap at the gate
  const FZ = 3.5, pk = new THREE.BoxGeometry(0.13, 0.78, 0.05);
  kit.def('picket', pk, 'paper');
  for (let x = -7.6; x <= 7.65; x += 0.42) {
    if (x > 2.0 && x < 3.5) continue;                                   // gate gap
    kit.add('picket', G.place(x, 0.1 + 0.39, FZ));
  }
  for (let z = FZ - 0.42; z > -2.0; z -= 0.42) kit.add('picket', G.place(7.65, 0.1 + 0.39, z, Math.PI / 2));
  for (const y of [0.3, 0.62]) {
    b.beam('clayLight', 0.06, -7.7, y + 0.1, FZ - 0.04, 2.0, y + 0.1, FZ - 0.04);
    b.beam('clayLight', 0.06, 3.5, y + 0.1, FZ - 0.04, 7.7, y + 0.1, FZ - 0.04);
    b.beam('clayLight', 0.06, 7.6, y + 0.1, FZ - 0.04, 7.6, y + 0.1, -2.0);
  }
  for (const gx of [1.95, 3.55]) b.box('clayLight', 0.2, 0.95, 0.2, gx, 0.1, FZ);   // gate posts
  b.box('lamp', 0.12, 0.1, 0.12, 1.95, 1.05, FZ);
  b.box('lamp', 0.12, 0.1, 0.12, 3.55, 1.05, FZ);

  // --- two trees: a trunk and a few overlapping rounded canopies (clay tones, no green)
  function tree(tx, tz, h, r, s) {
    b.add('clayDark', new THREE.CylinderGeometry(0.16 * s, 0.26 * s, h, 10), G.place(tx, 0.1 + h / 2, tz));
    b.add('clay', new THREE.SphereGeometry(r, 22, 16), G.place(tx, h + r * 0.35, tz, 0, 1, 0.9, 1));
    b.add('clayLight', new THREE.SphereGeometry(r * 0.62, 18, 12), G.place(tx + r * 0.65, h + r * 0.05, tz + r * 0.35));
    b.add('clay', new THREE.SphereGeometry(r * 0.55, 18, 12), G.place(tx - r * 0.6, h + r * 0.15, tz - r * 0.2));
    b.add('clayDark', new THREE.CylinderGeometry(0.06 * s, 0.1 * s, h * 0.35, 8), G.placeR(tx + 0.15, 0.1 + h * 0.62, tz, 0, 0, -0.7));   // a branch
  }
  tree(-6.0, -4.6, 3.0, 1.9, 1.0);
  tree(6.7, -4.4, 2.2, 1.45, 0.8);

  b.build(group);
  kit.build(group);

  // --- moving part: a slow weather vane on the ridge (one turn in 16 s)
  const vane = new THREE.Group();
  const vb = new G.Batch(M);
  vb.cyl('metal', 0.04, 0.55, 0, -0.55, 0, { seg: 8 });
  vb.box('metal', 0.9, 0.05, 0.05, 0, 0.0, 0);                          // arm, pointing along x
  vb.box('metal', 0.28, 0.26, 0.04, 0.5, -0.1, 0);                       // arrow head
  vb.box('metal', 0.24, 0.3, 0.04, -0.52, -0.1, 0);                      // tail
  vb.build(vane);
  vane.position.set(HX + 2.6, 6.1 + 0.55, HZ);
  group.add(vane);
  vane.children.forEach((m) => { m.castShadow = true; });
  // the post it stands on is part of the vane group, so it turns with it

  function update(time) {
    vane.rotation.y = (time / 16) * Math.PI * 2;
  }
  update(0);

  return { group, anchor: new THREE.Vector3(HX, 8.6, HZ), update };
}
