// The route a package takes: a U-shaped line from the port (station 0) to the doorstep
// (station 9), the flow strip drawn along it, and the parcels that ride it.
//
// Layout, seen from above (X to the right, Z toward the viewer):
//
//   row A, z = -26:   0 ── 1 ── 2 ── 3 ── 4 ─╮      travel: +X
//                                             │      half circle, radius 26, centre (56, 0)
//   row B, z = +26:   9 ── 8 ── 7 ── 6 ── 5 ─╯      travel: -X
//
// Every station sits in its own 16 x 16 footprint, 24 apart, with its local +X along the
// direction of travel. Row B is therefore turned half a circle, and a station's local +Z
// (its front) always faces the inside of the U, where the camera flies.
import * as THREE from 'three/webgpu';
import {
  Fn, float, vec2, vec3, vec4, select, sin, cos, fract, smoothstep, mix, max, abs, color,
  positionLocal, positionWorld, instancedBufferAttribute, uniformArray, fwidth, clamp, uv,
} from 'three/tsl';
import { U, PALETTE, rng } from './kit.js';

export const ROW_Z = 26;          // rows sit at z = -26 and z = +26
export const X0 = -76;            // where the route starts (out at sea)
export const XC = 56;             // x of the half circle's centre
export const SPACING = 24;
export const LANE_Y = 0.14;       // top of the flow strip
export const STRIP_W = 3.0;

export const LA = XC - X0;                      // row A length
export const LC = Math.PI * ROW_Z;              // half circle length
export const LB = XC - (-48);                   // row B length: ends at station 9's centre
export const LENGTH = LA + LC + LB;

export const STATIONS = [
  { id: 'inbound',      name: 'Inbound stock',        meta: 'arrives at a port',         built: false },
  { id: 'inventory',    name: 'Inventory allocation', meta: 'Amazon, 2020–22',           built: true,  href: '#case-inventory' },
  { id: 'fulfillment',  name: 'Fulfillment centers',  meta: 'stock is shelved',          built: false },
  { id: 'checkout',     name: 'Checkout',             meta: 'a buyer pays',              built: false },
  { id: 'fraud',        name: 'Fraud detection',      meta: 'Amazon, 2022–24',           built: true,  href: '#case-fraud' },
  { id: 'carriers-hub', name: 'Carrier integrations', meta: 'TikTok Shop, 2024–now',     built: true,  href: '#case-logistics' },
  { id: 'carriers',     name: 'Carriers',             meta: '15+ partners',              built: false },
  { id: 'tracking',     name: 'Tracking scans',       meta: 'package in transit',        built: false },
  { id: 'delay',        name: 'Delay detection',      meta: 'Amazon, 2016–19',           built: true,  href: '#case-delay' },
  { id: 'doorstep',     name: 'Customer email',       meta: '“Your package is delayed”', built: false },
];

/** World placement of station i: position, rotation about Y, and arc length along the route. */
export function placement(i) {
  if (i < 5) {
    const x = -48 + SPACING * i;
    return { x, z: -ROW_Z, ry: 0, s: x - X0 };
  }
  const x = 48 - SPACING * (i - 5);
  return { x, z: ROW_Z, ry: Math.PI, s: LA + LC + (XC - x) };
}

/** Route position and heading at arc length s, on the CPU (the shader below mirrors it). */
export function routeAt(s) {
  if (s < LA) return { x: X0 + s, z: -ROW_Z, dx: 1, dz: 0 };
  if (s < LA + LC) {
    const th = (s - LA) / ROW_Z;
    return { x: XC + Math.sin(th) * ROW_Z, z: -Math.cos(th) * ROW_Z, dx: Math.cos(th), dz: Math.sin(th) };
  }
  return { x: XC - (s - LA - LC), z: ROW_Z, dx: -1, dz: 0 };
}

// The same route in TSL: returns vec4(x, z, dirX, dirZ).
const routeNode = Fn(([s]) => {
  const th = s.sub(LA).div(ROW_Z);
  const a = vec4(s.add(X0), float(-ROW_Z), 1, 0);
  const c = vec4(sin(th).mul(ROW_Z).add(XC), cos(th).mul(-ROW_Z), cos(th), sin(th));
  const b = vec4(float(XC).sub(s.sub(LA + LC)), float(ROW_Z), -1, 0);
  return select(s.lessThan(LA), a, select(s.lessThan(LA + LC), c, b));
});

