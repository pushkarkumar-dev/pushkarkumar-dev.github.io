// Station 6, "Carriers: 15+ partners". Not one of the built systems, so no yellow.
//
// Behind the lane: a road overpass on the left that carries trucks over the flow strip, up a ramp from
// the back-left corner, across the deck and round a turning bulb at its front, then back down; and an
// air-cargo apron on the right with one parked freighter and a control tower with a lit cab.
//
// Local space: footprint 16 x 16 centred on the origin, ground at y = 0, front toward +Z.
export default function build(ctx) {
  const { THREE, M, G } = ctx;
  const group = new THREE.Group();
  const b = new G.Batch(M);          // static parts, merged: one draw call per material
  const kit = new G.Kit(M);          // the trucks, instanced and moved every frame

  // --- ground: a slab behind the lane, a low apron in front, a pale pad for the aircraft
  const SL = 0.3, AY = SL + 0.08;
  b.box('clayDark', 16, SL, 6.2, 0, 0, -4.9);
  b.box('paper', 16, 0.05, 0.1, 0, SL, -1.86);                    // painted edge along the lane
  b.rbox('clayLight', 7.6, 0.08, 6.0, 4.1, SL, -4.9, 0, 0.03);     // the apron
  b.box('clayDark', 16, 0.2, 5.6, 0, 0, 5.0);

  // =================================================================== overpass
  const XS = -1.8, DY = 2.4, RY = 0.4;                            // deck centre x, deck top, road top at the ramp foot
  const P0 = [XS, -2.0], P1 = [-6.2, -4.2];
  const H = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]);
  const ux = (P1[0] - P0[0]) / H, uz = (P1[1] - P0[1]) / H;       // down the ramp
  const ryR = Math.atan2(-uz, ux), pitch = Math.atan2(RY - DY, H), RL = Math.hypot(H, DY - RY);

  // deck over the lane: a pale girder with a dark road sheet, a kerb all round, turning bulb at the front
  b.box('clayLight', 3.0, 0.34, 4.6, XS, DY - 0.4, 0.3);
  b.box('clayDark', 2.7, 0.06, 4.6, XS, DY - 0.06, 0.3);
  b.cyl('clayLight', 1.5, 0.34, XS, DY - 0.4, 2.2, { seg: 28 });
  b.cyl('clayDark', 1.35, 0.06, XS, DY - 0.06, 2.2, { seg: 28 });
  b.cyl('clayLight', 1.5, 0.34, P0[0], DY - 0.4, P0[1], { seg: 28 });  // landing where deck meets ramp
  b.cyl('clayDark', 1.35, 0.06, P0[0], DY - 0.06, P0[1], { seg: 28 });
  b.box('clay', 2.2, 0.3, 4.2, XS, DY - 0.7, 0.3);                  // girder under the deck
  const kerb = [[XS - 1.5, -1.9], ...G.arc(XS, 2.2, 1.5, -Math.PI / 2, Math.PI / 2, 14), [XS + 1.5, -1.9]];
  b.add('clayLight', G.sweep([[0, 0], [0, 0.28], [0.14, 0.28], [0.14, 0]], kerb, { y: DY }));
  for (let z = -1.4; z < 3.0; z += 0.9) b.box('paper', 0.06, 0.02, 0.45, XS, DY, z);    // centre dashes

  // piers: four columns just outside the lane, and under the ramp
  for (const [px, pz] of [[XS - 1.15, -2.35], [XS + 1.15, -2.35], [XS - 1.15, 2.35], [XS + 1.15, 2.35]]) b.box('clay', 0.5, DY - 0.7 - SL, 0.5, px, SL, pz);

  // ramp: down to the back-left corner and into a portal
  const tiltBox = (m, w, hh, d, t, lat, up) => {
    const cx = P0[0] + (P1[0] - P0[0]) * t, cz = P0[1] + (P1[1] - P0[1]) * t;
    const px = cx + lat * (-uz), pz = cz + lat * ux;                 // lateral offset, to the right of travel down the ramp
    b.add(m, new THREE.BoxGeometry(w, hh, d), G.placeR(px, DY + (RY - DY) * t + up, pz, 0, ryR, pitch));
  };
  tiltBox('clayLight', RL, 0.34, 3.0, 0.5, 0, -0.23);
  tiltBox('clayDark', RL, 0.06, 2.7, 0.5, 0, -0.03);
  for (const s of [-1, 1]) tiltBox('clayLight', RL, 0.28, 0.14, 0.5, s * 1.43, 0.14);
  for (const t of [0.35, 0.7]) {
    const top = DY + (RY - DY) * t - 0.4;
    const cx = P0[0] + (P1[0] - P0[0]) * t, cz = P0[1] + (P1[1] - P0[1]) * t;
    b.box('clay', 0.5, top - SL, 2.4, cx, SL, cz, ryR);
  }
  {
    const bx = P1[0] + ux * 0.65, bz = P1[1] + uz * 0.65;
    b.box('clayLight', 1.2, 1.9, 3.0, bx, SL, bz, ryR);              // portal block the road runs into
    b.box('clayDark', 1.5, 0.12, 3.3, bx, SL + 1.9, bz, ryR);        // roof slab
    for (const s of [-1, 1]) {                                        // one dark door and lit lintel per lane
      const fx = P1[0] + ux * 0.04 + (-uz) * s * 0.75, fz = P1[1] + uz * 0.04 + ux * s * 0.75;
      b.box('clayDark', 0.06, 1.35, 1.1, fx, SL + 0.08, fz, ryR);
      b.box('lamp', 0.07, 0.1, 1.0, fx, SL + 1.5, fz, ryR);
    }
  }

  // =================================================================== air apron
  const PX = 5.1, PZ = -4.9, PRY = -0.46;
  const pc = Math.cos(PRY), ps = Math.sin(PRY);
  const pl = (lx, lz) => [PX + lx * pc + lz * ps, PZ - lx * ps + lz * pc];      // plane frame to station frame
  const pbox = (m, w, h, d, lx, y, lz, dy = 0) => { const [x, z] = pl(lx, lz); b.box(m, w, h, d, x, y, z, PRY + dy); };
  const pAdd = (m, geo, lx, y, lz, rx, rz, dy = 0) => { const [x, z] = pl(lx, lz); b.add(m, geo, G.placeR(x, y, z, rx, PRY + dy, rz)); };
  const Y0 = AY;
  // fuselage and nose
  pAdd('clayLight', new THREE.CapsuleGeometry(0.8, 4.4, 6, 18), 0, Y0 + 1.7, 0, 0, Math.PI / 2);
  pbox('glass', 0.6, 0.26, 0.9, 2.0, Y0 + 2.3, 0);                                 // cockpit glazing
  pbox('glass', 0.05, 0.22, 0.5, 2.55, Y0 + 1.95, 0.45);
  pAdd('clayLight', new THREE.CylinderGeometry(0.3, 0.76, 1.5, 14), -2.9, Y0 + 2.0, 0, 0, Math.PI / 2 - 0.22);   // tail cone, swept up
  pbox('clayDark', 1.2, 0.7, 0.04, -0.8, Y0 + 1.35, 0.72);                         // cargo door
  pbox('lamp', 0.9, 0.06, 0.04, 1.0, Y0 + 1.75, 0.78);                             // a lit window strip
  // wings, high on the fuselage, swept, with four engines
  const sw = Math.atan2(0.85, 2.5), wl = Math.hypot(0.85, 2.5);
  for (const s of [-1, 1]) {
    pbox('paper', 1.2, 0.14, wl, -0.32, Y0 + 2.0, s * 1.95, -s * sw);
    for (const lz of [1.45, 2.55]) {
      const lx = 0.1 - (lz - 0.7) * 0.34 + 0.55;
      pAdd('metal', new THREE.CylinderGeometry(0.22, 0.22, 1.0, 12), lx, Y0 + 1.55, s * lz, 0, Math.PI / 2);
      pAdd('clayDark', new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), lx + 0.51, Y0 + 1.55, s * lz, 0, Math.PI / 2);
      pbox('metal', 0.2, 0.35, 0.12, lx - 0.1, Y0 + 1.7, s * lz);                   // pylon
    }
    pbox('lamp', 0.1, 0.1, 0.1, -0.75, Y0 + 2.14, s * 3.2);                         // wing-tip lights
    pbox('paper', 0.7, 0.1, 1.2, -3.0, Y0 + 3.6, s * 0.7);                         // tailplane, T-tail
    for (const lz of [0.55]) {                                                      // main gear: strut and a pair of wheels
      pbox('metal', 0.12, 0.9, 0.12, -0.4, Y0 + 0.3, s * lz);
      pAdd('clayDark', new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12), -0.4, Y0 + 0.24, s * (lz + 0.05), Math.PI / 2, 0);
    }
  }
  pbox('paper', 1.0, 1.65, 0.14, -2.95, Y0 + 2.0, 0);                                // fin
  pbox('metal', 0.12, 0.9, 0.12, 2.2, Y0 + 0.3, 0);                                 // nose gear
  pAdd('clayDark', new THREE.CylinderGeometry(0.2, 0.2, 0.16, 12), 2.2, Y0 + 0.2, 0, Math.PI / 2, 0);
  // stand markings and ground equipment
  { const [x0, z0] = pl(2.2, 0), [x1, z1] = pl(5.6, 0);
    b.beam('paper', 0.07, x0, AY, z0, x1, AY, z1);
    const [x2, z2] = pl(2.2, 0.0); b.box('paper', 0.9, 0.02, 0.07, x2, AY, z2, PRY);
  }
  { const [x, z] = pl(1.2, 2.9); b.box('clayDark', 1.1, 0.8, 0.8, x, AY, z, PRY + 0.1); }          // freight containers
  { const [x, z] = pl(0.0, 3.3); b.box('clayDark', 1.1, 0.8, 0.8, x, AY, z, PRY - 0.05);
    b.box('clayLight', 1.1, 0.8, 0.8, x, AY + 0.8, z, PRY - 0.05); }
  { const [x, z] = pl(3.4, -1.9);                                                                    // belt loader
    b.box('clay', 1.7, 0.5, 0.6, x, AY + 0.25, z, PRY + 0.6);
    b.box('clayLight', 0.5, 0.5, 0.6, x + 0.5, AY, z, PRY + 0.6); }
  // control tower
  const TX = 0.1, TZ = -7.0;
  b.cyl('clayDark', 0.85, 0.3, TX, SL, TZ, { seg: 10 });
  b.cyl('clayLight', 0.4, 3.9, TX, SL + 0.3, TZ, { seg: 8 });
  for (let k = 0; k < 4; k++) b.box('clay', 0.9, 0.06, 0.9, TX, SL + 1.0 + k * 0.85, TZ, k * 0.4);   // landings
  b.cyl('clayLight', 0.6, 0.45, TX, SL + 4.2, TZ, { r2: 1.1, seg: 12 });       // flared base of the cab
  b.cyl('lamp', 1.1, 0.6, TX, SL + 4.65, TZ, { seg: 12 });                       // the lit cab
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; b.box('clay', 0.08, 0.62, 0.08, TX + Math.sin(a) * 1.1, SL + 4.65, TZ + Math.cos(a) * 1.1); }
  b.cyl('clay', 1.25, 0.16, TX, SL + 5.25, TZ, { r2: 1.15, seg: 12 });
  b.cyl('clayDark', 0.6, 0.2, TX, SL + 5.41, TZ, { r2: 0.1, seg: 12 });
  b.cyl('metal', 0.04, 1.3, TX, SL + 5.6, TZ);
  b.box('lamp', 0.12, 0.12, 0.12, TX, SL + 6.9, TZ);

  // =================================================================== front: kerbs and lamp masts
  b.add('clayLight', G.sweep([[0, 0], [0, 0.18], [0.16, 0.18], [0.16, 0]], G.arc(0, 11.5, 6.5, Math.PI - 0.95, Math.PI + 0.95, 16), { y: 0.2 }));
  b.add('clayLight', G.sweep([[0, 0], [0, 0.18], [0.16, 0.18], [0.16, 0]], G.arc(0, 11.5, 8.4, Math.PI - 0.75, Math.PI + 0.75, 16), { y: 0.2 }));
  for (const [lx, lz] of [[-7.4, 7.3], [7.4, 7.3], [-7.6, -2.3]]) { b.cyl('metal', 0.07, 5.0, lx, 0.2, lz); b.box('lamp', 0.5, 0.1, 0.24, lx, 5.2, lz); }
  for (let i = 0; i < 4; i++) b.cyl('paper', 0.12, 0.4, 4.6 + i * 0.6, 0.2, 5.4, { r2: 0.04, seg: 10 });   // cones
  b.rbox('clayLight', 1.9, 0.9, 0.9, -5.4, 0.2, 5.3, 0.08, 0.06);                 // checkpoint booth
  b.box('lamp', 1.3, 0.18, 0.04, -5.4, 0.72, 5.77, 0.08);

  b.build(group);

  // =================================================================== the trucks: one loop, four trucks
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
  const cargo = box(1.0, 0.85, 0.8, -0.25, 0.2, 0);
  const wheelG = (x, z) => new THREE.CylinderGeometry(0.15, 0.15, 0.1, 10).rotateX(Math.PI / 2).translate(x, 0.15, z);
  const cab = G.mergeGeometries([box(0.5, 0.6, 0.78, 0.5, 0.2, 0), box(1.5, 0.1, 0.5, 0, 0.12, 0),
    wheelG(-0.6, 0.4), wheelG(-0.6, -0.4), wheelG(0.45, 0.4), wheelG(0.45, -0.4)], false);
  kit.def('cargoA', cargo, 'paper').def('cargoB', cargo, 'clayLight').def('cab', cab, 'clayDark');
  const NT = 4;
  for (let i = 0; i < NT; i++) { kit.add(i % 2 ? 'cargoB' : 'cargoA', G.place(0, -9, 0)); kit.add('cab', G.place(0, -9, 0)); }
  const km = kit.build(group);
  for (const m of Object.values(km)) m.frustumCulled = false;

  // the loop as a smoothed polyline [x, y, z]: up the ramp, over the deck, round the bulb, back
  const LN = 0.75;
  const rampPt = (t, sgn) => {                                      // sgn +1: outbound lane, -1: inbound lane
    const cx = P0[0] + (P1[0] - P0[0]) * t, cz = P0[1] + (P1[1] - P0[1]) * t;
    const y = RY + (DY - RY) * (1 - Math.min(t, 1));
    return sgn > 0 ? [cx + LN * uz, y, cz - LN * ux] : [cx - LN * uz, y, cz + LN * ux];
  };
  const raw = [];
  for (const t of [1.2, 1.0, 0.7, 0.4, 0.15, 0]) raw.push(rampPt(t, 1));
  raw.push([XS - LN, DY, -1.0], [XS - LN, DY, 1.0], [XS - LN, DY, 2.2]);
  for (let i = 1; i < 8; i++) { const f = Math.PI * i / 8; raw.push([XS - LN * Math.cos(f), DY, 2.2 + LN * Math.sin(f)]); }
  raw.push([XS + LN, DY, 2.2], [XS + LN, DY, 1.0], [XS + LN, DY, -1.0]);
  for (const t of [0, 0.15, 0.4, 0.7, 1.0, 1.2]) raw.push(rampPt(t, -1));
  let pts = raw;
  for (let it = 0; it < 3; it++) {                                  // Chaikin corner cutting, ends kept
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], c = pts[i + 1];
      out.push(a.map((v, k) => 0.75 * v + 0.25 * c[k]), a.map((v, k) => 0.25 * v + 0.75 * c[k]));
    }
    out.push(pts[pts.length - 1]); pts = out;
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const TOTAL = cum[cum.length - 1];
  const at = (s) => {
    s = Math.min(Math.max(s, 0), TOTAL);
    let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const f = (s - cum[lo]) / (cum[hi] - cum[lo] || 1);
    return pts[lo].map((v, k) => v + (pts[hi][k] - v) * f);
  };
  const SPEED = 1.7;                                                // about 14 s a lap
  const tmp = new THREE.Matrix4();
  function update(time) {
    for (let i = 0; i < NT; i++) {
      const s = (((time * SPEED + i * TOTAL / NT) % TOTAL) + TOTAL) % TOTAL;
      const p = at(s), q = at(s + 0.12), r = at(s - 0.12);
      const dx = q[0] - r[0], dy = q[1] - r[1], dz = q[2] - r[2];
      tmp.copy(G.placeR(p[0], p[1], p[2], 0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz))));
      km[i % 2 ? 'cargoB' : 'cargoA'].setMatrixAt(i >> 1, tmp);
      km.cab.setMatrixAt(i, tmp);
    }
    for (const m of Object.values(km)) m.instanceMatrix.needsUpdate = true;
  }
  update(0);

  return { group, anchor: new THREE.Vector3(1.0, 8.6, -4.5), update };
}
