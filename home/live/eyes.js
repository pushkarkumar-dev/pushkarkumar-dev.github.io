// ============================================================
// His eyes. They are open while a picture forms; once it is clean he blinks
// now and then, and when he is clicked.
//
// eyes.webp holds both eyes of every picture, closed: an image model made
// them, and tools/eyes.py lined them up. Closing slides that picture in from
// the upper lid down. Everything else about him is the original picture.
// ============================================================
import { AT, bind, image, mix, program, rand, smooth, texture } from './gl.js';

// per picture, per eye: where it goes (x, y, width, height), where it is in the sheet, the upper and the lower lid
const EYES = [
  [[1005,342,93,45,2,2,356,372],[1138,341,95,47,99,2,356,373]],
  [[1020,268,67,33,2,53,278,289],[1122,285,67,29,73,53,295,303]],
  [[1164,389,73,33,2,90,401,409],[1277,401,83,35,79,90,414,422]],
  [[896,242,67,35,2,129,253,265],[992,244,69,35,73,129,254,267]],
  [[865,222,67,33,2,168,232,244],[961,211,65,35,73,168,221,234]],
  [[1055,229,53,27,2,207,237,247],[1131,228,55,27,59,207,237,246]],
];
const SOFT = 0.4, DOWN = 0.08, HELD = 0.045, UP = 0.17;      // one blink, in seconds

export async function createEyes(gl) {
  const sheet = await image('eyes.webp'), tex = texture(gl, sheet, { premultiply: true });
  const prog = program(gl, `
    uniform vec4 uBox, uCut; out vec2 vUv; out float vLid; ${AT}
    void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1), p = uBox.xy + c * uBox.zw; vUv = (uCut.xy + c * uBox.zw) / vec2(${sheet.naturalWidth}.0, ${sheet.naturalHeight}.0); vLid = (p.y - uCut.z) / (uCut.w - uCut.z); gl_Position = at(p); }`, `
    uniform sampler2D uTex; uniform float uLid; in vec2 vUv; in float vLid; out vec4 o;
    void main() { o = texture(uTex, vUv) * (1.0 - smoothstep(uLid - SOFT, uLid + SOFT, vLid)); }`.replaceAll('SOFT', SOFT.toFixed(2)));
  const vao = gl.createVertexArray();
  // the lid's edge: over the skin above the eye, across the eye, over the skin below it
  const lid = (c, above, below) => (c < 0.2 ? mix(above, -0.1, c / 0.2) : c < 0.85 ? mix(-0.1, 1.1, (c - 0.2) / 0.65) : mix(1.1, below, (c - 0.85) / 0.15));
  let next = 1.5, at = -1;
  return {
    // how closed they are, 0 to 1, in a picture at noise level s. A blink starts only in a clean picture
    step(dt, s) {
      next = s > 0.01 ? rand(1.2, 2.2) : next - dt;
      if (next <= 0 && at < 0) { at = 0; next = Math.random() < 0.15 ? 0.36 : rand(2.8, 6.5); }       // sometimes twice
      if (at < 0) return 0;
      const t = at; at += dt;
      if (t > DOWN + HELD + UP) { at = -1; return 0; }
      return t < DOWN + HELD ? smooth(0, DOWN, t) : 1 - smooth(0, UP, t - DOWN - HELD);
    },
    now() { if (at < 0) next = 0; },
    draw(i, shut) {
      const u = prog.use(); bind(gl, u, { uTex: tex }); gl.bindVertexArray(vao);
      for (const [x, y, w, h, cx, cy, top, low] of EYES[i]) {
        gl.uniform4f(u.uBox, x, y, w, h); gl.uniform4f(u.uCut, cx, cy, top, low);
        gl.uniform1f(u.uLid, lid(shut, (y - top) / (low - top) - SOFT, (y + h - top) / (low - top) + SOFT)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    },
  };
}