const builtS = STATIONS.map((st, i) => (st.built ? placement(i).s : -1)).filter((s) => s >= 0);

/** 0..1: how far inside one of the built stations a point at arc length s is. */
const insideBuilt = Fn(([s]) => {
  const centres = uniformArray(builtS);
  let v = float(0);
  for (let i = 0; i < builtS.length; i++) {
    v = max(v, smoothstep(9.5, 5.5, abs(s.sub(centres.element(i)))));
  }
  return v;
});

/* ---------------------------------------------------------------- the strip */
/** The flow strip: a dark ribbon along the whole route with pale edges and moving dashes. */
export function buildStrip() {
  const pts = [];
  const N = 420;
  for (let i = 0; i <= N; i++) pts.push(routeAt((i / N) * LENGTH));
  const pos = [], uvs = [], idx = [];
  pts.forEach((p, i) => {
    const px = -p.dz, pz = p.dx;                      // left-hand normal of travel
    const s = (i / N) * LENGTH;
    pos.push(p.x + px * STRIP_W / 2, LANE_Y, p.z + pz * STRIP_W / 2, p.x - px * STRIP_W / 2, LANE_Y, p.z - pz * STRIP_W / 2);
    uvs.push(0, s, 1, s);
    if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();

  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 });
  const uvn = uv();
  const across = uvn.x, along = uvn.y;
  const edge = smoothstep(0.035, 0.02, across).add(smoothstep(0.965, 0.98, across));      // two thin edge lines
  const dashPhase = fract(along.mul(0.25).sub(U.time.mul(0.55)));
  const dash = smoothstep(0.0, 0.08, dashPhase).mul(smoothstep(0.42, 0.34, dashPhase))
    .mul(smoothstep(0.46, 0.49, across)).mul(smoothstep(0.54, 0.51, across));             // centre dashes that travel
  const yellowHere = insideBuilt(along);
  const lineCol = mix(color(PALETTE.lampPale), color(PALETTE.signal), yellowHere);
  const lines = clamp(edge.mul(0.55).add(dash), 0, 1);
  m.colorNode = mix(color(0x121B24), lineCol, lines.mul(0.85));
  m.emissiveNode = lineCol.mul(lines).mul(mix(float(0.08), float(0.7), U.night));
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.name = 'flow-strip';
  return mesh;
}

/* ------------------------------------------------------------------ parcels */
/**
 * Parcels are one instanced box whose position is computed in the vertex shader from the
 * clock and a per-instance seed. No per-frame JavaScript, no simulation state: the same time
 * always draws the same frame, which keeps scroll, recordings and reduced motion exact.
 */
export function buildParcels(count = 820, seed = 7) {
  const r = rng(seed);
  const seeds = new Float32Array(count * 4);
  const dims = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    seeds[i * 4] = (i + r() * 0.8) / count;                 // where along the route, evenly spread with jitter
    seeds[i * 4 + 1] = Math.floor(r() * 3) - 1;             // lane: -1, 0, 1
    seeds[i * 4 + 2] = r();                                 // phase for small variations
    seeds[i * 4 + 3] = 0.85 + r() * 0.3;                    // speed factor
    dims[i * 3] = 0.3 + r() * 0.3; dims[i * 3 + 1] = 0.2 + r() * 0.26; dims[i * 3 + 2] = 0.3 + r() * 0.24;
  }
  const aSeed = instancedBufferAttribute(new THREE.InstancedBufferAttribute(seeds, 4));
  const aDim = instancedBufferAttribute(new THREE.InstancedBufferAttribute(dims, 3));

  const SPEED = 3.2;                                        // metres a second along the route
  const s = fract(aSeed.x.add(U.time.mul(SPEED / LENGTH).mul(aSeed.w))).mul(LENGTH).toVar();
  const rt = routeNode(s);
  const dir = vec2(rt.z, rt.w);
  const side = vec2(dir.y.negate(), dir.x);
  // shrink to nothing at both ends, so parcels appear at sea and vanish at the door
  const ends = smoothstep(0, 5, s).mul(smoothstep(LENGTH, LENGTH - 4, s));
  const p = positionLocal.mul(aDim).mul(ends);
  const lane = aSeed.y.mul(0.86);
  const wx = rt.x.add(p.x.mul(dir.x)).add(p.z.mul(side.x)).add(side.x.mul(lane));
  const wz = rt.y.add(p.x.mul(dir.y)).add(p.z.mul(side.y)).add(side.y.mul(lane));
  const wy = p.y.add(aDim.y.mul(0.5).mul(ends)).add(LANE_Y);

  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.7, flatShading: true });
  m.positionNode = vec3(wx, wy, wz);
  const yellow = insideBuilt(s).toVar();
  const base = mix(color(0xD9DFE4), color(PALETTE.signal), yellow);
  m.colorNode = base;
  // By night parcels read as moving lights; by day they are plain boxes.
  m.emissiveNode = base.mul(mix(float(0.03), mix(float(0.2), float(0.85), yellow), U.night));

  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, count);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.name = 'parcels';
  return mesh;
}

