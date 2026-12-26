import * as T from "three";
export { T };
export const V = (...a) => new T.Vector3(...a),
  C = (c) => new T.Color(c),
  TAU = Math.PI * 2,
  { sin, cos, abs, sqrt, exp, min, max, hypot, atan2 } = Math;
let seed = 5423;
export const rnd = (a = 0, b = 1) =>
    a +
    (b - a) *
      ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296),
  pick = (a) => a[Math.floor(rnd(0, a.length))],
  sat = (x) => max(0, min(1, x)),
  smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x)),
  g = (x) => exp(-x * x);
export const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(43, innerWidth / innerHeight, 0.23, 1450),
  render = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true,
  });
document.body.prepend(render.domElement);
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFSoftShadowMap;
render.shadowMap.autoUpdate = false;
render.toneMapping = T.ACESFilmicToneMapping;
render.toneMappingExposure = 0.98;
export const state = {
  time: 0,
  hour: 14.5,
  cycle: true,
  wind: 3.4,
  storm: 0,
  flash: 0,
  speed: 1,
  paused: false,
  quality: innerWidth < 760 ? 1 : 2,
  shake: true,
  slow: false,
  adaptive: true,
  sun: null,
  flood: 0,
  active: 0,
  fps: 0,
};
export const sun = new T.DirectionalLight(0xffecd2, 3.1),
  hemi = new T.HemisphereLight(0xfffaff, 0xffe1bd, 1.55);
