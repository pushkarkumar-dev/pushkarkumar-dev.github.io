// Shared building blocks for the flow world: uniforms, the material set and geometry helpers.
// Units are metres at miniature scale; +Y is up. Everything here runs on WebGPURenderer
// (WebGPU or its WebGL 2 fallback): node materials and TSL only, no GLSL.
import * as THREE from 'three/webgpu';
import * as tsl from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const { uniform, color, mix, float } = tsl;

/* ------------------------------------------------------------------ palette */
export const PALETTE = {
  paper: 0xECEEEF, ink: 0x15202B, ink2: 0x4A5560, rule: 0xC5CBD0, ruleStrong: 0x7D8994,
  signal: 0xFFC628, signalDeep: 0xF2B300,
  night: 0x0B1118, night2: 0x111B26,
  clay: 0x24333F, clayDark: 0x161F29, clayLight: 0x3B4D5E, lampPale: 0xDCE8F5,
};

/* ----------------------------------------------------------------- uniforms */
// One clock and one dawn value for the whole world, so recordings, reduced motion and the
// night-to-day change stay in step everywhere.
export const U = {
  time: uniform(0),     // seconds; frozen under reduced motion
  dawn: uniform(0),     // 0 = night, 1 = day
};
U.night = float(1).sub(U.dawn);

/* ---------------------------------------------------------------- materials */
const std = (hex, roughness = 0.82, metalness = 0) =>
  new THREE.MeshStandardNodeMaterial({ color: hex, roughness, metalness });

function lampMaterial() {
  // Pale windows and lamps: lit at night, plain pale paint by day.
  const m = std(PALETTE.lampPale, 0.6);
  m.emissiveNode = color(PALETTE.lampPale).mul(U.night.mul(0.9));
  return m;
}

/** Yellow for the systems Pushkar built. `glow` is that station's own 0..1 uniform. */
export function signalMaterial(glow) {
  const m = std(PALETTE.signal, 0.55);
  // Emissive stays at or under 1 so the yellow on screen is the brand yellow, not a clipped lemon.
  m.emissiveNode = color(PALETTE.signal).mul(mix(float(0.12), float(0.8), U.night).mul(glow));
  return m;
}

export function makeMaterials() {
  return {
    clay: std(PALETTE.clay),
    clayDark: std(PALETTE.clayDark, 0.9),
    clayLight: std(PALETTE.clayLight, 0.78),
    paper: std(0xD3D9DE, 0.85),                       // small pale details: markings, frames, sails
    metal: std(0x66727E, 0.38, 0.75),
    glass: std(0x0E1822, 0.12, 0.2),
    lamp: lampMaterial(),
    signal: null,                                      // set per built station; null elsewhere
  };
}

/* ------------------------------------------------------------------ helpers */
/** Seeded random numbers in [0, 1). The same seed draws the same world on every load. */
export function rng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();

/** Matrix for a part at (x, y, z), turned `ry` radians about +Y, scaled (sx, sy, sz). */
export function place(x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) {
  _q.setFromEuler(_e.set(0, ry, 0));
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
}

/** Like place(), with a full Euler rotation (rx, ry, rz) for tilted parts. */
export function placeR(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ'));
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
}

/** Lathe from [radius, height] pairs: silos, domes, posts, dishes, wheels. */
export function lathe(points, segs = 24) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segs);
}

/** Points along a circle in the XZ plane; angle 0 is +Z, turning toward +X. */
export function arc(cx, cz, r, a0, a1, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.sin(a) * r, cz + Math.cos(a) * r]); }
  return pts;
}

const norm2 = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };

/**
 * Sweep a 2D profile along a path in the XZ plane with mitred corners: kerbs, rails, walls,
 * gutters. profile: [[offset, height], ...] with offset measured outward from the path (for an
 * open path: the right-hand side of travel; side = -1 flips it).
 */
