// ============================================================
// Light on the gateway picture: jobs running through the real cables.
//
// A small scheduler runs here, the way the gateway works. A job comes in
// on a front cable, waits in the box if every GPU is busy, and leaves on
// the bundle of the GPU that will be free first. The result comes back the
// same way, paler. It is an illustration: the page never contacts the GPUs.
//
//   const wires = await createWires(gl)      then, after the picture is drawn:
//   wires.draw(view, dt, alpha)              view: where the picture is, in device pixels
//
// The paths follow each cable in media/me/1.webp, in its pixels. The mask
// 1-wires.webp holds the cables (red), so a hand in front hides the light,
// and the vents of the box (green). Remake both if the picture changes.
// ============================================================
const PIC = [1536, 1024];
const PATHS = {      // in: up to a front port. a, b, c: from the box to each machine. top: other traffic
  in: [
    [1015,1024,1016,1007.2,1017.8,987.9,1019.7,972.1,1021.9,956.3,1024.6,940.5,1028.6,920.8,1032.4,905.2,1036.7,889.7,1043,870.7,1049.1,856,1056.3,841.9,1067.4,825.1,1077.8,812.7,1089.2,801.3,1101.4,790.9,1116.7,779.1,1129.5,768.7],
    [1022,1024,1023.7,1007.2,1026.5,988,1029.3,972.3,1032.6,956.7,1036.3,941.3,1041.6,922,1046.2,906.8,1051.4,891.8,1058.8,873.3,1065.6,859,1073.2,845.3,1083.8,828.6,1093.8,815.8,1104.9,804,1117.2,793.5,1133.1,782.1,1146.9,772.7],
    [1039,1023.5,1041,1006.9,1043.1,991.6,1046.5,972,1049.7,956.2,1053.3,940.5,1057.3,925,1063.2,905.8,1069,890.7,1075.5,876,1083.1,861.7,1094,844.7,1103.4,831.5,1113.3,818.6,1123.9,806.3,1138.7,792.7,1150.9,783.2,1164.1,773.1],
    [1093.3,1023.7,1093.8,1006.9,1094.7,987.6,1095.8,971.6,1097.3,955.7,1099.4,939.8,1102.9,920.1,1106.1,904.4,1109.6,888.7,1113.7,873.2,1120.3,854.4,1126.8,839.7,1134.4,825.6,1143.1,812.2,1155.2,797.1,1167.5,786],
    [1099.5,1023.7,1100.1,1006.9,1101.4,987.6,1103.1,971.7,1105.4,955.9,1109.2,936.2,1112.9,920.6,1117.1,905.1,1123.4,886,1129.5,871.1,1136.4,856.6,1146.2,838.9,1154.9,825.3,1164.3,812.2,1176.6,797.1,1187.7,784.4],
    [1106.5,1024,1107.1,1007.2,1108.2,991.7,1109.8,975.9,1112,960,1116.2,940.4,1121.2,925.1,1126.9,910.4,1133.5,896.1,1141.4,882.2,1150.2,868.9,1159.8,856.1,1170.2,844.1,1184.3,829.8,1195.7,818.6,1207.2,807.4,1218.4,796.9,1231.2,786],
    [861,1023.9,863.7,1007.1,867.2,992,871.9,977,877.2,962.2,883.3,947.6,890.4,933.2,898,919.1,906.1,905.2,914.6,891.6,923.4,878.2,932.8,865.2,945.4,849.7,956.2,837.9,967.7,826.7,979.9,816.7,993.1,807.8,1007.1,800.3,1021.7,793.9,1036.7,788.3,1051.8,783.1,1067,778.3,1081.8,774.6,1098.2,771.7],
  ],
  a: [
    [1267.5,709.5,1283.9,705,1298.5,700.1,1313,694.1,1326.9,686.9,1340.1,678.2,1352.2,668,1365.2,653.2,1373.7,639.9,1381.1,625.9,1387.5,611.5,1392.9,596.6,1397.4,581.5,1401.3,566.1,1404.7,550.6,1407.6,534.9,1410,519.1,1412.1,503.3,1413.9,487.4,1416,467.5,1417.4,451.5,1418.8,435.6,1419.7,419.6,1420.4,403.6,1421.5,387.6,1423.2,371.7,1425.7,356,1429.3,340.3,1434,325.1,1440.1,310.2,1447.3,295.9,1457.7,279.3,1467.2,267.2,1477.9,255.8,1489.9,245.2,1502.9,236,1516.5,228.8,1532,222],
    [1312.7,712.9,1327.3,704.5,1339.7,695.5,1351.8,685.3,1364.4,675.5,1378.1,661.4,1386,647.8,1392.6,633.4,1398.4,618.4,1404.2,603.4,1410.2,588.6,1415.6,573.6,1419.8,558.2,1422,538.5,1421.3,522.5,1422.1,506.5,1424.1,490.6,1426.2,474.8,1427.9,458.9,1429.4,443,1430.3,426.9,1430.4,410.8,1430.4,390.8,1431.5,374.8,1433.4,358.9,1436.4,343.1,1440.7,327.6,1446.5,312.7,1454,298.3,1463.2,284.9,1477.5,270.5,1490.9,261.3,1505,254.2,1519.2,249.3,1535.5,245.5],
    [1338.1,711.1,1351.3,701.2,1362.7,691.3,1373.6,680.3,1383.8,668.3,1392.9,655.6,1400.8,642.1,1407.6,627.8,1413.1,612.8,1418.7,593.7,1422.9,578.5,1427,563.2,1431.1,547.7,1432.4,531.9,1430.4,516,1430.8,499.8,1432,483.7,1433.3,467.7,1434.7,451.7,1435.8,435.9,1436.7,420,1437.4,404.1,1437.8,388.1,1437.7,371.9,1436.9,355.5,1439.7,335,1444.8,319.3,1452.1,304.2,1461.5,290.2,1472.8,277.8,1485.9,267.3,1500.3,258.8,1515,252.5,1531.5,247.2],
    [1372.9,715.3,1382.1,701.3,1389.6,687.8,1397.3,673.9,1405.7,660.4,1413.5,646.6,1420,632.1,1425.3,617.1,1429.8,601.8,1433.4,586.3,1436.1,570.6,1438.3,554.8,1440.3,538.9,1442.2,523.1,1444.1,507.1,1446,487.2,1447.4,471.3,1448.7,455.4,1450,439.4,1451.2,423.4,1452.2,407.3,1453,391.1,1454.2,375.4,1458.7,360.6,1467.2,347,1478,334.8,1490.5,324.5,1504.4,316.3,1518.5,309.9,1534.6,304.2],
  ],
  b: [
    [1400.2,758,1415.2,750.5,1428.3,742.5,1444.8,731.5,1458.1,722.7,1471.8,714.4,1486,706.7,1502.7,696,1515.6,687.8,1531,681],
    [1399.2,765.1,1415.1,760,1429.3,754.5,1446.6,744.8,1459.5,735.4,1472.2,725.5,1486.3,718,1504.9,710.7,1519,705,1534.5,699.4],
    [1401.2,780.2,1416.3,772.7,1429.5,764.6,1442,754.6,1453.4,743,1470.2,731.5,1485.1,724.7,1500.3,718.9,1515.1,714.3,1531.5,710.1],
  ],
  c: [
    [1401.3,779.3,1416.6,786.9,1429.6,795.7,1441.8,806.4,1453.8,816.5,1471.5,823.1,1486.7,823.5,1501.5,821.1,1515.5,816.9,1530.5,810.3],
    [1402.4,785.2,1416.5,794.7,1432.5,806.3,1444.7,817.1,1457.6,832.6,1468.3,844.2,1484,856.1,1498,863.5,1516.2,869.7,1532.5,873.1],
    [1398.1,797.9,1411.6,807.5,1424.3,816.1,1440.3,827.9,1452.1,838.6,1464.4,848.7,1477,858.2,1489.1,868.2,1505,879.2,1518.6,885.8,1534.4,891.3],
  ],
  top: [
    [1253,0,1254.6,16.9,1256.9,32.1,1260.6,51.5,1264.4,66.8,1269.3,82,1275.4,96.9,1282.1,111.6,1290.2,130.1,1296,145.4,1301.3,160.8,1308.1,175.4,1317.7,188,1330.5,197.7,1346.3,210.5,1358.3,221.1,1371.4,230.1,1385.7,237.3,1400.8,242.4,1420.2,245.9,1435.5,247,1452.3,247.5],
    [1286,-0,1286.8,16.5,1288.3,35.7,1290.4,51.4,1293,67,1296.4,82.5,1301.8,101.3,1307.2,115.7,1313.8,129.8,1321.5,143.6,1332.5,160.5,1341.9,173.7,1352,186.5,1363.1,198.8,1378.2,212.3,1390.9,220.6,1404,226.7,1418.1,231.4,1436.8,235.2,1453.9,237],
    [1247.9,47.2,1256.6,61.8,1264.6,75.1,1272.4,93.5,1275.3,109.2,1278,124.9,1282.4,140.3,1286.6,155.8,1290.2,171.5,1294.6,191.1,1298.1,206.8,1301.9,222.4,1306,237.9,1310.8,253.1,1316.3,268.2,1323.8,287,1330.2,302.2,1337.4,316.8,1345.6,330.5,1355.2,342.7,1366.4,353.6,1382.4,365.5,1396.1,373.5,1411.9,381.1],
  ],
};
const MASK = 'home/media/me/1-wires.webp';
const VENTS = [1280, 722, 1392, 802];        // left, top, right, bottom
const MAX = 40, HALF = 22, SPEED = 430;      // lights at once; half a ribbon's width and light per second, in picture pixels

