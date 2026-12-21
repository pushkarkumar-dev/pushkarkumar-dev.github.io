// Station 3, "Checkout: a buyer pays". Not one of the built systems, so no yellow.
//
// A small corner shop on the left (striped awning, a big lit display window, a door, a blank roof
// sign) and, beside it, the hero: a payment terminal five metres tall, with a pale screen, a keypad
// and a card reader. A card dips into the reader and a paper receipt slides out of the top and
// back in.
//
// Local space: footprint 16 x 16 centred on the origin, front toward +Z. The lane (z = 0) stays
// clear; the awning edge stops at z = -1.9 and everything in front of the lane is low.
export default function build(ctx) {
  const { THREE, M, G } = ctx;
  const group = new THREE.Group();
  const b = new G.Batch(M);          // static parts, merged
  const kit = new G.Kit(M);          // repeated parts, instanced

  const SL = 0.2;                    // top of the slab the shop and terminal stand on

  // --- yards: a slab behind the lane and a low apron in front of it
  b.box('clayDark', 16, SL, 6.2, 0, 0, -4.9);
  b.box('paper', 16, 0.05, 0.1, 0, SL, -1.84);
  b.box('clayDark', 16, 0.2, 5.8, 0, 0, 4.9);

  // --- the shop: body, roof edge, window, door
  const SX = -4.2, SW = 6.8, ZB = -7.4, ZF = -3.4, SH = 3.4;
  b.box('clayLight', SW, SH, ZF - ZB, SX, SL, (ZB + ZF) / 2);                  // body
  b.box('clay', SW + 0.2, 0.14, ZF - ZB + 0.2, SX, SL + SH, (ZB + ZF) / 2);    // roof slab
  for (const [w, d, x, z] of [[SW + 0.2, 0.2, SX, ZF + 0.0], [SW + 0.2, 0.2, SX, ZB], [0.2, ZF - ZB, SX - SW / 2, (ZB + ZF) / 2], [0.2, ZF - ZB, SX + SW / 2, (ZB + ZF) / 2]]) {
    b.box('clay', w, 0.4, d, x, SL + SH + 0.14, z);                                  // parapet
  }
  b.box('clay', SW + 0.04, 0.45, 0.06, SX, SL, ZF + 0.02);                         // base band
  b.box('paper', SW + 0.04, 0.05, 0.07, SX, SL + SH - 0.45, ZF + 0.02);            // paint line under the roof

  // display window: a big pale-lit pane with a frame, mullions and shelves behind the glass
  const WX = -5.6;
  b.box('clay', 3.7, 0.12, 0.14, WX, SL + 0.7, ZF + 0.04);                          // sill
  b.box('clay', 3.7, 0.12, 0.14, WX, SL + 2.5, ZF + 0.04);                          // head
  for (const dx of [-1.79, 1.79]) b.box('clay', 0.12, 1.92, 0.14, WX + dx, SL + 0.7, ZF + 0.04);
  b.box('lamp', 3.46, 1.78, 0.06, WX, SL + 0.76, ZF + 0.02);                        // the lit pane
  for (const dx of [-0.6, 0.6]) b.box('clayLight', 0.07, 1.78, 0.1, WX + dx, SL + 0.76, ZF + 0.06);   // mullions
  for (const y of [1.2, 1.75]) b.box('clay', 3.4, 0.06, 0.1, WX, SL + y, ZF + 0.08);                  // shelves
  for (const [dx, y, w, h] of [[-1.2, 1.26, 0.5, 0.4], [-0.1, 1.26, 0.45, 0.3], [1.0, 1.26, 0.5, 0.38], [-0.7, 1.81, 0.5, 0.3], [0.5, 1.81, 0.45, 0.34]]) {
    b.box('clay', w, h, 0.1, WX + dx, SL + y, ZF + 0.07);                                // goods on the shelves
  }

  // door on the side nearest the terminal, with a lit pane and a step
  const DX = -2.4;
  b.box('clay', 1.3, 2.35, 0.14, DX, SL, ZF + 0.04);                                // frame
  b.box('glass', 1.04, 2.2, 0.1, DX, SL, ZF + 0.08);                               // door leaf
  b.box('lamp', 0.8, 1.4, 0.04, DX, SL + 0.6, ZF + 0.14);                          // lit glass
  b.box('paper', 0.06, 0.7, 0.06, DX + 0.4, SL + 0.9, ZF + 0.18);                  // handle
  b.box('paper', 1.5, 0.1, 0.5, DX, SL, ZF + 0.3);                                  // step
  b.box('lamp', 0.55, 0.1, 0.08, DX, SL + 2.5, ZF + 0.1);                          // lamp over the door
  b.box('clayDark', 0.55, 0.3, 0.05, DX + 1.0, SL + 1.5, ZF + 0.04);                // small open sign, blank
  b.box('lamp', 0.45, 0.2, 0.03, DX + 1.0, SL + 1.55, ZF + 0.08);

  // awning: seven pale stripes sloping down toward the lane, a scalloped valance, two posts
  const AY = SL + 3.05, AZ0 = ZF, AP = 1.5, AW = 7.0, NS = 7;
  const sl = Math.atan(0.5 / AP), slen = Math.hypot(AP, 0.5);
  for (let i = 0; i < NS; i++) {
    const x = SX - AW / 2 + (i + 0.5) * (AW / NS);
    const mat = i % 2 ? 'clayLight' : 'paper';
    b.add(mat, new THREE.BoxGeometry(AW / NS, 0.07, slen), G.placeR(x, AY - 0.25, AZ0 + AP / 2, sl, 0, 0));
    b.box(mat, AW / NS, 0.26, 0.05, x, AY - 0.5 - 0.26 + 0.02, AZ0 + AP);
  }
  for (const x of [SX - AW / 2 + 0.1, SX + AW / 2 - 0.1]) b.cyl('metal', 0.04, AY - 0.5 - SL, x, SL, AZ0 + AP - 0.1, { seg: 8 });

  // roof: lit sign block (no text) on two posts, a rooftop unit, a vent
  const GX = -5.0;
  for (const dx of [-1.2, 1.2]) b.box('metal', 0.08, 0.8, 0.08, GX + dx, SL + SH + 0.14, ZB + 1.2);
  b.rbox('clay', 3.6, 1.0, 0.3, GX, SL + SH + 0.94, ZB + 1.2, 0, 0.08);                // sign body
  b.box('lamp', 3.2, 0.62, 0.04, GX, SL + SH + 1.13, ZB + 1.2 + 0.17);                  // the lit face
  b.box('clayLight', 1.3, 0.7, 0.9, -1.8, SL + SH + 0.14, ZB + 1.3);                    // AC unit
  b.cyl('metal', 0.3, 0.04, -1.8, SL + SH + 0.84, ZB + 1.3, { seg: 16 });
  b.cyl('metal', 0.18, 0.5, -2.9, SL + SH + 0.14, ZB + 2.6, { seg: 12 });
  b.cyl('clayDark', 0.24, 0.06, -2.9, SL + SH + 0.64, ZB + 2.6, { seg: 12 });

  // --- the terminal (the hero): pedestal, body, bezel, lit screen, card ledge, keypad, receipt slot
  const TX = 4.4, TZ = -4.7, TD = 0.9;
  const TB = SL + 0.45;                         // body bottom
  const ZFT = TZ + TD / 2;                      // body front face
  b.rbox('clayLight', 3.7, 0.45, 1.9, TX, SL, TZ + 0.2, 0, 0.1);                       // pedestal
  b.rbox('clayLight', 3.0, 4.55, TD, TX, TB, TZ, 0, 0.14);                              // body, top at 5.2
  b.rbox('clayDark', 2.7, 1.85, 0.08, TX, TB + 2.6, ZFT - 0.02, 0, 0.05);               // bezel
  b.box('lamp', 2.4, 1.55, 0.05, TX, TB + 2.75, ZFT + 0.04);                             // the pale screen
  b.box('clayDark', 2.0, 0.2, 0.03, TX, TB + 4.1, ZFT + 0.075);                        // screen: header bar
  for (const [w, y, dx] of [[1.5, 3.75, -0.25], [1.9, 3.5, 0], [1.1, 3.25, -0.45]]) b.box('clay', w, 0.1, 0.03, TX + dx, TB + y, ZFT + 0.075);   // screen: lines
  b.rbox('clayDark', 1.9, 0.3, 0.04, TX, TB + 2.9, ZFT + 0.075, 0, 0.05);              // screen: pay button
  b.rbox('clayLight', 2.5, 0.38, 0.75, TX, TB + 2.2, ZFT + 0.325, 0, 0.08);            // card ledge
  b.box('clayDark', 1.2, 0.03, 0.14, TX, TB + 2.2 + 0.38, ZFT + 0.4);                 // the card slot
  b.box('lamp', 0.5, 0.04, 0.04, TX + 0.85, TB + 2.2 + 0.2, ZFT + 0.71);               // reader light
  b.box('clayDark', 2.5, 1.8, 0.05, TX, TB + 0.25, ZFT - 0.01);                         // keypad plate
  kit.def('key', new THREE.BoxGeometry(0.64, 0.3, 0.1), 'paper');
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) kit.add('key', G.place(TX + (c - 1) * 0.76, TB + 0.5 + r * 0.42 + 0.15, ZFT + 0.06));
  b.box('clayDark', 1.3, 0.04, 0.2, TX, TB + 4.55, TZ);                                 // receipt slot in the top
  b.beam('metal', 0.09, TX - 1.15, TB + 3.4, TZ - 0.45, TX - 1.15, SL, TZ - 2.1);      // back braces
  b.beam('metal', 0.09, TX + 1.15, TB + 3.4, TZ - 0.45, TX + 1.15, SL, TZ - 2.1);
  b.box('clayLight', 3.0, 0.12, 0.12, TX, SL, TZ - 2.1);                                // brace foot
  b.box('lamp', 0.1, 0.5, 0.04, TX - 1.42, TB + 3.7, ZFT + 0.03);                       // status strip on the bezel side

  // --- queue posts beside the terminal, behind the lane
  kit.def('bollard', new THREE.CylinderGeometry(0.09, 0.11, 0.9, 10).translate(0, 0.45, 0), 'metal');
  for (let i = 0; i < 5; i++) kit.add('bollard', G.place(1.9 + i * 1.2, SL, -2.4));
  b.box('clayLight', 4.8, 0.06, 0.06, 4.3, SL + 0.75, -2.4);

  // --- front yard, low: a bench, planters with bushes, a shopping cart, lamp masts
  b.box('clayLight', 1.9, 0.1, 0.5, -2.6, 0.6, 3.5);                                    // bench seat
  b.box('clayLight', 1.9, 0.4, 0.08, -2.6, 0.7, 3.25);                                  // bench back
  for (const dx of [-0.8, 0.8]) b.box('metal', 0.08, 0.6, 0.4, -2.6 + dx, 0.2, 3.5);
  const bush = G.lathe([[0.0, 0.0], [0.45, 0.1], [0.62, 0.35], [0.55, 0.6], [0.3, 0.78], [0.0, 0.82]], 14);
  for (const [px, pz] of [[-6.2, 4.4], [6.3, 4.6], [-0.4, 6.4]]) {
    b.rbox('clayLight', 1.3, 0.5, 0.9, px, 0.2, pz, 0, 0.06);                           // planter
    b.add('clay', bush, G.place(px - 0.2, 0.7, pz));
    b.add('clay', bush, G.place(px + 0.35, 0.7, pz + 0.05, 0, 0.7, 0.8, 0.7));
  }
  b.box('metal', 0.9, 0.05, 0.55, 2.0, 0.5, 4.7);                                      // cart: floor
  for (const [dx, dz] of [[-0.42, -0.25], [0.42, -0.25], [-0.42, 0.25], [0.42, 0.25]]) b.box('metal', 0.04, 0.25, 0.04, 2.0 + dx, 0.2, 4.7 + dz);
  b.box('paper', 0.9, 0.04, 0.04, 2.0, 0.95, 4.7 + 0.275); b.box('paper', 0.9, 0.04, 0.04, 2.0, 0.95, 4.7 - 0.275);
  for (const dz of [-0.275, 0.275]) for (const dx of [-0.45, 0.45]) b.box('paper', 0.04, 0.45, 0.04, 2.0 + dx, 0.5, 4.7 + dz);
  b.box('paper', 0.04, 0.45, 0.55, 1.55, 0.5, 4.7); b.box('paper', 0.04, 0.45, 0.55, 2.45, 0.5, 4.7);
  b.box('clayLight', 0.4, 0.3, 0.4, 2.0, 0.55, 4.7);                                    // a parcel in the cart
  b.box('metal', 0.06, 0.4, 0.06, 1.55, 0.95, 4.7 - 0.3); b.box('paper', 0.06, 0.06, 0.6, 1.55, 1.3, 4.7 - 0.0);
  for (const [lx, lz] of [[-7.5, 7.2], [7.5, 7.2], [7.6, -1.5]]) {
    b.cyl('metal', 0.07, 5.0, lx, 0.2, lz);
    b.box('lamp', 0.5, 0.1, 0.24, lx, 5.2, lz);
  }

  b.build(group);
  kit.build(group);

  // --- moving parts: the card dips into the reader, a paper receipt slides out of the top and back
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.6, 0.05).translate(0, 0.275, 0), M.paper);
  card.castShadow = true; card.receiveShadow = true;
  group.add(card);
  const receipt = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1, 0.03).translate(0, 0.5, 0), M.paper);
  receipt.castShadow = true; receipt.receiveShadow = true;
  receipt.rotation.x = 0.18;                                                             // leans toward the camera
  group.add(receipt);

  const SLOT_Y = TB + 2.2 + 0.38, SLOT_Z = ZFT + 0.4, TOP_Y = TB + 4.55;
  const smooth = (u) => u * u * (3 - 2 * u);
  const ramp = (a, c, u) => smooth(Math.min(1, Math.max(0, (u - a) / (c - a))));
  function update(time) {
    // One cycle of 10 s: the card dips in and out, then the receipt prints, hangs and retracts.
    const c = (time / 10) % 1;
    const dip = ramp(0.06, 0.2, c) * (1 - ramp(0.3, 0.44, c));
    card.position.set(TX, SLOT_Y + 0.6 * (1 - dip) - 0.3 * dip, SLOT_Z);
    const out = ramp(0.46, 0.62, c) * (1 - ramp(0.84, 0.98, c));
    receipt.position.set(TX, TOP_Y, TZ - 0.05);
    receipt.scale.y = Math.max(0.0001, 0.02 + 1.7 * out);
  }
  update(0);

  return { group, anchor: new THREE.Vector3(TX, 7.0, TZ), update };
}
