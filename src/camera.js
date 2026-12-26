import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  T,
  V,
  render,
  scene,
  cam,
  state as S,
  cos,
  sin,
  min,
  max,
  smooth,
  lod,
} from "./core.js";
import { height, terrain } from "./land.js";
import { events, radii } from "./simulation.js";
import { seaY } from "./ocean.js";
export const view = {
  mode: 0,
  angle: 0,
  intro: 0,
  sel: -1,
  x: 3,
  z: -10,
  l: 7,
  p: 50,
};
export const control = new OrbitControls(cam, render.domElement);
Object.assign(control, {
  enableDamping: true,
  dampingFactor: 0.092,
  minDistance: 4,
  maxDistance: 336,
  maxPolarAngle: 1.53,
  screenSpacePanning: false,
  zoomSpeed: 1.29,
  rotateSpeed: 0.64,
  panSpeed: 0.69,
});
const marker = new T.Group(),
  ray = new T.Raycaster(),
  keys = new Set(),
  canvas = render.domElement;
let drag,
  yaw = 0,
  pitch = 0,
  last = V(),
  velocity = V(),
  offset = V(),
  introPath;
marker.userData.live = true;
scene.add(marker);
for (let i = 0; i < 3; i++) {
  let m = new T.Mesh(
    new T.RingGeometry([0, 0.988, 0.054][i], [1, 1, 0.077][i], 128),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: i ? 0.94 : 0.146,
      depthTest: false,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  m.rotation.x = -1.571;
  m.renderOrder = 6 + i;
  marker.add(m);
}
const arrow = new T.ArrowHelper(V(1, 0, 0), V(), 1, 0xffffff);
arrow.traverse((m) => {
  if (m.material) {
    m.material.depthTest = false;
    m.material.transparent = true;
    m.renderOrder = 9;
  }
});
marker.add(arrow);
const scale = () => max(1, min(1.59, 1.46 / cam.aspect));
function home() {
  control.target.set(0, 8, 6);
  cam.position.copy(control.target).add(V(34, 56, 139).multiplyScalar(scale()));
  cam.lookAt(control.target);
}
export function cameraMode(mode) {
  view.mode = mode;
  view.intro = 0;
  document.body.classList.remove("intro");
  control.enabled = true;
  control.enableDamping = false;
  control.update();
  control.enableDamping = true;
  control.enableRotate = true;
  home();
  if (mode === 1) {
    control.target.set(0, 0, -9);
    cam.position.set(144, 152, 135);
    control.enableRotate = false;
  }
  if (mode === 2) {
    cam.position.set(9, 5, -5);
    yaw = -1.58;
    pitch = 0.03;
    control.enabled = false;
  }
  if (mode === 5) {
    control.target.set(0, 0, -18);
    cam.position.set(0, 249, -16);
    control.enableRotate = false;
  }
  if (mode !== 2) control.update();
}
export function intro() {
  view.intro = 0.001;
  control.enabled = false;
  introPath = new T.CatmullRomCurve3([
    V(-9, 4, 91),
    V(-24, 7, 71),
    V(-26, 13, 51),
    V(-10, 28, 69),
    V(19, 50, 123),
    V(34, 56, 139)
      .multiplyScalar(scale())
      .add(V(0, 8, 6)),
  ]);
  document.body.classList.add("intro");
}
export function pickSite(x, y) {
  ray.setFromCamera(
    new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2),
    cam,
  );
  let target = ray.intersectObject(terrain, false)[0]?.point;
  if (!target || target.y < 0)
    target = ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), 0), V());
  if (target) {
    view.x = max(-127, min(127, target.x));
    view.z = max(-124, min(102, target.z));
  }
}
canvas.addEventListener("pointerdown", (e) => {
  if (view.intro) {
    cameraMode(0);
    return;
  }
  if (view.mode === 3 || view.mode === 4) {
    view.mode = 0;
    control.enabled = true;
  }
  if (e.isPrimary) drag = [e.clientX, e.clientY, e.button];
  else drag = null;
});
canvas.addEventListener("pointermove", (e) => {
  if (drag && view.mode === 2) {
    yaw -= (e.clientX - drag[0]) * 0.004;
    pitch = max(-1.37, min(1.37, pitch - (e.clientY - drag[1]) * 0.004));
    drag = [e.clientX, e.clientY, -1];
  }
});
canvas.addEventListener("pointerup", (e) => {
  if (
    drag &&
    drag[2] === 0 &&
    view.sel >= 0 &&
    Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 6
  )
    pickSite(e.clientX, e.clientY);
  drag = null;
});
window.addEventListener("keydown", (e) => keys.add(e.code));
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => keys.clear());
export function updateCam(dt) {
  const v = view,
    t = S.time,
    e = events.findLast((e) => e.t >= 0);
  cam.position.sub(offset);
  offset.setScalar(0);
  if (v.intro) {
    v.intro += dt;
    let k = smooth(v.intro / 7.8);
    cam.position.copy(introPath.getPoint(k));
    cam.lookAt(V(-42, 15, 47).lerp(V(0, 8, 6), smooth(k * 1.21)));
    if (v.intro >= 7.8) cameraMode(0);
  } else {
    if (v.mode === 4 || (v.mode === 3 && e)) {
      let a = t * 0.085 + (v.mode === 4 ? 0.16 : 0),
        target = V(0, 7, 0),
        r = 143;
      if (v.mode === 3) {
        target.set(
          e.x,
          e.y + 8,
          e.type === 1 ? max(-28, min(76, e.front || 0)) : e.z,
        );
        r = 88;
      }
      control.target.lerp(target, 1 - Math.exp(-dt * 4));
      cam.position.lerp(
        target.add(V(sin(a) * r, r * 0.49, cos(a) * r)),
        1 - Math.exp(-dt * 2),
      );
      cam.lookAt(control.target);
    } else {
      let d = cam.getWorldDirection(V());
      d.y = 0;
      d.normalize();
      let delta = (a, b) => +keys.has("Key" + a) - keys.has("Key" + b);
      let vel = d
        .clone()
        .multiplyScalar(delta("W", "S"))
        .addScaledVector(V(-d.z, 0, d.x), delta("D", "A"));
      vel.y = delta("E", "Q");
      velocity.lerp(
        vel.multiplyScalar(
          v.mode === 2 ? 6 : min(68, control.getDistance() * 0.45),
        ),
        1 - Math.exp(-dt * 10),
      );
      cam.position.addScaledVector(velocity, dt);
      if (v.mode === 2) {
        cam.position.y = max(0, height(cam.position.x, cam.position.z)) + 1.94;
        cam.rotation.set(pitch, yaw, 0, "YXZ");
      } else {
        control.target.addScaledVector(velocity, dt);
        control.target.clamp(V(-155, -8, -148), V(155, 124, 110));
        control.update();
        cam.position.y = max(
          cam.position.y,
          1.26 + max(0, height(cam.position.x, cam.position.z)),
        );
      }
    }
  }
  if (S.shake && S.shaking && !S.paused) {
    offset.set(sin(47 * t), cos(55 * t), 0).multiplyScalar(S.shaking);
    cam.position.add(offset);
  }
  let dir = cam.getWorldDirection(last);
  v.angle = Math.atan2(dir.x, -dir.z);
  marker.visible = v.sel >= 0;
  if (marker.visible) {
    marker.position.set(v.x, max(height(v.x, v.z), seaY(v.x, v.z)) + 0.36, v.z);
    marker.scale.setScalar(v.sel === 4 ? 70 : radii[v.sel](v.l));
    for (let i = 0; i < 3; i++)
      marker.children[i].material.color.set(
        [0xa49fff, 0x39ddff, 0xffbf42, 0xff6532, 0xff3434][v.sel],
      );
    arrow.visible = v.sel < 2;
    let a = v.sel === 0 ? (v.p - 50) * 0.034 : Math.PI / 2;
    arrow.setDirection(V(cos(a), 0, -sin(a)).normalize());
    arrow.setLength(1, 0.15, 0.08);
  }
  lod(S.quality > 0 && cam.position.y < 113);
}
