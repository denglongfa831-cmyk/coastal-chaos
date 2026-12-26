import {
  T,
  C,
  scene,
  rnd,
  pick,
  g,
  sin,
  cos,
  min,
  max,
  hypot,
  smooth,
  abs,
} from "./core.js";
export const W = 321,
  H = 281,
  X = 160,
  Z = 160,
  N = W * H,
  ground = new Float32Array(N),
  base = new Float32Array(N);
export const idx = (x, z) =>
  min(W - 1, max(0, Math.round(x) + X)) +
  W * min(H - 1, max(0, Math.round(z) + Z));
export const shore = (x) =>
  10 +
  5 * sin(x * 0.067 - 1) +
  x * 0.13 +
  24 * g((x - 87) / 32) +
  22 * g((x + 103) / 23) +
  7 * sin(x * 0.16) * smooth((abs(x) - 80) / 40);
export const isle = (x, z) => hypot((x + 39) * 0.88, z - 53);
export function original(x, z) {
  const d = shore(x) - z,
    r = isle(x, z),
    b =
      sin(0.21 * x + sin(0.28 * z)) * cos(0.24 * z) +
      0.25 * cos(0.72 * x - 0.5 * z);
  const back = smooth((d - 99) / 65),
    side = smooth((abs(x) - 75) / 42);
  let h =
    d < 0
      ? max(-13, 0.245 * d)
      : min(2, d * 0.25) + max(0, d - 8) * (0.036 + 0.00109 * d);
  h +=
    smooth((d - 14) / 48) *
    (1.25 * sin(x * 0.07 + z * 0.04) + 0.72 * cos(x * 0.1 - z * 0.11));
  h +=
    smooth((d + 1) / 18) *
    side *
    (10 + 4 * cos(0.092 * z) + 2 * b + 11 * sin(x * 0.067 + z * 0.026) ** 2);
  h +=
    back *
    (12 + 7 * sin(x * 0.063 + z * 0.03) + 4 * cos(0.1 * x - z * 0.052) + 2 * b);
  return max(
    h + 0.06 * b,
    min(3.7, 8.8 - r * 0.62) + 0.6 * b,
    3.7 - abs(x + 48 + 0.32 * (z - 35)) * 0.85 - abs(z - 35) * 0.26 + b,
    -15 + 17 * g((x - 65) / 12) * g((z - 51) / 9) + b,
  );
}
export function height(x, z, data = ground) {
  let u = min(W - 1.001, max(0, x + X)),
    v = min(H - 1.001, max(0, z + Z)),
    i = Math.floor(u) + W * Math.floor(v);
  u %= 1;
  v %= 1;
  return (
    (data[i] * (1 - u) + data[i + 1] * u) * (1 - v) +
    (data[i + W] * (1 - u) + data[i + W + 1] * u) * v
  );
}
const geo = new T.PlaneGeometry(W - 1, H - 1, W - 1, H - 1)
  .rotateX(-Math.PI / 2)
  .translate(0, 0, -20);
let position = geo.attributes.position,
  colors = new T.BufferAttribute(new Float32Array(N * 3), 3),
  originalColors;
geo.setAttribute("color", colors);
export const terrain = new T.Mesh(
  geo,
  new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
);
terrain.receiveShadow = true;
terrain.castShadow = true;
scene.add(terrain);
export function land() {
  for (let i = 0; i < N; i++) {
    let x = (i % W) - X,
      z = Math.floor(i / W) - Z,
      y = (ground[i] = base[i] = original(x, z));
    let rocky = abs(original(x + 1, z) - y) + abs(original(x, z + 1) - y) > 1.2;
    let c = C(
      y < -0.45
        ? 0xb39972
        : y < 1.97 + 0.23 * sin(x * 0.6)
          ? 0xffd892
          : rocky
            ? pick([0x888374, 0x948b77, 0x9c9482])
            : 0x99b952,
    );
    if (y >= 2 && !rocky)
      c.lerp(
        C(0x356941),
        smooth(y / 50 + 0.19 * sin(x * 0.25) * sin(z * 0.22)),
      );
    c.multiplyScalar(rnd(0.91, 1.04));
    colors.setXYZ(i, c.r, c.g, c.b);
  }
  originalColors = colors.array.slice();
  refresh();
  for (let k = 0; k < 34; k++) {
    let x = rnd(-490, 490),
      z = rnd(-490, -210);
    if (k < 9) {
      x = pick([-1, 1]) * rnd(242, 420);
      z = rnd(-190, 80);
    }
    if (k === 9) {
      x = -217;
      z = 180;
    }
    let w = rnd(72, 197),
      h = rnd(50, 135),
      m = new T.PlaneGeometry(w * 2, w * 2, 38, 38).rotateX(-Math.PI / 2),
      p = m.attributes.position,
      a = [];
    for (let j = 0; j < p.count; j++) {
      let u = p.getX(j) / w,
        v = p.getZ(j) / w,
        l =
          h *
            (1 -
              hypot(u, v) * 1.29 +
              0.09 * sin(12 * u + v * 4) +
              0.05 * sin(23 * v + u * 3) +
              rnd(-0.046, 0.046)) -
          12;
      let c = C(l > 60 ? 0x627c7b : 0x357164).multiplyScalar(rnd(0.82, 1.12));
      a.push(c.r, c.g, c.b);
      p.setY(j, l);
    }
    m.setAttribute("color", new T.Float32BufferAttribute(a, 3));
    m.computeVertexNormals();
    let mt = new T.Mesh(
      m,
      new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    );
    mt.position.set(x, 0, z);
    scene.add(mt);
  }
}
export function refresh(reset = false) {
  if (reset) {
    ground.set(base);
    colors.array.set(originalColors);
  }
  for (let i = 0; i < N; i++) position.setY(i, ground[i]);
  colors.needsUpdate = position.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
}
export function deform(x, z, r, power, quake = false) {
  for (let i = 0; i < N; i++) {
    let u = (i % W) - X - x,
      v = Math.floor(i / W) - Z - z,
      d = hypot(u, v) / r;
    if (d > 1.35) continue;
    if (quake) {
      let l = v + 0.41 * u + sin(0.52 * u) * 0.7 + sin(0.2 * u) * 2;
      ground[i] +=
        power *
        (1 - smooth(d)) *
        (Math.tanh(l) * g(l / 6) - 0.86 * g(l / 1.05));
      if (abs(l) < 0.75 && d < 1) colors.setXYZ(i, 0.045, 0.027, 0.019);
    } else {
      d *= 1 + 0.06 * sin(u * 2 + v);
      ground[i] += power * (0.23 * g((d - 0.93) / 0.2) - max(0, 1 - d * d));
      if (d < 1.25) colors.setXYZ(i, 0.12 * d, 0.075 * d, 0.053 * d);
    }
  }
  refresh();
}