export function sweep(profile, path, { closed = false, y = 0, side = 1 } = {}) {
  const n = path.length;
  let s = side;
  if (closed) {
    let a = 0;
    for (let i = 0; i < n; i++) { const [x0, z0] = path[i], [x1, z1] = path[(i + 1) % n]; a += x0 * z1 - x1 * z0; }
    s = a > 0 ? -1 : 1;
  }
  const dirs = [];
  for (let i = 0; i < n; i++) {
    const prev = closed ? path[(i - 1 + n) % n] : path[Math.max(i - 1, 0)];
    const next = closed ? path[(i + 1) % n] : path[Math.min(i + 1, n - 1)];
    const cur = path[i];
    const d0 = norm2(cur[0] - prev[0], cur[1] - prev[1]), d1 = norm2(next[0] - cur[0], next[1] - cur[1]);
    const a = (i === 0 && !closed) ? d1 : d0, b = (i === n - 1 && !closed) ? d0 : d1;
    const n0 = [-a[1] * s, a[0] * s], n1 = [-b[1] * s, b[0] * s];
    const m = norm2(n0[0] + n1[0], n0[1] + n1[1]);
    const k = 1 / Math.max(m[0] * n1[0] + m[1] * n1[1], 0.3);
    dirs.push([m[0] * k, m[1] * k]);
  }
  const pos = [], idx = [], uv = [];
  const rings = closed ? n + 1 : n;
  for (let k = 0; k < profile.length - 1; k++) {
    const base = pos.length / 3;
    for (let r = 0; r < rings; r++) {
      const i = r % n, [px, pz] = path[i], [dx, dz] = dirs[i];
      for (const [o, h] of [profile[k], profile[k + 1]]) { pos.push(px + dx * o, y + h, pz + dz * o); uv.push(r / rings, h); }
    }
    for (let r = 0; r < rings - 1; r++) {
      const a = base + r * 2, b = a + 1, c = a + 2, d = a + 3;
      if (s > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A gable roof (triangular prism): ridge runs along X, base w x d at y = 0, height h. */
export function gable(w, h, d) {
  const hw = w / 2, hd = d / 2;
  const p = [
    -hw, 0, hd, hw, 0, hd, hw, h, 0, -hw, h, 0,       // front slope
    hw, 0, -hd, -hw, 0, -hd, -hw, h, 0, hw, h, 0,     // back slope
    -hw, 0, -hd, -hw, 0, hd, -hw, h, 0,               // left end
    hw, 0, hd, hw, 0, -hd, hw, h, 0,                  // right end
    -hw, 0, -hd, hw, 0, -hd, hw, 0, hd, -hw, 0, hd,   // underside
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2));
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 14, 16, 17]);
  g.computeVertexNormals();
  return g;
}

/**
 * Collects static geometry per material and merges it: a whole building becomes one draw call
 * per material. Positions are the centre of the part's BASE (its lowest face), which is how you
 * think when stacking a model.
 *   const b = new Batch(M);
 *   b.box('clay', 6, 4, 3, 0, 0, 0);          // 6 wide, 4 tall, 3 deep, standing on the ground
 *   b.cyl('metal', 0.2, 5, 2, 4, 0);           // radius, height, then base position
 *   b.build(group);
 */
export class Batch {
  constructor(M) { this.M = M; this.by = new Map(); }
  _mat(m) {
    const mat = typeof m === 'string' ? this.M[m] : m;
    if (!mat) throw new Error('unknown or unavailable material: ' + m);
    return mat;
  }
  add(m, geometry, matrix) {
    const mat = this._mat(m);
    let g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (matrix) g.applyMatrix4(matrix);
    if (!this.by.has(mat)) this.by.set(mat, []);
    this.by.get(mat).push(g);
    return this;
  }
  box(m, w, h, d, x = 0, y = 0, z = 0, ry = 0) {
    return this.add(m, new THREE.BoxGeometry(w, h, d), place(x, y + h / 2, z, ry));
  }
  /** Box with softened edges: use it for the hero pieces, where edges catch the light. */
  rbox(m, w, h, d, x = 0, y = 0, z = 0, ry = 0, radius = 0.12) {
    return this.add(m, new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 2, h / 2, d / 2)), place(x, y + h / 2, z, ry));
  }
  /** Upright cylinder or cone: radius r at the base, r2 at the top (default r). */
  cyl(m, r, h, x = 0, y = 0, z = 0, { r2 = r, seg = 20 } = {}) {
    return this.add(m, new THREE.CylinderGeometry(r2, r, h, seg), place(x, y + h / 2, z));
  }
  /** A straight beam of square section between two points: trusses, booms, legs, cables. */
  beam(m, t, x0, y0, z0, x1, y1, z1) {
    const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1);
    const len = a.distanceTo(b);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    return this.add(m, new THREE.BoxGeometry(t, len, t), new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
  }
  gable(m, w, h, d, x = 0, y = 0, z = 0, ry = 0) {
    return this.add(m, gable(w, h, d), place(x, y, z, ry));
  }
  build(group, { cast = true, receive = true } = {}) {
    const meshes = [];
    for (const [mat, list] of this.by) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast; mesh.receiveShadow = receive;
      group.add(mesh); meshes.push(mesh);
      list.forEach((g) => g.dispose());
    }
    this.by.clear();
    return meshes;
  }
}

/**
 * Repeated parts as instances: define a part once, add matrices, build one InstancedMesh per
 * part. Use it for anything that appears more than about six times (containers, pallets,
 * dock doors, lamp posts, racks).
 */
export class Kit {
  constructor(M) { this.M = M; this.parts = new Map(); }
  def(name, geometry, m, opts = {}) {
    const material = typeof m === 'string' ? this.M[m] : m;
    if (!material) throw new Error('unknown or unavailable material: ' + m);
    if (!this.parts.has(name)) this.parts.set(name, { geometry, material, mats: [], opts });
    return this;
  }
  add(name, matrix) {
    const p = this.parts.get(name);
    if (!p) throw new Error('undefined part ' + name);
    p.mats.push(matrix);
    return this;
  }
  build(group) {
    const meshes = {};
    for (const [name, p] of this.parts) {
      if (!p.mats.length) continue;
      const m = new THREE.InstancedMesh(p.geometry, p.material, p.mats.length);
      p.mats.forEach((mm, i) => m.setMatrixAt(i, mm));
      m.castShadow = p.opts.cast !== false;
      m.receiveShadow = p.opts.receive !== false;
      m.name = name;
      m.computeBoundingSphere();
      group.add(m);
      meshes[name] = m;
    }
    return meshes;
  }
}

export const G = { place, placeR, lathe, arc, sweep, gable, Batch, Kit, rng, mergeGeometries, RoundedBoxGeometry };
export { THREE, tsl };