scene.add(sun, hemi, sun.target);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(2048);
Object.assign(sun.shadow.camera, {
  left: -129,
  right: 129,
  bottom: -124,
  top: 124,
  near: 1,
  far: 460,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = 0.06;
sun.shadow.bias = -0.00022;
sun.target.position.z = -18;
scene.fog = new T.FogExp2(0xb8e3f2, 0.00178);
export const uniforms = {
  time: { value: 0 },
  night: { value: 0 },
  storm: { value: 0 },
  sunDir: { value: V() },
  flash: { value: 0 },
};
export const parts = [],
  homes = [],
  trees = [],
  cars = [],
  boats = [],
  props = [],
  roads = [],
  birds = [],
  motions = [];
export function part(kind, x, y, z, angle = 0, size = [1, 1, 1], owner = null) {
  const p = {
    kind,
    pos: V(x, y, z),
    q: new T.Quaternion().setFromAxisAngle(V(0, 1, 0), angle),
    angle,
    size,
    owner,
    list: [],
    index: parts.length,
  };
  p.home = p.pos.clone();
  p.q0 = p.q.clone();
  parts.push(p);
  if (owner) owner.parts.push(p);
  return p;
}
const shapes = {
  facade: new T.BoxGeometry(),
  box: new T.BoxGeometry(),
  glass: new T.BoxGeometry(),
  leaf: new T.IcosahedronGeometry(0.55, 0),
  round: new T.DodecahedronGeometry(0.55, 0),
  rock: new T.IcosahedronGeometry(0.58, 0),
  cyl: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  taper: new T.CylinderGeometry(0.35, 0.5, 1, 16),
  cone: new T.ConeGeometry(0.56, 1, 9),
  trim: new T.BoxGeometry(),
};
function custom(name, points, indices) {
  let geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  geo = geo.toNonIndexed();
  geo.computeVertexNormals();
  shapes[name] = geo;
}
custom(
  "roof",
  [
    -0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5, -0.5, 1, 0, 0.5, 1,
    0,
  ],
  [0, 4, 5, 0, 5, 1, 2, 5, 4, 2, 4, 3, 0, 3, 4, 1, 5, 2, 0, 1, 2, 0, 2, 3],
);
custom(
  "sail",
  [0, 0, 0, 1, 0, 0, 0, 1, 0, 0.34, 0.33, 0.12],
  [0, 1, 3, 1, 2, 3, 2, 0, 3, 0, 3, 1, 1, 3, 2, 2, 3, 0],
);
const sets = {},
  matrix = new T.Matrix4(),
  local = new T.Matrix4(),
  q = new T.Quaternion(),
  unit = V(1, 1, 1),
  e = new T.Euler();
export function add(
  type,
  c,
  x,
  y,
  z,
  w,
  h,
  d,
  ry = 0,
  rx = 0,
  rz = 0,
  p = null,
) {
  let live = p && (p.kind === "boat" || p.kind === "car" || p.kind === "bird");
  let batch = (sets[type + (live ? "-live" : "")] ??= { items: [] });
  const item = {
    m: new T.Matrix4().compose(
      V(x, y, z),
      q.setFromEuler(e.set(rx, ry, rz, "YXZ")),
      V(w, h, d),
    ),
    c: C(c),
    p,
    batch,
    i: batch.items.length,
  };
  batch.items.push(item);
  if (p) p.list.push(item);
  return item;
}
export const box = (...a) => add("box", ...a),
  rock = (...a) => add("rock", ...a),
  cyl = (...a) => add("cyl", ...a);
export function sync(p, shade) {
  matrix.compose(p.pos, p.q, unit);
  for (const i of p.list) {
    const m = i.batch.mesh;
    m.setMatrixAt(i.i, local.multiplyMatrices(matrix, i.m));
    m.instanceMatrix.needsUpdate = true;
    if (shade != null) {
      if (i.batch.damage) {
        i.batch.damage.setX(i.i, p.owner.stage);
        i.batch.damage.needsUpdate = true;
      }
      m.setColorAt(i.i, i.c.clone().multiplyScalar(shade));
      m.instanceColor.needsUpdate = true;
    }
  }
}
export function batchAll() {
  for (const [key, b] of Object.entries(sets)) {
    let type = key.split("-")[0];
    let geo = shapes[type],
      pos = geo.attributes.position,
      colors = [];
    for (let i = 0; i < pos.count; i++) {
      let f = type === "glass" ? 1 : 0.85 + 0.28 * pos.getY(i);
      colors.push(f, f, f);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    if (type === "facade") {
      b.damage = new T.InstancedBufferAttribute(
        new Float32Array(b.items.length),
        1,
      );
      geo.setAttribute("damage", b.damage);
    }
    let mat = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: type === "glass" ? 0.22 : 0.86,
    });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader =
        "uniform float time;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
 ${type === "leaf" ? "transformed.x+=sin(time*1.9+instanceMatrix[3].x)*.037*(position.y+.5);" : ""}`,
        );
      s.fragmentShader =
        "uniform float night;\n" +
        s.fragmentShader.replace(
          "#include <opaque_fragment>",
          `${type === "glass" ? "outgoingLight+=vec3(1.,.5,.14)*night*1.9;" : ""}
 #include <opaque_fragment>`,
        );
    };
    if (type === "facade")
      mat.onBeforeCompile = (s) => {
        s.vertexShader =
          "attribute float damage;varying vec3 wallUV;\n" +
          s.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
 wallUV=vec3(uv,damage);`,
          );
        s.fragmentShader =
          "varying vec3 wallUV;\n" +
          s.fragmentShader.replace(
            "#include <color_fragment>",
            `#include <color_fragment>
 if(wallUV.z>0.5){
 float y=wallUV.y;
 float line=.47+.25*(y-.5)+.051*sin(16.*y)+.021*sin(y*36.)+.012*sin(84.*y);
 float width=wallUV.z*.004;
 float d=abs(wallUV.x-line);
 if(wallUV.z>1.5&&y>.45)d=min(d,abs(wallUV.x-line+.62*(y-.45)));
 diffuseColor.rgb*=mix(.095,1.,smoothstep(width,width+.005,d));
 }`,
          );
      };
    mat.customProgramCacheKey = () =>
      ["glass", "leaf", "facade"].includes(type) ? type : "std";
    const m = (b.mesh = new T.InstancedMesh(geo, mat, b.items.length));
    m.userData.live = key.includes("-live");
    m.castShadow = !m.userData.live && type !== "glass" && type !== "trim";
    m.receiveShadow = true;
    m.frustumCulled = false;
    for (const i of b.items) {
      m.setMatrixAt(i.i, i.m);
      m.setColorAt(i.i, i.c);
    }
    scene.add(m);
  }
  parts.forEach((p) => sync(p));
}
export function lod(near) {
  if (sets.trim) sets.trim.mesh.visible = near;
}
const ao = [];
export function contact(x, y, z, w, d, a = 0) {
  ao.push(
    new T.Matrix4().compose(
      V(x, y, z),
      q.setFromEuler(e.set(-Math.PI / 2, a, 0, "YXZ")),
      V(w, d, 1),
    ),
  );
}
export function aoMesh() {
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 v;void main(){gl_FragColor=vec4(.12,.09,.07,.36*pow(max(0.,1.-dot(v-.5,v-.5)*4.),2.));}",
    }),
    ao.length,
  );
  ao.forEach((m, i) => mesh.setMatrixAt(i, m));
  scene.add(mesh);
}
