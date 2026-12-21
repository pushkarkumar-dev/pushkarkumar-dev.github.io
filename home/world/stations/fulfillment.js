// Station 2, "Fulfillment centers: stock is shelved". Not one of the built systems, so no yellow.
//
// A long warehouse behind the lane: sawtooth roof with a lit clerestory, a raised dock with six
// doors and bumpers on the left, and one bay on the right left open, so tall pallet racking with
// boxes shows inside. A pallet shuttle runs back and forth along the rack aisle. Trailers and
// low pallets stand in the yard in front.
//
// Local space: footprint 16 x 16 centred on the origin, front toward +Z. The lane (z = 0) stays
// clear; everything in front of it is low.
export default function build(ctx) {
  const { THREE, M, G } = ctx;
  const group = new THREE.Group();
  const b = new G.Batch(M);          // static parts, merged
  const kit = new G.Kit(M);          // repeated parts, instanced

  const SL = 0.25;                   // top of the slab the warehouse stands on
  const ZB = -7.8, ZF = -3.4;        // back and front faces of the warehouse
  const HW = 3.9;                    // wall height above the slab
  const OPEN0 = 0.6, OPEN1 = 5.8;    // the open bay, x range

  // --- yards: a slab behind the lane and a low apron in front of it
  b.box('clayDark', 16, SL, 6.2, 0, 0, -4.9);
  b.box('paper', 16, 0.05, 0.1, 0, SL, -1.84);
  b.box('clayDark', 16, 0.2, 5.8, 0, 0, 4.9);

  // --- the shell: back wall, side walls, front wall with the open bay, cornice
  b.box('clay', 15.8, HW, 0.3, 0, SL, ZB + 0.15);
  b.box('clayLight', 0.3, HW, ZF - ZB, -7.75, SL, (ZB + ZF) / 2);
  b.box('clayLight', 0.3, HW, ZF - ZB, 7.75, SL, (ZB + ZF) / 2);
  const lw = OPEN0 + 7.9;                                          // left front wall
  b.box('clayLight', lw, HW, 0.3, -7.9 + lw / 2, SL, ZF - 0.15);
  const rw = 7.9 - OPEN1;                                          // right front wall
  b.box('clayLight', rw, HW, 0.3, OPEN1 + rw / 2, SL, ZF - 0.15);
  b.box('clayLight', OPEN1 - OPEN0, 0.6, 0.3, (OPEN0 + OPEN1) / 2, SL + HW - 0.6, ZF - 0.15);   // lintel over the open bay
  b.box('clay', 16.0, 0.16, 4.7, 0, SL + HW, (ZB + ZF) / 2 - 0.05);                   // roof deck and cornice
  b.box('clay', 16.1, 0.5, 0.06, 0, SL, ZF + 0.02);                                   // base band, front
  b.box('paper', 16.0, 0.05, 0.06, 0, SL + HW - 0.2, ZF + 0.02);                           // paint line under the cornice
  for (const x of [-7.6, 7.6]) b.cyl('metal', 0.06, HW - 0.3, x, SL, ZF + 0.08, { seg: 8 });   // downpipes

  // --- sawtooth roof: three teeth stepping up toward the back, each a slope rising to a vertical
  // glazed face that looks at the lane. The steps let every lit face show above the tooth in front.
  const TW = (ZF - ZB - 0.2) / 3, TL = 15.6, THS = [2.4, 1.95, 1.5];
  const R0 = SL + HW + 0.16;
  for (let k = 0; k < 3; k++) {
    const z0 = ZB + 0.1 + k * TW, TH = THS[k];
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.lineTo(TW, 0); sh.lineTo(TW, TH); sh.lineTo(0, 0);
    b.add('clayLight', new THREE.ExtrudeGeometry(sh, { depth: TL, bevelEnabled: false }), G.place(TL / 2, R0, z0, -Math.PI / 2));
    b.box('lamp', TL - 0.3, 0.42, 0.04, 0, R0 + TH - 0.8, z0 + TW + 0.015);          // lit clerestory
    b.box('paper', TL, 0.07, 0.1, 0, R0 + TH - 0.05, z0 + TW - 0.04);                  // ridge flashing
    for (const x of [-5.4, -1.8, 1.8, 5.4]) b.box('clay', 0.1, 0.5, 0.08, x, R0 + TH - 0.9, z0 + TW + 0.02);   // window mullions
  }
  for (const x of [-6.2, -2.0, 4.2]) {                                  // roof vents on the slope of the first tooth
    b.cyl('metal', 0.24, 0.5, x, R0 + 0.35 + 0.8, ZB + 0.1 + TW * 0.45, { seg: 12 });
    b.cyl('clayDark', 0.3, 0.07, x, R0 + 0.85 + 0.8, ZB + 0.1 + TW * 0.45, { seg: 12 });
  }
  

  // --- the dock on the left: a raised platform, five doors with bumpers, levelers and a canopy
  const DK = 0.8;
  b.box('clayLight', OPEN0 + 7.8, DK, 1.0, -7.8 + (OPEN0 + 7.8) / 2, SL, ZF + 0.5);
  b.box('paper', OPEN0 + 7.8, 0.04, 0.08, -7.8 + (OPEN0 + 7.8) / 2, SL + DK, ZF + 1.0 - 0.04);   // dock edge
  const doorXs = [-6.8, -5.3, -3.8, -2.3, -0.8];
  kit.def('door', new THREE.BoxGeometry(1.1, 1.95, 0.1).translate(0, 0.975, 0), 'clayDark');
  doorXs.forEach((x) => {
    kit.add('door', G.place(x, SL + DK, ZF + 0.05));
    b.box('paper', 1.3, 0.09, 0.14, x, SL + DK + 1.95, ZF + 0.07);                              // door header
    b.box('paper', 1.1, 0.04, 0.55, x, SL + DK, ZF + 0.3);                                      // dock leveler plate
    b.box('lamp', 0.45, 0.07, 0.07, x, SL + DK + 2.35, ZF + 0.05);                              // lamp over each door
    for (const s of [-0.7, 0.7]) b.box('clayDark', 0.18, 0.5, 0.22, x + s, SL + 0.2, ZF + 1.0);    // bumpers on the dock face
  });
  b.box('clayLight', OPEN0 + 7.8, 0.12, 1.5, -7.8 + (OPEN0 + 7.8) / 2, SL + 3.3, ZF + 0.55);   // canopy over the doors
  for (const x of [-7.7, 0.5]) b.box('metal', 0.08, 0.6, 0.08, x, SL + 3.3 - 0.0, ZF + 1.25, 0);
  b.beam('metal', 0.07, -7.4, SL + 3.3, ZF + 1.2, -7.4, SL + 3.9, ZF + 0.1);                  // canopy braces
  b.beam('metal', 0.07, 0.1, SL + 3.3, ZF + 1.2, 0.1, SL + 3.9, ZF + 0.1);

  // --- the open bay: back wall racking, aisle and carton loads
  const ZR = -7.0;                                                  // rack centre line
  const upX = [0.9, 2.1, 3.3, 4.5, 5.7];
  const levels = [0.0, 0.9, 1.7, 2.5];
  for (const x of upX) for (const z of [ZR - 0.45, ZR + 0.45]) b.box('metal', 0.1, 3.2, 0.1, x, SL, z);
  for (const y of [0.9, 1.7, 2.5, 3.2]) for (const z of [ZR - 0.45, ZR + 0.45]) b.box('clayLight', upX[4] - upX[0] + 0.1, 0.1, 0.07, (upX[0] + upX[4]) / 2, SL + y - 0.05, z);
  for (const y of [0.9, 1.7, 2.5]) b.box('lamp', 0.22, 0.05, 0.04, 2.9, SL + y + 0.02, ZR + 0.5);   // slot lamps
  b.box('paper', OPEN1 - OPEN0 - 0.2, 0.02, 0.1, (OPEN0 + OPEN1) / 2, SL, -4.7);                  // aisle edge lines
  b.box('paper', OPEN1 - OPEN0 - 0.2, 0.02, 0.1, (OPEN0 + OPEN1) / 2, SL, -6.2);
  b.box('lamp', 4.6, 0.06, 0.12, 3.2, SL + HW - 0.75, ZF - 0.4);     // aisle lights under the lintel

  kit.def('pallet', new THREE.BoxGeometry(1.0, 0.12, 0.8).translate(0, 0.06, 0), 'clay');
  kit.def('carton', new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 'paper');
  for (let j = 0; j < 4; j++) {
    const cx = (upX[j] + upX[j + 1]) / 2;
    for (const y of levels) {
      if (ctx.rng() < 0.1) continue;
      const base = SL + y + (y > 0 ? 0.05 : 0);
      kit.add('pallet', G.place(cx, base, ZR));
      if (ctx.rng() < 0.4) {
        kit.add('carton', G.place(cx, base + 0.12, ZR, 0, 0.96, 0.5 + ctx.rng() * 0.2, 0.74));
      } else {
        for (const s of [-1, 1]) kit.add('carton', G.place(cx + s * 0.26, base + 0.12, ZR, 0, 0.46, 0.45 + ctx.rng() * 0.25, 0.7));
      }
    }
  }

  // --- yard in front: two trailers, a few loaded pallets, lamp masts. Everything stays low.
  const trailer = (x, z, mat) => {
    b.rbox(mat, 6.0, 1.35, 1.6, x, 0.55, z, 0, 0.08);                                         // box body
    b.box('clayDark', 6.0, 0.18, 1.5, x, 0.4, z);                                             // chassis
    b.box('paper', 5.9, 0.05, 1.64, x, 1.1, z);                                               // stripe
    b.box('metal', 0.1, 0.6, 0.1, x - 2.2, 0.0, z - 0.4); b.box('metal', 0.1, 0.6, 0.1, x - 2.2, 0.0, z + 0.4);   // landing legs
    b.box('paper', 0.06, 1.2, 1.4, x + 3.02, 0.62, z);                                        // rear door panel
    for (let i = 0; i < 6; i++) b.box('clayLight', 0.06, 1.28, 0.05, x - 2.5 + i, 0.58, z + 0.82);   // ribs
    for (const wx of [1.9, 2.6]) for (const wz of [-0.85, 0.85]) {
      b.add('clayDark', new THREE.CylinderGeometry(0.34, 0.34, 0.26, 14), G.placeR(x + wx, 0.34, z + wz, 0, 0, Math.PI / 2));
    }
  };
  trailer(-4.6, 6.4, 'clayLight');
  trailer(4.2, 5.9, 'clay');
  for (const [px, pz, h] of [[-0.6, 4.2, 2], [0.5, 4.5, 1], [-1.7, 3.5, 1], [0.0, 7.2, 1], [-7.0, 3.2, 1], [7.0, 3.4, 1]]) {
    for (let i = 0; i < h; i++) {
      kit.add('pallet', G.place(px, 0.2 + i * 0.7, pz, (ctx.rng() - 0.5) * 0.3));
      kit.add('carton', G.place(px, 0.32 + i * 0.7, pz, (ctx.rng() - 0.5) * 0.3, 0.9, 0.55 + ctx.rng() * 0.1, 0.7));
    }
  }
  for (const [lx, lz] of [[-7.4, 7.3], [7.4, 7.3], [-7.4, -1.4]]) {
    b.cyl('metal', 0.07, 5.2, lx, 0.2, lz);
    b.box('lamp', 0.5, 0.1, 0.24, lx, 5.4, lz);
  }

  b.build(group);
  kit.build(group);

  // --- moving part: a pallet shuttle on the aisle, its carriage lifting a carton at each end
  const AZ = -5.6, XL = 1.5, XR = 5.0;
  const shuttle = new THREE.Group();
  const sb = new G.Batch(M);
  sb.rbox('metal', 0.95, 0.4, 0.7, 0, 0.1, 0, 0, 0.06);                       // body
  sb.box('metal', 0.7, 0.22, 0.5, 0, 0.5, 0.05);                                // motor cover
  sb.box('metal', 0.1, 2.3, 0.1, -0.38, 0.1, -0.32);                            // mast
  sb.box('metal', 0.1, 2.3, 0.1, 0.38, 0.1, -0.32);
  sb.box('metal', 0.86, 0.08, 0.1, 0, 2.3, -0.32);
  sb.build(shuttle);
  const carriage = new THREE.Group();
  const cb = new G.Batch(M);
  cb.box('paper', 0.8, 0.07, 0.8, 0, 0, -0.55);                                     // forks
  cb.box('paper', 0.5, 0.42, 0.5, 0, 0.07, -0.55);                                  // the carton it carries
  cb.build(carriage);
  shuttle.add(carriage);
  group.add(shuttle);

  const smooth = (u) => u * u * (3 - 2 * u);
  const ramp = (a, c, u) => smooth(Math.min(1, Math.max(0, (u - a) / (c - a))));
  const tri = (c, centre, half) => { const d = Math.abs(c - centre); return smooth(Math.max(0, 1 - Math.min(d, 1 - d) / half)); };
  function update(time) {
    // One cycle of 14 s: out to the right end, lift the carton, back to the left end, lift, repeat.
    const c = (time / 14) % 1;
    const x = c < 0.5 ? XL + (XR - XL) * ramp(0.05, 0.4, c) : XR - (XR - XL) * ramp(0.55, 0.9, c);
    shuttle.position.set(x, SL, AZ);
    const lift = Math.max(tri(c, 0.475, 0.06), tri(c, 0.975, 0.06));
    carriage.position.y = 0.2 + lift * 1.6;
  }
  update(0);

  return { group, anchor: new THREE.Vector3(0, 6.5, -5.4), update };
}