const VS = `#version 300 es
in vec4 aAt;            // x, y in the picture; across the cable; along it
in float aPath;
uniform vec2 uRes, uOrigin;
uniform float uScale;
out vec2 vPic; out vec2 vOn; flat out int vPath;
void main() {
  vPic = aAt.xy; vOn = aAt.zw; vPath = int(aPath);
  vec2 p = (uOrigin + aAt.xy * uScale) / uRes;
  gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
}`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uMask;
uniform vec4 uLight[${MAX}];       // path, head, tail (negative: a result on its way back), strength
uniform int uCount;
uniform float uVents, uAlpha;
uniform vec2 uFade;                // where the picture itself fades: right edge, bottom edge
in vec2 vPic; in vec2 vOn; flat in int vPath;
out vec4 o;
const vec3 JOB = vec3(0.04, 0.34, 1.0), RESULT = vec3(0.12, 0.74, 1.0);
void main() {
  vec2 uv = vPic / vec2(${PIC.map((n) => n.toFixed(1)).join(', ')});
  vec4 m = texture(uMask, uv);
  vec3 c = vec3(0.0);
  float cover = 0.0;                 // the cable is pale: light has to replace its colour, or blue turns white
  if (vPath < 0) {
    c = JOB * uVents * (m.g * 1.5 + 0.10 * smoothstep(1.0, 0.2, length(vOn)));
  } else {
    float across = vOn.x * vOn.x;
    float core = exp(-across / 7.0) * m.r, body = exp(-across / 26.0) * m.r, halo = exp(-across / 110.0) * (0.35 + 0.65 * m.r);
    c = JOB * body * 0.20; cover = body * 0.42;                        // every cable carries a little
    for (int i = 0; i < uCount; i++) {
      vec4 l = uLight[i];
      if (int(l.x) != vPath) continue;
      float back = (l.y - vOn.y) * sign(l.z), len = abs(l.z);          // how far behind the head
      float tail = back < 0.0 ? exp(-back * back / 30.0) : exp(-back / len * 2.4);
      float head = exp(-back * back / 90.0);
      vec3 hue = l.z > 0.0 ? JOB : RESULT;
      c += l.w * (hue * (body * tail * 1.05 + halo * (tail * 0.22 + head * 0.45)) + vec3(0.62, 0.86, 1.0) * core * head * 0.8);
      cover = max(cover, l.w * body * min(1.0, tail * 1.6) * 0.92);
    }
  }
  float on = uAlpha;
  if (uFade.x > 0.5) on *= 1.0 - smoothstep(0.87, 1.0, uv.x);
  if (uFade.y > 0.5) on *= 1.0 - smoothstep(0.88, 1.0, uv.y);
  o = vec4(c, cover) * on;
}`;

// a smooth ribbon along each path
function ribbons() {
  const verts = [], paths = [];
  const push = (x, y, side, s, id) => verts.push(x, y, side, s, id);
  for (const [kind, list] of Object.entries(PATHS)) for (const p of list) {
    const pts = [], n = p.length / 2, at = (i) => { const k = Math.max(0, Math.min(n - 1, i)) * 2; return [p[k], p[k + 1]]; };
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < 4; j++) {        // Catmull-Rom, four steps between points
      const t = j / 4, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      pts.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
    }
    pts.push(at(n - 1));
    const id = paths.length;
    let s = 0, last = null;
    pts.forEach(([x, y], i) => {
      const q = pts[Math.max(0, i - 1)], r = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
      const nx = -(r[1] - q[1]) / l * HALF, ny = (r[0] - q[0]) / l * HALF;
      if (i) s += Math.hypot(x - q[0], y - q[1]);
      const now = [[x + nx, y + ny, HALF, s, id], [x - nx, y - ny, -HALF, s, id]];
      if (last) { push(...last[0]); push(...last[1]); push(...now[0]); push(...now[0]); push(...last[1]); push(...now[1]); }
      last = now;
    });
    paths.push({ id, kind, length: s });
  }
  const [l, t, r, b] = VENTS;
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) push(l + (r - l) * x, t + (b - t) * y, x * 2 - 1, y * 2 - 1, -1);
  return { verts: new Float32Array(verts), paths };
}

// the jobs
function createJobs(paths) {
  const of = (kind) => paths.filter((p) => p.kind === kind);
  const ins = of('in'), gpus = ['a', 'b', 'c'].map((k) => ({ cables: of(k), free: 0 })), top = of('top');
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  let t = 0, next = 0, nextTop = 0.6, jobs = [], passing = [], vents = 0, lastIn = null;
  return {
    step(dt) {
      t += dt;
      if (t >= next && jobs.length < 9) {
        let cable; do cable = pick(ins); while (cable === lastIn); lastIn = cable;
        jobs.push({ cable, t0: t }); next = t + 0.25 + Math.random() * 0.6;
      }
      if (t >= nextTop) { const cable = pick(top); passing.push({ cable, t0: t }); nextTop = t + 0.9 + Math.random() * 1.6; }
      const lights = [], add = (cable, head, tail, power) => { if (power > 0.01 && lights.length < MAX) lights.push([cable.id, head, tail, power]); };
      let inside = 0;
      jobs = jobs.filter((j) => {
        const arrive = j.t0 + j.cable.length / SPEED;
        if (t < arrive) { add(j.cable, (t - j.t0) * SPEED, 170, 1); return true; }
        add(j.cable, j.cable.length, 26, Math.exp(-(t - arrive) * 5));              // the port lights up as it goes in
        if (!j.gpu) {                                                               // the card that will be free first
          j.gpu = gpus.reduce((a, b) => (Math.max(b.free, t) < Math.max(a.free, t) || (b.free <= t && a.free <= t && Math.random() < 0.5) ? b : a));
          j.out = pick(j.gpu.cables);
          const trip = j.out.length / SPEED;
          j.leave = Math.max(arrive + 0.3, j.gpu.free - trip);
          j.there = j.leave + trip; j.done = j.there + 0.7 + Math.random() * 1.5;
          j.home = j.done + trip; j.gpu.free = j.done;
        }
        if (t < j.leave) { inside += 1; return true; }
        if (t < j.there) { inside += Math.max(0, 1 - (t - j.leave) * 3); add(j.out, (t - j.leave) * SPEED, 210, 1); return true; }
        if (t < j.done) { add(j.out, j.out.length, 46, 0.55 + 0.25 * Math.sin((t - j.there) * 11)); return true; }     // working
        if (t < j.home) { add(j.out, j.out.length - (t - j.done) * SPEED, -210, 0.95); return true; }
        const back = (t - j.home - 0.2) * SPEED;
        if (back < 0) { inside += 1; return true; }
        inside += Math.max(0, 1 - back / 120);
        add(j.cable, j.cable.length - back, -170, 0.95);
        return back < j.cable.length + 230;
      });
      passing = passing.filter((p) => { const at = (t - p.t0) * SPEED * 0.8; add(p.cable, at, 170, 0.6); return at < p.cable.length + 230; });
      vents += (Math.min(1, inside * 0.6) - vents) * Math.min(1, dt * 7);
      return { lights, vents };
    },
  };
}

export async function createWires(gl) {
  const img = new Image(); img.src = MASK; await img.decode();
  const { verts, paths } = ribbons(), jobs = createJobs(paths), data = new Float32Array(MAX * 4);
  let prog, vao, mask, u;
  function setup() {
    prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'wires: the shader did not link');
    u = Object.fromEntries(['uRes', 'uOrigin', 'uScale', 'uLight', 'uCount', 'uVents', 'uAlpha', 'uFade'].map((n) => [n, gl.getUniformLocation(prog, n)]));
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, 'aAt'), path = gl.getAttribLocation(prog, 'aPath');
    gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(path); gl.vertexAttribPointer(path, 1, gl.FLOAT, false, 20, 16);
    mask = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, mask);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  setup();
  for (let i = 0; i < 90; i++) jobs.step(1 / 30);          // already at work when the picture forms
  return {
    setup,
    draw(view, dt, alpha) {
      const { lights, vents } = jobs.step(dt);
      lights.forEach((l, i) => data.set(l, i * 4));
      gl.useProgram(prog); gl.bindVertexArray(vao); gl.bindTexture(gl.TEXTURE_2D, mask);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(u.uRes, view.width, view.height); gl.uniform2f(u.uOrigin, view.x, view.y); gl.uniform1f(u.uScale, view.scale);
      gl.uniform2f(u.uFade, view.fadeRight ? 1 : 0, view.fadeBottom ? 1 : 0);
      gl.uniform4fv(u.uLight, data); gl.uniform1i(u.uCount, lights.length);
      gl.uniform1f(u.uVents, vents); gl.uniform1f(u.uAlpha, alpha);
      gl.drawArrays(gl.TRIANGLES, 0, verts.length / 5);
      gl.disable(gl.BLEND);
    },
  };
}
