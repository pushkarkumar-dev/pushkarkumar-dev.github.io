// Where the camera is for every value of the journey:
//   -1 = wide establishing shot (the hero), 0..9 = station i framed, 10 = wide shot by day.
// Keys are joined with a Catmull-Rom spline so the flight never has a corner in it.
import * as THREE from 'three/webgpu';
import { placement, XC } from './route.js';

// A station is always seen from its front (local +Z), a little to one side and above.
// [camera x, y, z, look x, y, z] in the station's local space. Varying the side from stop to
// stop keeps the flight from feeling like a slide show.
const LOCAL = [
  [  7, 12.5, 35,   0.5, 4.4, 0],   // 0 inbound
  [ -6, 13.5, 34,   0.0, 4.6, 0],   // 1 inventory*
  [  6, 12.0, 36,   0.0, 4.0, 0],   // 2 fulfillment
  [ -5, 11.5, 33,   0.0, 4.0, 0],   // 3 checkout
  [  6, 12.5, 33,   0.0, 4.4, 0],   // 4 fraud*
  [ -6, 14.0, 35,   0.0, 4.6, 0],   // 5 carriers-hub*
  [  6, 12.0, 35,   0.0, 4.0, 0],   // 6 carriers
  [ -5, 12.5, 34,   0.0, 4.6, 0],   // 7 tracking
  [  6, 13.5, 34,   0.0, 5.0, 0],   // 8 delay*
  [ -4, 10.5, 32,   0.0, 3.6, 0],   // 9 doorstep
];

function toWorld(i, lx, ly, lz) {
  const p = placement(i), c = Math.cos(p.ry), s = Math.sin(p.ry);
  return new THREE.Vector3(p.x + lx * c + lz * s, ly, p.z - lx * s + lz * c);
}

/**
 * Builds the key list for a viewport shape. `tall` (0..1) is how far the viewport is toward a
 * phone held upright: wide screens see the route across the frame, tall ones along its length.
 */
export function buildKeys(tall = 0) {
  const lerp3 = (a, b, k) => new THREE.Vector3().lerpVectors(a, b, k);
  // The wide shot stands off the open end of the U, so the route runs away from the viewer.
  const heroWide = { cam: new THREE.Vector3(-140, 41, 78), look: new THREE.Vector3(0, 0, 0) };
  const heroTall = { cam: new THREE.Vector3(-128, 46, 14), look: new THREE.Vector3(-16, 0, 0) };
  const dayWide = { cam: new THREE.Vector3(-104, 46, 74), look: new THREE.Vector3(-2, 0, 2) };
  const dayTall = { cam: new THREE.Vector3(-150, 64, 30), look: new THREE.Vector3(-10, 0, 2) };

  const keys = [];
  keys.push({ t: -1, cam: lerp3(heroWide.cam, heroTall.cam, tall), look: lerp3(heroWide.look, heroTall.look, tall) });
  const back = 1 + tall * 0.22;                       // stand a little further back on tall screens
  for (let i = 0; i < 10; i++) {
    const [cx, cy, cz, lx, ly, lz] = LOCAL[i];
    keys.push({ t: i, cam: toWorld(i, cx * back, cy * back, cz * back), look: toWorld(i, lx, ly, lz) });
    if (i === 4) {
      // The turn: from inside the U, pan across the outside of the bend instead of cutting through it.
      keys.push({ t: 4.5, cam: new THREE.Vector3(XC - 22 - tall * 6, 15.5 * back, 0), look: new THREE.Vector3(XC + 24, 2, 0) });
    }
  }
  // Leaving the doorstep: out through the open end of the U and up, never over a roof.
  keys.push({ t: 9.5, cam: new THREE.Vector3(-76 - tall * 20, 30 + tall * 10, 26), look: new THREE.Vector3(-20, 2, 6) });
  keys.push({ t: 10, cam: lerp3(dayWide.cam, dayTall.cam, tall), look: lerp3(dayWide.look, dayTall.look, tall) });
  return keys;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();

function catmull(out, p0, p1, p2, p3, u) {
  const u2 = u * u, u3 = u2 * u;
  out.set(0, 0, 0)
    .addScaledVector(p0, -0.5 * u3 + u2 - 0.5 * u)
    .addScaledVector(p1, 1.5 * u3 - 2.5 * u2 + 1)
    .addScaledVector(p2, -1.5 * u3 + 2 * u2 + 0.5 * u)
    .addScaledVector(p3, 0.5 * u3 - 0.5 * u2);
  return out;
}

/** Fills `cam` and `look` (Vector3) for journey value t. */
export function sampleJourney(keys, t, cam, look) {
  const n = keys.length;
  const tt = Math.min(Math.max(t, keys[0].t), keys[n - 1].t);
  let k = 0;
  while (k < n - 2 && tt > keys[k + 1].t) k++;
  const u = (tt - keys[k].t) / (keys[k + 1].t - keys[k].t);
  const i0 = Math.max(k - 1, 0), i3 = Math.min(k + 2, n - 1);
  catmull(cam, _a.copy(keys[i0].cam), _b.copy(keys[k].cam), _c.copy(keys[k + 1].cam), _d.copy(keys[i3].cam), u);
  catmull(look, _a.copy(keys[i0].look), _b.copy(keys[k].look), _c.copy(keys[k + 1].look), _d.copy(keys[i3].look), u);
  cam.y = Math.max(cam.y, 3);                                // never dip into the ground between keys
}

/** Dawn runs from 9.05 to 9.85 along the journey: the doorstep is still lit windows at night, and the
 *  sun comes up as the camera lifts away from it. The page's --dawn variable uses the same two numbers. */
export const DAWN = [9.05, 9.85];
export function dawnAt(t) {
  const u = Math.min(Math.max((t - DAWN[0]) / (DAWN[1] - DAWN[0]), 0), 1);
  return u * u * (3 - 2 * u);
}
