// Station 0, "Inbound stock: arrives at a port". Not one of the built systems, so no yellow.
// This file is also the reference for how a station is written: read it before writing another.
//
// Local space: footprint 16 x 16 centred on the origin, ground at y = 0, front toward +Z (the
// camera stands at about (6, 13, 34) looking at (0, 4.5, 0)). Parcels ride the flow strip along
// z = 0 from x = -8 to x = +8, about 3 wide and 0.14 high: keep that lane clear up to y = 1.4,
// or span it. Put the main mass behind the lane (z < -1.8) and low things in front of it.
export default function build(ctx) {
  const { THREE, M, G } = ctx;
  const group = new THREE.Group();
  const b = new G.Batch(M);          // static parts, merged: one draw call per material
  const kit = new G.Kit(M);          // repeated parts, instanced: one draw call per part

  // --- quay: a low slab behind the lane and a yard in front of it
  b.box('clayDark', 16, 0.5, 6.4, 0, 0, -4.9);
  b.box('paper', 16, 0.06, 0.12, 0, 0.5, -1.76);                 // painted quay edge
  b.box('clayDark', 16, 0.3, 5.6, 0, 0, 5.0);

  // --- the ship, moored along the back of the quay
  b.rbox('clay', 13.4, 1.7, 3.0, -0.8, 0.2, -6.3, 0, 0.3);       // hull
  b.box('clayLight', 13.0, 0.12, 2.7, -0.8, 1.9, -6.3);          // deck line
  b.rbox('clayLight', 1.7, 3.1, 2.5, -6.4, 2.0, -6.3, 0, 0.15);  // bridge
  b.box('lamp', 1.74, 0.34, 2.1, -6.4, 4.3, -6.3);               // bridge windows
  b.cyl('metal', 0.07, 1.5, -6.4, 5.1, -6.3);                    // mast
  b.box('lamp', 0.16, 0.16, 0.16, -6.4, 6.6, -6.3);

  // --- containers: one box geometry, three tones, placed as instances
  const cGeo = new G.RoundedBoxGeometry(2.3, 0.98, 0.98, 1, 0.05);
  kit.def('c-a', cGeo, 'clay').def('c-b', cGeo, 'clayLight').def('c-c', cGeo, 'clayDark');
  const tone = () => ['c-a', 'c-b', 'c-c'][Math.floor(ctx.rng() * 3)];
  for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 2; iz++) {
    const h = 1 + Math.floor(ctx.rng() * 3);                       // deck stacks, 1 to 3 high
    for (let iy = 0; iy < h; iy++) kit.add(tone(), G.place(-3.6 + ix * 2.45, 2.5 + iy, -6.85 + iz * 1.05));
  }
  // Yard stacks in front of the lane. Anything in front must stay low enough for the camera to see
  // the parcels over it: no taller than about a third of its distance from the lane.
  for (let ix = 0; ix < 6; ix++) for (let iz = 0; iz < 3; iz++) {
    if (ctx.rng() < 0.2) continue;                                 // gaps
    const h = iz === 2 ? 1 + Math.floor(ctx.rng() * 2) : 1;        // only the front row goes two high
    for (let iy = 0; iy < h; iy++) kit.add(tone(), G.place(-6.4 + ix * 2.5, 0.8 + iy, 4.3 + iz * 1.12));
  }

  // --- the gantry crane: legs either side of the lane, boom reaching out over the ship
  const X = 2.2, TOP = 9.6;
  for (const lx of [X - 1.5, X + 1.5]) {
    b.beam('metal', 0.36, lx, 0.5, -3.4, lx, TOP, -3.4);
    b.beam('metal', 0.36, lx, 0.3, 2.3, lx, TOP, 2.3);
    b.beam('metal', 0.18, lx, 3.2, -3.4, lx, TOP - 0.4, 2.3);     // diagonal brace
    b.beam('metal', 0.3, lx, TOP, -9.2, lx, TOP, 3.2);             // boom rails
    b.beam('metal', 0.12, lx, TOP + 2.6, -3.4, lx, TOP, -9.0);     // back stays
    b.beam('metal', 0.12, lx, TOP + 2.6, -3.4, lx, TOP, 3.0);
    b.beam('metal', 0.2, lx, TOP, -3.4, lx, TOP + 2.6, -3.4);      // A-frame post
  }
  for (const z of [-9.2, -6.3, -3.4, -0.5, 2.3, 3.2]) b.beam('metal', 0.2, X - 1.5, TOP, z, X + 1.5, TOP, z);
  for (const y of [3.4, 6.4]) for (const z of [-3.4, 2.3]) b.beam('metal', 0.2, X - 1.5, y, z, X + 1.5, y, z);   // portal ties
  b.beam('metal', 0.16, X - 1.5, TOP + 2.6, -3.4, X + 1.5, TOP + 2.6, -3.4);
  b.rbox('clayLight', 1.7, 1.3, 1.5, X, TOP + 0.2, 1.2, 0, 0.1);   // machinery house
  b.box('lamp', 1.2, 0.2, 0.06, X, TOP + 0.7, 1.98);

  // --- lamp masts at the yard corners
  for (const [lx, lz] of [[-7.4, 7.3], [7.4, 7.3], [-7.4, -1.4]]) {
    b.cyl('metal', 0.07, 5.2, lx, 0.3, lz);
    b.box('lamp', 0.5, 0.1, 0.24, lx, 5.5, lz);
  }

  b.build(group);
  kit.build(group);

  // --- moving part: the trolley and the container it carries between ship and quay
  const trolley = new THREE.Group();
  const tb = new G.Batch(M);
  tb.box('clayLight', 2.6, 0.3, 1.0, 0, -0.15, 0);                 // trolley
  tb.box('metal', 2.5, 0.12, 1.1, 0, -0.06, 0);
  tb.build(trolley);
  const load = new THREE.Group();
  const lb = new G.Batch(M);
  lb.box('metal', 2.4, 0.14, 1.04, 0, 1.0, 0);                     // spreader
  lb.add('clayLight', cGeo, G.place(0, 0.5, 0));                    // the container
  for (const [cx, cz] of [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]]) lb.beam('paper', 0.03, cx, 1.1, cz, cx, 7, cz);
  lb.build(load);
  trolley.add(load);
  trolley.position.set(X, TOP, -6.3);
  group.add(trolley);

  const smooth = (u) => u * u * (3 - 2 * u);
  function update(time) {
    // One cycle: lift from the ship, travel to the quay, lower, and back. About 14 s.
    const c = (time / 14) % 1;
    const travel = c < 0.5 ? smooth(Math.min(1, Math.max(0, (c - 0.12) / 0.26))) : 1 - smooth(Math.min(1, Math.max(0, (c - 0.62) / 0.26)));
    const lowered = c < 0.5 ? 1 - smooth(Math.min(1, c / 0.12)) * 0.75 + smooth(Math.min(1, Math.max(0, (c - 0.38) / 0.12))) * 0.75
                            : 1 - smooth(Math.min(1, Math.max(0, (c - 0.5) / 0.12))) * 0.75 + smooth(Math.min(1, Math.max(0, (c - 0.88) / 0.12))) * 0.75;
    trolley.position.z = -6.3 + travel * 5.2;
    const drop = 5.6 * lowered;                                     // cable length below the trolley
    load.position.y = -1.6 - drop;
  }
  update(0);

  return { group, anchor: new THREE.Vector3(X, 13.2, -2), update };
}
