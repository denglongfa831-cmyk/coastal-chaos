import {
  T,
  V,
  C,
  TAU,
  scene,
  part,
  add,
  box,
  cyl,
  rock,
  rnd,
  pick,
  sin,
  cos,
  min,
  max,
  hypot,
  atan2,
  abs,
  homes,
  trees,
  props,
  cars,
  roads,
  boats,
  birds,
  motions,
  contact,
} from "./core.js";
import { height, shore, isle } from "./land.js";
const white = 0xfff5d9,
  iron = 0x243747,
  red = 0xe13420,
  wood = 0xaa6841,
  blue = 0x197696,
  glass = 0x214257;
const tiles = [
  0xbc4025, 0xde5329, 0xd95c30, 0xbe3d20, 0x9d3422, 0xb7462c, 0xee703c,
  0x3b6172,
];
const walls = [
  0xfff5d9, 0xffedd1, 0xf6bc75, 0xffdf9c, 0xe6ebe3, 0xffccae, 0xf9f1e2,
  0xf2e6db, 0xfda776, 0x9ecdc3,
];
const accents = [blue, 0x25745d, 0x2b5375, 0xa3442c, 0x427f87, 0x738646];
const street = [],
  signs = [];
let roadGeo;
function strip(path, start, end, c, h = 0.08, dash = false) {
  let last;
  for (let i = 0; i < path.length; i++) {
    let [x, z, a] = path[i],
      pair = [start, end].map((t) => [x + sin(a) * t, z + cos(a) * t]);
    if (i && (!dash || i % 7 < 4))
      for (const pt of [last[0], last[1], pair[1], last[0], pair[1], pair[0]])
        street.push([...pt, h, C(c), path]);
    last = pair;
  }
}
export function roadHeight() {
  let pos = roadGeo.attributes.position;
  street.forEach(([x, z, h, path], i) => pos.setY(i, height(x, z) + h));
  pos.needsUpdate = true;
  roadGeo.computeVertexNormals();
  roadGeo.computeBoundingSphere();
}
const curve = (x, d) =>
  shore(x) - d + sin(x * 0.075 + d * 0.09) * min(2, d * 0.03);