/* -------------------------------------------------------------------- ground */
/** Ground in the page's own colours, unlit so that by day it is exactly the page's paper. */
export function buildGround() {
  const group = new THREE.Group();
  const g = new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2);

  const m = new THREE.MeshBasicNodeMaterial();
  const cell = positionWorld.xz.div(8);                                   // one cell = 8 m, the station module
  const d = abs(fract(cell.sub(0.5)).sub(0.5)).div(fwidth(cell));
  const line = float(1).sub(clamp(d.x.min(d.y), 0, 1));
  const far = smoothstep(260, 90, positionWorld.xz.length());             // grid fades out with distance
  const groundCol = mix(color(PALETTE.night), color(PALETTE.paper), U.dawn);
  const lineCol = mix(color(0x1D2B3A), color(0xD3D8DD), U.dawn);
  m.colorNode = mix(groundCol, lineCol, line.mul(far).mul(0.9));
  m.fog = false;                                                          // far ground already equals the background
  const ground = new THREE.Mesh(g, m);
  ground.position.y = 0;
  ground.name = 'ground';
  group.add(ground);

  // Shadows fall on the page: a shadow-only plane just above the ground.
  const sm = new THREE.ShadowNodeMaterial({ color: PALETTE.ink });
  sm.opacityNode = mix(float(0.55), float(0.26), U.dawn);
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(420, 260).rotateX(-Math.PI / 2), sm);
  catcher.position.y = 0.02;
  catcher.receiveShadow = true;
  catcher.name = 'shadow-catcher';
  group.add(catcher);
  return group;
}

/** A soft pool of yellow light on the ground under a built station (drawn, not lit). */
export function buildPool(glow) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const r = uv().sub(0.5).length().mul(2);
  const fall = smoothstep(1.0, 0.0, r);
  m.colorNode = color(PALETTE.signal).mul(fall.mul(fall).mul(0.2)).mul(U.night).mul(glow);
  m.fog = false;                                   // fog on an additive layer would add the fog colour to the ground
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), m);
  mesh.position.y = 0.05;
  mesh.renderOrder = 2;
  mesh.name = 'pool';
  return mesh;
}

/**
 * Lights of other yards, far off in the dark: they give the night its size. Unlit, so by day
 * each one is exactly the ground colour and disappears.
 */
export function buildFarLights(seed = 5) {
  const r = rng(seed);
  const mats = [];
  const m4 = new THREE.Matrix4();
  for (let c = 0; c < 64; c++) {
    const ang = r() * Math.PI * 2, rad = 120 + r() * 230;
    const cx = Math.cos(ang) * rad + 10, cz = Math.sin(ang) * rad;
    if (Math.hypot(cx + 126, cz - 66) < 110) continue;             // keep clear of where the wide shot stands
    const n = 8 + Math.floor(r() * 20);
    for (let i = 0; i < n; i++) {
      const s = 0.16 + r() * 0.26;
      m4.makeScale(s * (1 + r() * 2), s, s).setPosition(cx + (r() - 0.5) * 34, 0.3 + r() * r() * 3.2, cz + (r() - 0.5) * 26);
      mats.push(m4.clone());
    }
  }
  const m = new THREE.MeshBasicNodeMaterial();
  const groundCol = mix(color(PALETTE.night), color(PALETTE.paper), U.dawn);
  // Dimmer with distance, by hand: scene fog would erase them entirely.
  const far = smoothstep(430, 140, positionWorld.xz.length());
  m.colorNode = mix(groundCol, color(PALETTE.lampPale), U.night.mul(U.night).mul(far).mul(0.6));
  m.fog = false;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, mats.length);
  mats.forEach((mm, i) => mesh.setMatrixAt(i, mm));
  mesh.frustumCulled = false;
  mesh.name = 'far-lights';
  return mesh;
}
