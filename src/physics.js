import R from "@dimforge/rapier3d-compat";
import {
  T,
  V,
  state as S,
  homes,
  parts,
  trees,
  props,
  cars,
  boats,
  sync,
  min,
  max,
  hypot,
  rnd,
  render,
} from "./core.js";
import { W, H, height, ground, refresh } from "./land.js";
import { roadHeight } from "./town.js";
import { seaY } from "./ocean.js";
export const loose = new Set(),
  objects = [],
  step = 1 / 60;
let world,
  floor,
  queue,
  byHandle = new Map(),
  moving = new Set(),
  fixedBuildings = new Map();
export async function physics() {
  await R.init();
  objects.push(...trees, ...cars, ...boats, ...props);
  resetPhysics();
}
export function terrainCollision() {
  if (floor) world.removeCollider(floor, true);
  let data = new Float32Array(W * H);
  for (let i = 0; i < data.length; i++)
    data[(i % W) * H + Math.floor(i / W)] = ground[i];
  floor = world.createCollider(
    R.ColliderDesc.heightfield(H - 1, W - 1, data, V(W - 1, 1, H - 1))
      .setTranslation(0, 0, -20)
      .setFriction(0.88),
  );
  roadHeight();
}
export function resetPhysics() {
  if (world) {
    world.free();
    queue.free();
  }
  world = new R.World(V(0, -12, 0));
  world.timestep = step;
  world.numSolverIterations = 4;
  queue = new R.EventQueue(true);
  moving.clear();
  loose.clear();
  byHandle.clear();
  fixedBuildings.clear();
  floor = null;
  for (let o of homes) o.stage = 0;
  for (let p of parts) {
    p.body = null;
    p.broken = false;
    p.sway = false;
    p.pos.copy(p.home);
    p.q.copy(p.q0);
    sync(p, 1);
  }
  for (let o of homes) {
    o.damage = o.stage = o.fire = o.tilt = 0;
    o.swung = false;
    o.fixed = world.createCollider(
      R.ColliderDesc.cuboid(o.w * 0.463, o.h * 0.5, o.d * 0.463)
        .setTranslation(o.x, o.y + o.h * 0.5, o.z)
        .setRotation(o.parts[0].q0),
    );
    fixedBuildings.set(o.fixed.handle, o);
  }
  refresh(true);
  terrainCollision();
  render.shadowMap.needsUpdate = true;
  S.active = 0;
}
function rest(p) {
  byHandle.delete(p.body.collider(0).handle);
  world.removeRigidBody(p.body);
  moving.delete(p);
  p.body = null;
}
const density = {
  deck: 0.33,
  roof: 0.38,
  slab: 1.25,
  wall: 0.63,
  support: 1.46,
  car: 0.69,
  boat: 0.17,
  tree: 0.32,
};
export function release(p, v = V(), force = false) {
  if (p.body) return;
  const budget = [230, 365, 600, 900][S.quality];
  if (moving.size >= budget) {
    if (p.broken && !force) return;
    let candidate = [...moving].find(
      (t) => t.body.isSleeping() || t.pos.y < height(t.pos.x, t.pos.z) + 1,
    );
    if (!candidate) candidate = moving.values().next().value;
    if (candidate.pos.y > height(candidate.pos.x, candidate.pos.z) + 3) {
      candidate.pos.y =
        max(
          height(candidate.pos.x, candidate.pos.z),
          seaY(candidate.pos.x, candidate.pos.z),
        ) + 0.53;
      sync(candidate);
    }
    rest(candidate);
  }
  let desc = R.RigidBodyDesc.dynamic()
    .setTranslation(...p.pos.toArray())
    .setRotation(p.q)
    .setLinvel(...v.toArray())
    .setAngvel(V(rnd(-2, 2), rnd(-1.7, 1.7), rnd(-2, 2)))
    .setAngularDamping(0.57)
    .setLinearDamping(0.165);
  let b = (p.body = world.createRigidBody(desc)),
    [w, h, d] = p.size;
  let c = world.createCollider(
    R.ColliderDesc.cuboid(w * 0.453, h * 0.47, d * 0.45)
      .setDensity(density[p.kind] || 0.54)
      .setFriction(0.73)
      .setRestitution(0.14)
      .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
    b,
  );
  p.broken = true;
  byHandle.set(c.handle, p);
  moving.add(p);
  loose.add(p);
}
export function harm(o, amount, kick, fx) {
  if (o.stage >= 4) return;
  o.damage = min(1, o.damage + amount / o.resistance);
  let stage =
    o.damage >= 1
      ? 4
      : o.damage > 0.66
        ? 3
        : o.damage > 0.34
          ? 2
          : o.damage > 0.1
            ? 1
            : 0;
  if (stage <= o.stage) return;
  o.stage = stage;
  fx(o.x, o.y + o.h * 0.56, o.z, stage);
  if (stage >= 4 && o.fixed) {
    fixedBuildings.delete(o.fixed.handle);
    world.removeCollider(o.fixed, true);
    o.fixed = null;
  }
  if (stage === 3) o.deadline = S.time + rnd(0.5, 2.3);
  for (const p of o.parts) {
    if (p.broken || p.kind === "base") continue;
    let wall = p.kind === "wall",
      top = p.kind === "roof";
    if (
      (top && stage >= 2) ||
      (wall && stage === 2 && rnd() < 0.11) ||
      (stage === 3 && wall && rnd() < 0.53) ||
      stage === 4
    ) {
      let v = kick
        .clone()
        .multiplyScalar(rnd(0.48, 1.2) * (top ? 1.48 : 1))
        .add(V(rnd(-2, 2), rnd(0, 2), rnd(-2, 2)));
      if (p.kind === "support") v.multiplyScalar(0.31);
      release(p, v);
    } else sync(p, 1 - stage * 0.145);
  }
}
export function lean(o, amount) {
  for (let p of o.parts) {
    if (p.broken || p.kind === "base") continue;
    p.pos.x = p.home.x + amount * (p.home.y - o.y);
    p.pos.z = p.home.z + amount * 0.25 * (p.home.y - o.y);
    p.q
      .copy(p.q0)
      .premultiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -amount));
    sync(p);
  }
  o.swung = !!amount;
}
export function integrate(field, fx, hit) {
  let active = 0,
    impacts = [];
  for (let p of moving) {
    let b = p.body;
    if (b.isSleeping()) continue;
    field(p, b);
  }
  world.step(queue);
  queue.drainCollisionEvents((a, b, started) => {
    if (!started) return;
    let p = byHandle.get(a) || byHandle.get(b);
    if (!p?.body) return;
    let v = p.body.linvel();
    if (v.y < -3) hit(p.pos);
    let home = fixedBuildings.get(a) || fixedBuildings.get(b);
    if (home && p.owner !== home) {
      let velocity = hypot(v.x, v.y, v.z);
      if (velocity > 7)
        impacts.push([
          home,
          min(0.18, p.body.mass() * velocity * 0.00061),
          V(v.x, v.y, v.z).multiplyScalar(0.22),
        ]);
    }
  });
  for (let p of moving) {
    let b = p.body;
    if (b.isSleeping()) {
      rest(p);
      continue;
    }
    p.pos.copy(b.translation());
    p.q.copy(b.rotation());
    active++;
    if (p.pos.y < -21) {
      p.pos.y = max(height(p.pos.x, p.pos.z), -2);
      rest(p);
    }
    sync(p);
  }
  for (let [home, d, v] of impacts) harm(home, d, v, fx);
  S.active = active;
}