function lane(x, d) {
  let z = curve(x, d);
  return [x, z, -atan2(curve(x + 0.1, d) - z, 0.1)];
}
const cross = [-67, -34, 1, 36, 69];
function streets() {
  for (let d of [14, 42, 70, 98]) {
    let path = [];
    for (let x = -82; x <= 82; x += 0.5) path.push(lane(x, d));
    roads.push(path);
    for (let j of [-3.9, 2.84]) strip(path, j, j + 1.06, 0xb9b4a4, 0.12);
    for (let j = -3; j < 3; j++)
      strip(path, j * 0.95, (j + 1) * 0.95, 0x454955, 0.132);
    for (let t of [-2.6, 2.5]) strip(path, t, t + 0.1, white, 0.178);
    strip(path, -0.065, 0.065, 0xffedbb, 0.176, true);
    for (let x of cross) {
      let [u, v, a] = lane(x + 4, d);
      for (let j = -3; j <= 3; j++)
        box(
          white,
          u + sin(a) * j * 0.66,
          height(u + sin(a) * j * 0.66, v + cos(a) * j * 0.66) + 0.16,
          v + cos(a) * j * 0.66,
          1.5,
          0.04,
          0.36,
          a,
        );
      if (d === 14 || d === 42) lamp(x - 3, curve(x - 3, d) + 3.4, true);
    }
    for (let x = -75; x < 79; x += 10.5) {
      if (cross.some((t) => abs(x - t) < 4)) continue;
      let [u, v, a] = lane(x, d);
      lamp(u + sin(a) * 3.32, v + cos(a) * 3.32, false, d > 32 && rnd() < 0.48);
      if (d === 14) {
        tree(u - sin(a) * 3.36, v - cos(a) * 3.36, rnd(2.5, 4), 1);
        if (rnd() < 0.7) palm(u + sin(a) * 4.5, v + cos(a) * 4.5, rnd(4, 7));
      }
    }
  }
  for (let x of cross) {
    let path = [];
    for (let z = curve(x, 98); z <= curve(x, 14); z += 0.5)
      path.push([x, z, -Math.PI / 2]);
    for (let j of [-2.9, 2.17]) strip(path, j, j + 0.73, 0xc6beaa, 0.108);
    for (let j = -2; j < 2; j++)
      strip(path, j * 1.09, (j + 1) * 1.09, 0x50535a, 0.122);
    strip(path, -0.05, 0.05, white, 0.158, true);
  }
  let path = [];
  for (let x = -76; x < 74; x += 0.44) path.push(lane(x, 7));
  strip(path, -1.17, 1.17, 0xc79258, 0.12);
  for (let i = 0; i < path.length; i += 6) {
    let [x, z, a] = path[i];
    x += sin(a);
    z += cos(a);
    cyl(wood, x, height(x, z) + 0.48, z, 0.14, 1, 0.14);
    if (i > 0) {
      let [xx, zz, b] = path[i - 6];
      beam(
        V(x, height(x, z) + 0.84, z),
        V(xx + sin(b), height(xx + sin(b), zz + cos(b)) + 0.84, zz + cos(b)),
        0.087,
        white,
      );
    }
  }
  roadGeo = new T.BufferGeometry();
  roadGeo.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      street.flatMap(([x, z]) => [x, 0, z]),
      3,
    ),
  );
  roadGeo.setAttribute(
    "color",
    new T.Float32BufferAttribute(
      street.flatMap((o) => o[3].toArray()),
      3,
    ),
  );
  roadHeight();
  let mesh = new T.Mesh(
    roadGeo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 1,
    }),
  );
  mesh.receiveShadow = true;
  scene.add(mesh);
}
function beam(a, b, w, c, p = null) {
  let v = b.clone().sub(a),
    mid = a.clone().lerp(b, 0.5);
  let item = box(c, ...mid.toArray(), w, v.length(), w, 0, 0, 0, p);
  item.m.compose(
    mid,
    new T.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize()),
    V(w, v.length(), w),
  );
}
function lamp(x, z, signal, pole) {
  let h = pole ? 7 : signal ? 3.5 : 4.1,
    p = part("pole", x, height(x, z) + h / 2, z, 0, [0.25, h, 0.25]);
  props.push(p);
  const b = (c, x, y, w, h, d) => box(c, x, y, 0, w, h, d, 0, 0, 0, p);
  b(pole ? wood : iron, 0, 0, 0.12, h, 0.12);
  if (pole) {
    b(wood, 0, 2.9, 2, 0.14, 0.14);
    for (let i of [-0.85, 0, 0.85]) b(iron, i, 3.06, 0.12, 0.24, 0.12);
  } else if (signal) {
    b(iron, 0, 1.25, 0.52, 1.42, 0.38);
    for (let i = 0; i < 3; i++)
      box(
        [0xff4327, 0xffbb11, 0x28c782][i],
        0,
        1.7 - i * 0.45,
        0.2,
        0.31,
        0.31,
        0.08,
        0,
        0,
        0,
        p,
      );
  } else {
    b(iron, 0.34, 2, 0.89, 0.12, 0.12);
    add("glass", white, 0.72, 1.87, 0, 0.51, 0.18, 0.3, 0, 0, 0, p);
  }
}
function tree(x, z, h, k = pick([0, 1, 2])) {
  let y = height(x, z),
    w = h * (k === 0 ? 0.28 : k === 1 ? 0.72 : 0.58),
    p = part("tree", x, y + h * 0.43, z, rnd(0, 6), [
      w * 0.52,
      h * 0.85,
      w * 0.52,
    ]);
  trees.push(p);
  cyl(0x624337, 0, -h * 0.23, 0, h * 0.066, h * 0.6, h * 0.066, 0, 0, 0, p);
  let c = C(
    pick(
      k === 0
        ? [0x245032, 0x1f533a, 0x386838]
        : [
            0x567f28, 0x64922b, 0x88a72f, 0x3a792d, 0x386831, 0x629934,
            0x61812a,
          ],
    ),
  );
  if (k === 2) {
    for (let j = 0; j < 3; j++)
      add(
        "cone",
        c.clone().multiplyScalar(1 + j * 0.19),
        0,
        h * (j * 0.19 - 0.04),
        0,
        w * (1 - j * 0.19),
        h * 0.52,
        w * (1 - j * 0.19),
        j,
        0,
        0,
        p,
      );
  } else {
    add("leaf", c, 0, h * 0.19, 0, w, h * (k ? 0.64 : 0.97), w, 0, 0, 0, p);
    if (k)
      for (let j = 0; j < 3; j++)
        add(
          "leaf",
          c.clone().multiplyScalar(rnd(0.85, 1.4)),
          cos(j * 2) * w * 0.3,
          rnd(0.09, 0.29) * h,
          sin(j * 2) * w * 0.3,
          w * 0.65,
          h * 0.43,
          w * 0.66,
          j,
          0.3,
          0.3,
          p,
        );
  }
  if (y < 28) contact(x, y + 0.07, z, w * 2.25, w * 2.25);
}
function palm(x, z, h) {
  let p = part("tree", x, height(x, z) + h * 0.5, z, rnd(0, 6), [0.6, h, 0.6]);
  trees.push(p);
  add("taper", wood, 0, 0, 0, 0.38, h, 0.38, 0, 0, 0.09, p);
  for (let j = 0; j < 10; j++) {
    let a = j * 2.4;
    add(
      "leaf",
      pick([0x397832, 0x63952e, 0x749d24]),
      -0.04 * h + 1.06 * sin(a),
      h * 0.48 + (j % 2) * 0.55,
      1.06 * cos(a),
      0.86,
      0.36,
      3.38,
      a,
      j % 2 ? -0.28 : 0.3,
      0,
      p,
    );
  }
}
function sign(str, p, y, d, w) {
  let canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 48;
  let ctx = canvas.getContext("2d");
  ctx.fillStyle = "#183849";
  ctx.fillRect(0, 0, 256, 48);
  ctx.fillStyle = "#fff0bd";
  ctx.font = "bold 31px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(str, 128, 36);
  let tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  let m = new T.Mesh(
    new T.PlaneGeometry(w, 0.78),
    new T.MeshBasicMaterial({ map: tex }),
  );
  scene.add(m);
  signs.push({ m, p, y, d });
}
export function moveSigns() {
  for (let { m, p, y, d } of signs) {
    m.position.set(0, y, d).applyQuaternion(p.q).add(p.pos);
    m.quaternion.copy(p.q);
  }
}
function house(x, z, a, w, d, n, shop, tower = false) {
  let y = height(x, z) + 0.24,
    h = 2.95 * n,
    c = pick(walls),
    ac = pick(accents),
    roof = pick(tiles),
    pitch = rnd(1.3, 2.6),
    flat = rnd() < 0.24 && n > 1;
  if (tower) {
    c = white;
    roof = red;
    flat = true;
  }
  let o = {
    x,
    y,
    z,
    w,
    d,
    h,
    a,
    n,
    parts: [],
    damage: 0,
    resistance: rnd(0.72, 1.38) * (flat ? 1.17 : 1),
    stage: 0,
  };
  homes.push(o);
  function unit(kind, u, v, l, W, H, D) {
    return part(
      kind,
      x + u * cos(a) + l * sin(a),
      y + v,
      z + l * cos(a) - u * sin(a),
      a,
      [W, H, D],
      o,
    );
  }
  let base = unit("base", 0, -1.54, 0, w + 0.42, 3.25, d + 0.42);
  const b = (p, c, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, t = "box") =>
    add(t, c, x, y, z, w, h, d, ry, rx, rz, p);
  b(base, 0xbaa892, 0, 0, 0, w + 0.42, 3.25, d + 0.42);
  contact(x, y - 0.1, z, w * 1.9, d * 1.9, a);
  for (let i = 0; i < n; i++) {
    let v = 1.48 + i * 2.95,
      f = unit("slab", 0, v - 1.38, 0, w + 0.26, 0.23, d + 0.24);
    b(f, i ? 0xede0c9 : 0xb1a79a, 0, 0, 0, w + 0.26, 0.23, d + 0.24);
    let core = unit("support", 0, v, 0, w - 0.52, 2.72, d - 0.52);
    b(core, 0x73675c, 0, 0, 0, w - 0.52, 2.72, d - 0.52);
    for (let side = 0; side < 4; side++) {
      let end = side % 2,
        L = end ? d : w,
        A = (side * Math.PI) / 2,
        off = (end ? w : d) / 2 - 0.12;
      let wall = unit(
        "wall",
        sin(A) * off,
        v,
        cos(A) * off,
        end ? 0.24 : L,
        2.73,
        end ? L - 0.48 : 0.24,
      );
      wall.q.multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), A));
      wall.q0.copy(wall.q);
      wall.size = [end ? L - 0.48 : L, 2.73, 0.22];
      b(wall, c, 0, 0, 0, end ? L - 0.48 : L, 2.75, 0.24, 0, 0, 0, "facade");
      let count = tower ? 1 : max(2, Math.round(L / 2.45));
      let balcony = !side && i > 0 && !tower && (shop || rnd() < 0.63);
      for (let j = 0; j < count; j++) {
        let dx = ((j + 0.5 - count * 0.5) * L) / count,
          door = !side && i === 0 && j === 0,
          H = door || balcony ? 2.22 : 1.37,
          Y = H > 2 ? -0.19 : 0.16,
          W = shop && !i ? 1.65 : 0.98;
        b(wall, white, dx, Y, 0.138, W + 0.23, H + 0.22, 0.1);
        b(
          wall,
          door ? ac : glass,
          dx,
          Y,
          0.21,
          W,
          H,
          0.09,
          0,
          0,
          0,
          door ? "box" : "glass",
        );
        if (!door) {
          b(wall, white, dx, Y, 0.267, 0.068, H, 0.04, 0, 0, 0, "trim");
          b(wall, white, dx, Y - H * 0.5 - 0.058, 0.19, W + 0.36, 0.116, 0.37);
          if (!end && !flat)
            for (let s of [-1, 1])
              b(
                wall,
                ac,
                dx + s * (W / 2 + 0.21),
                Y,
                0.2,
                0.26,
                H + 0.08,
                0.1,
                0,
                0,
                0,
                "trim",
              );
        }
      }
      if (balcony) {
        b(wall, white, 0, -1.19, 0.58, L - 0.5, 0.19, 1.05);
        b(wall, iron, 0, -0.32, 1, L - 0.49, 0.09, 0.09);
        for (let j = 0; j < 10; j++)
          b(
            wall,
            iron,
            (L - 0.55) * (j / 9 - 0.5),
            -0.74,
            1,
            0.066,
            0.86,
            0.067,
            0,
            0,
            0,
            "trim",
          );
        if (rnd() < 0.7) b(wall, 0x739931, L * 0.2, -0.8, 0.84, 1.6, 0.55, 0.5);
      }
      if (!side && shop && !i) {
        let color = pick([red, blue, 0x069676, 0xff981f]);
        for (let j = 0; j < 11; j++)
          b(
            wall,
            j % 2 ? white : color,
            ((j - 5) * (L - 0.28)) / 11,
            0.88,
            0.85,
            (L - 0.28) / 11,
            0.14,
            1.67,
            0,
            0.32,
          );
        sign(
          pick([
            "CAFFÈ",
            "RIVA",
            "食 堂",
            "MERCATO",
            "PIZZA",
            "潮 風",
            "BAKERY",
          ]),
          wall,
          1.46,
          0.35,
          4,
        );
      }
    }
  }
  let top = unit("roof", 0, h + 0.15, 0, w + 0.81, 0.51, d + 0.88);
  b(top, white, 0, -0.09, 0, w + 0.54, 0.29, d + 0.52);
  if (!flat) {
    b(top, c, 0, 0, 0, w, pitch, d, 0, 0, 0, "roof");
    let l = hypot(d * 0.5, pitch),
      alpha = atan2(pitch, d * 0.5);
    for (let s of [-1, 1]) {
      b(
        top,
        roof,
        0,
        pitch * 0.47,
        s * d * 0.267,
        w + 0.83,
        0.24,
        l + 0.71,
        0,
        s * alpha,
      );
      for (let j = 1; j < 7; j++)
        b(
          top,
          C(roof).multiplyScalar(0.77),
          0,
          pitch * (1 - j / 7) + 0.14,
          (s * d * 0.5 * j) / 7,
          w + 0.8,
          0.055,
          0.062,
          0,
          s * alpha,
          0,
          "trim",
        );
    }
    b(
      top,
      C(roof).multiplyScalar(0.8),
      0,
      pitch + 0.12,
      0,
      w + 0.86,
      0.25,
      0.29,
    );
    if (rnd() < 0.8) {
      b(top, c, -w * 0.29, pitch - 0.28, -0.76, 0.72, 1.97, 0.8);
      b(top, roof, -w * 0.29, pitch + 0.74, -0.76, 0.93, 0.24, 1);
    }
  } else if (tower) {
    for (let j = 0; j < 4; j++) {
      let a = (j * Math.PI) / 2;
      for (let k = 0; k < 2; k++)
        cyl(
          k ? white : iron,
          sin(a) * (w * 0.5 + 0.16 + k * 0.08),
          -1.6,
          cos(a) * (w * 0.5 + 0.16 + k * 0.08),
          2.63 - k * 0.28,
          0.12,
          2.63 - k * 0.28,
          a,
          Math.PI / 2,
          0,
          top,
        );
      for (let k of [0, 1])
        b(
          top,
          iron,
          0.23 * k * cos(a) + sin(a) * (w * 0.5 + 0.34),
          -1.32 - k * 0.4,
          cos(a) * (w * 0.5 + 0.34) - 0.23 * k * sin(a),
          0.11,
          0.84,
          0.1,
          a,
          0,
          k * 1.25,
        );
    }
    b(top, white, 0, 1.55, 0, w - 0.6, 3, w - 0.6);
    for (let s of [-1, 1]) {
      b(top, iron, 0, 1.58, s * (w / 2 - 0.27), 2, 2.23, 0.12);
      b(top, iron, s * (w / 2 - 0.27), 1.58, 0, 0.12, 2.23, 2);
    }
    b(top, white, 0, 3, 0, w + 0.34, 0.4, w + 0.34);
    add("cone", 0x208886, 0, 5.94, 0, w * 1.3, 6, w * 1.3, 0, 0, 0, top);
    cyl(0xf2a03b, 0, 9, 0, 0.16, 2, 0.16, 0, 0, 0, top);
  } else {
    b(top, 0xa39d89, 0, 0.1, 0, w, 0.18, d);
    for (let s of [-1, 1]) {
      b(top, c, 0, 0.27, s * d * 0.5, w, 0.62, 0.24);
      b(top, c, s * w * 0.5, 0.27, 0, 0.24, 0.62, d);
    }
    b(top, c, -w * 0.21, 0.67, -0.5, w * 0.42, 1.29, d * 0.51);
    b(
      top,
      white,
      -w * 0.21,
      1.39,
      -0.5,
      w * 0.42 + 0.29,
      0.18,
      d * 0.51 + 0.22,
    );
    cyl(ac, w * 0.23, 0.88, 1, 1.4, 1.44, 1.4, 0, 0, 0, top);
  }
}
function lots() {
  for (let row of [0, 1, 2, 3, 4, 5])
    for (let k = 0; k < 4; k++) {
      let l = cross[k],
        r = cross[k + 1];
      for (let j = 0; j < 3; j++) {
        let x = l + 4 + ((j + 0.5) * (r - l - 8)) / 3 + rnd(-0.57, 0.57),
          rd = 14 + Math.floor((row + 1) / 2) * 28,
          s = row % 2 ? 1 : -1;
        let [u, v, a] = lane(x, rd);
        let d = rnd(5.2, 7.3),
          w = rnd(5.7, 7.58),
          z = v + s * ((4.55 + d * 0.5) / max(0.72, cos(a)) + rnd(0.05, 0.74));
        if (row === 0 && k === 2 && j < 2) continue;
        if (row === 5 && rnd() < 0.42) continue;
        let shop = row < 3 && (k === 1 || k === 2),
          tower = row === 1 && k === 2 && !j;
        if (tower) house(x, z, 0.16, 5.2, 5.2, 6, true, true);
        else
          house(
            x,
            z,
            a + rnd(-0.15, 0.15) + (s === 1 ? Math.PI : 0),
            w,
            d,
            shop ? pick([2, 3, 3, 4]) : pick([1, 1, 2, 2, 2, 3]),
            shop,
          );
        tree(x - 4.1, z + rnd(-2, 2), rnd(4, 8), pick([0, 0, 1]));
        if (!shop) {
          let y = height(x, z);
          for (let t = -3; t <= 3; t++)
            add("leaf", 0x689637, x + t, y + 0.5, z - s * 4.4, 1.65, 1.35, 1.2);
          box(white, x, y + 0.43, z - s * 4.64, 7.9, 0.86, 0.14);
        }
      }
    }
  for (let x of [-76, 77])
    for (let d = 22; d <= 86; d += 11)
      house(x, curve(x, d), rnd(-0.5, 0.5), 7, 6, 2, false);
  for (let x = -61; x <= 64; x += 10)
    house(x, curve(x, 108), rnd(-0.4, 0.4), 7, 6, rnd() < 0.4 ? 2 : 1, false);
  let x = 13,
    z = curve(x, 23),
    y = height(x, z) + 0.34;
  box(0xeac998, x, y - 0.71, z, 17, 1.42, 10, -0.22);
  cyl(white, x, y + 0.32, z, 6, 0.64, 6);
  cyl(0x3cbece, x, y + 0.66, z, 5.6, 0.08, 5.6);
  cyl(white, x, y + 1.3, z, 0.83, 1.8, 0.83);
  cyl(white, x, y + 2.1, z, 2.75, 0.3, 2.75);
  for (let i = 0; i < 18; i++) {
    let a = (i * TAU) / 18;
    beam(
      V(x, y + 2.15, z),
      V(x + 1.72 * sin(a), y + 0.72, z + 1.72 * cos(a)),
      0.08,
      0x90e8ee,
    );
  }
  for (let s of [-1, 1]) {
    box(wood, x + s * 5, y + 0.57, z, 0.83, 0.21, 3);
    box(wood, x + s * 5.4, y + 1, z, 0.14, 1, 3);
    tree(x + s * 6, z - 2, 5, 1);
  }
  for (let x = -66; x < 70; x += 8) {
    let z = curve(x, 10);
    cyl(x % 3 ? red : iron, x, height(x, z) + 0.43, z, 0.46, 0.85, 0.46);
  }
}
function vessel(x, z, a, s, sail = true, travel = 0) {
  let p = part("boat", x, 0.49, z, a, [s * 2.3, 1.33, s * 5.8]);
  p.travel = travel;
  p.s = s;
  boats.push(p);
  const b = (c, x, y, z, w, h, d, type = "box", ry = 0, rx = 0, rz = 0) =>
    add(type, c, x * s, y * s, z * s, w * s, h * s, d * s, ry, rx, rz, p);
  let accent = pick([red, blue, 0x254574, 0x009b93]);
  b(white, 0, 0, 0, 2.4, 1.25, 7, "round");
  b(accent, 0, -0.23, 0, 2.44, 0.9, 7.18, "round");
  b(0xe7a465, 0, 0.47, -0.1, 1.8, 0.1, 4.6);
  b(white, 0, 0.83, -0.7, 1.7, 0.81, 2.2);
  b(glass, 0, 1.16, -0.7, 1.74, 0.42, 2.25);
  b(white, 0, 1.45, -0.7, 2, 0.17, 2.5);
  if (sail) {
    b(iron, 0, 4.76, 0, 0.092, 9, 0.092);
    b(white, 0, 1.61, 0.16, 3.3, 7.58, 1, "sail", -1.57);
    b(0xfff7dd, 0, 1.89, -0.18, 2.83, 6.3, 1, "sail", 1.57);
    b(accent, 0, 1.62, 1.72, 0.096, 0.31, 3.16);
    b(red, 0, 9, 0, 0.15, 0.51, 1.38);
  } else {
    b(accent, 0, 1.6, -0.7, 2.1, 0.16, 2.6);
    b(iron, 0, 2, 0, 0.09, 2.6, 0.09);
  }
}
function coast() {
  for (let x = -20; x < 76; x += rnd(2.36, 4.86)) {
    let z = shore(x) - rnd(1.4, 4.8),
      y = height(x, z),
      c = pick([red, 0x009ebe, 0xffad05, 0xff644e, 0x15b798]);
    cyl(white, x, y + 1, z, 0.086, 2, 0.086);
    add("cone", c, x, y + 2, z, 2.95, 0.87, 2.95);
    cyl(white, x, y + 2.28, z, 1.06, 0.17, 1.06);
    box(c, x + 1, y + 0.106, z + 0.45, 0.75, 0.11, 1.76, rnd(-0.4, 0.4));
  }
  for (let i = 0; i < 750; i++) {
    let x = rnd(-132, 142),
      z = shore(x) + rnd(-3, 5),
      r = rnd(0.5, 3.9);
    if (i < 400) {
      let a = rnd(0, TAU),
        d = rnd(5, 19);
      x = -39 + cos(a) * d;
      z = 53 + sin(a) * d * 0.88;
      r *= 0.71;
    } else if (x > -60 && x < 71) continue;
    let y = height(x, z);
    rock(
      pick([0x716251, 0x9c8776, 0x514b43, 0x817566, 0x474344]),
      x,
      y,
      z,
      r * 1.6,
      r * 1.32,
      r * 1.6,
      rnd(0, 6),
      rnd(),
      rnd(),
    );
  }
  for (let i = 0; i < 43; i++) {
    let x = rnd(-52, -28),
      z = rnd(41, 62);
    if (height(x, z) > 1 && isle(x, z) > 5)
      tree(x, z, rnd(1.7, 5.3), pick([0, 1, 1]));
  }
  let x = -39,
    z = 53;
  cyl(0xb2977a, x, 3, z, 11, 3, 11);
  cyl(white, x, 4.6, z, 8, 0.56, 8);
  for (let i = 0; i < 5; i++)
    cyl(
      i % 2 ? red : white,
      x,
      6.26 + 2.7 * i,
      z,
      5.3 - i * 0.42,
      2.75,
      5.3 - i * 0.42,
    );
  cyl(iron, x, 18.6, z, 5.8, 0.62, 5.8);
  cyl(0xffcc70, x, 19.92, z, 3.15, 2.3, 3.15);
  for (let i = 0; i < 14; i++) {
    let a = (i * TAU) / 14;
    cyl(iron, x + 2.72 * sin(a), 19.35, z + 2.72 * cos(a), 0.091, 1.1, 0.091);
    if (i % 2 === 0)
      cyl(iron, x + 1.57 * sin(a), 19.92, z + 1.57 * cos(a), 0.15, 2.3, 0.15);
  }
  let ring = new T.Mesh(
    new T.TorusGeometry(2.73, 0.076, 6, 36),
    new T.MeshStandardMaterial({ color: iron }),
  );
  ring.position.set(x, 19.88, z);
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);
  add("cone", red, x, 22, z, 4.25, 2.35, 4.25);
  cyl(iron, x, 23.6, z, 0.15, 2.24, 0.15);
  for (let i = 0; i < 3; i++)
    box(iron, x, 6 + 5.31 * i, z + 2.6 - i * 0.42, 0.71, 1.4, 0.25);
  let beacon = new T.Mesh(
    new T.ConeGeometry(3, 39, 20, 1, true)
      .rotateZ(Math.PI / 2)
      .translate(19.5, 0, 0),
    new T.MeshBasicMaterial({
      color: 0xffeca6,
      transparent: true,
      opacity: 0.06,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  beacon.userData.live = true;
  scene.add(beacon);
  beacon.position.set(x, 20, z);
  motions.push((t) => (beacon.rotation.y = t * 1.6));
  for (let i = 0; i < 14; i++) {
    let x = -59 + i * 1.34,
      z = shore(-59) - 3 + i * 3.32,
      p = part("bridge", x, 2.11, z, 0.384, [4, 0.66, 3.68]);
    props.push(p);
    box(0xb4a28c, 0, 0, 0, 4, 0.66, 3.68, 0, 0, 0, p);
    for (let s of [-1, 1]) {
      box(iron, 1.81 * s, 0.94, 0, 0.13, 0.13, 3.7, 0, 0, 0, p);
      box(iron, 1.81 * s, 0.61, 0, 0.12, 0.84, 0.15, 0, 0, 0, p);
      cyl(0x968671, x + s * 1.18, -0.86, z, 0.71, 6, 0.71);
    }
  }
  for (let j = 0; j < 3; j++) {
    let x = -39 + j * 14,
      z = shore(x) - 5;
    for (let i = 0; i < 13 + j * 2; i++) {
      let p = part("deck", x, 1.55, z + i * 1.84, 0, [2.5, 0.46, 1.8]);
      props.push(p);
      box(wood, 0, 0, 0, 2.5, 0.46, 1.8, 0, 0, 0, p);
      for (let s of [-1, 1])
        cyl(0x67442d, x + s * 1.17, -0.76, z + i * 1.84, 0.26, 5.7, 0.26);
    }
    for (let side of [-1, 1])
      for (let n = 0; n < 2; n++)
        vessel(
          x + side * 3.55,
          z + 11 + n * 9,
          rnd(-0.14, 0.14),
          rnd(0.7, 1.01),
          rnd() < 0.55,
        );
  }
  vessel(5, 41, 1.22, 1.38, true, 6);
  vessel(42, 52, -1, 1.4, true, 9);
  vessel(23, 66, 0.68, 1, false, 15);
  vessel(-16, 70, 1.48, 1.38, true, 8);
  vessel(61, 87, 0.9, 1.7, true, 29);
  vessel(-73, 46, 1.1, 1.5, true, 8);
  for (let i = 0; i < 24; i++) {
    let p = part("car", 0, 0, 0, 0, [1.64, 1.43, 3.6]);
    cars.push(p);
    p.path = roads[i % 4];
    p.offset = (i % 4) * 29 + Math.floor(i / 4) * 55;
    p.dir = i % 3 ? 1 : -1;
    let c = pick([white, red, 0x227fa4, 0xe4aa22, 0x345768]);
    box(c, 0, -0.16, 0, 1.72, 0.76, 3.78, 0, 0, 0, p);
    box(glass, 0, 0.37, -0.18, 1.57, 0.68, 2.29, 0, 0, 0, p);
    box(c, 0, 0.73, -0.18, 1.62, 0.14, 2.3, 0, 0, 0, p);
    for (let s of [-1, 1])
      for (let f of [-1, 1])
        cyl(iron, s * 0.8, -0.46, f * 1.24, 0.63, 0.25, 0.63, 0, 0, 1.57, p);
  }
  for (let i = 0; i < 22; i++) {
    let p = part("bird", rnd(-64, 63), rnd(10, 28), rnd(12, 65));
    birds.push(p);
    for (let s of [-1, 1]) {
      box(white, s * 0.4, 0, 0, 0.91, 0.106, 0.31, 0, 0, s * 0.36, p);
      box(iron, s * 0.99, 0.1, 0.096, 0.46, 0.075, 0.26, 0, 0, -s * 0.29, p);
    }
  }
}
export function town() {
  streets();
  lots();
  coast();
  parking();
  for (let i = 0; i < 3700; i++) {
    let x = rnd(-149, 149),
      z = rnd(-143, 48),
      d = shore(x) - z;
    if (height(x, z) < 2 || d < 7 || (abs(x) < 82 && d < 116)) continue;
    tree(x, z, rnd(3, 10), pick([0, 1, 1, 2, 2, 2]));
  }
  for (let i = 0; i < 400; i++) {
    let x = rnd(-68, 68),
      z = curve(x, pick([28, 56, 84]) + rnd(-1, 1));
    if (cross.some((t) => abs(x - t) < 3.4)) continue;
    if (Math.abs(x - 52) < 10 && Math.abs(z - curve(x, 84)) < 4) continue;
    if (i % 2 === 0) tree(x, z, rnd(4, 9), pick([0, 1]));
    else
      add(
        "leaf",
        pick([0x6a972b, 0x538425, 0xb1b52e]),
        x,
        height(x, z) + 0.38,
        z,
        2,
        1.6,
        1.94,
      );
  }
  moveSigns();
}

// A small hillside car park, with the parking bays following the grade.
export function parking() {
  const x = 52,
    z = curve(x, 84);
  for (let i = 0; i < 6; i++) {
    let u = x + (i - 2.5) * 2.7,
      y = height(u, z) + 0.11;
    let roll = Math.atan((height(u + 1, z) - height(u - 1, z)) * 0.5),
      tilt = Math.atan((height(u, z - 2) - height(u, z + 2)) * 0.25);
    box(0x606565, u, y, z, 2.74, 0.14, 5.1, 0, tilt, roll);
    box(
      white,
      u - 1.23,
      y + 0.09 - roll * 1.23,
      z,
      0.11,
      0.05,
      5,
      0,
      tilt,
      roll,
    );
  }
}
