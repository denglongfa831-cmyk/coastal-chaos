import {
  T,
  V,
  state as S,
  TAU,
  scene,
  render,
  rnd,
  homes,
  sin,
  cos,
  hypot,
  abs,
  min,
  max,
  g,
  sat,
  smooth,
  boats,
  cars,
  birds,
  motions,
  sync,
} from "./core.js";
import { height, idx, deform, ground } from "./land.js";
import { moveSigns } from "./town.js";
import { seaY, level, wavesChanged } from "./ocean.js";
import { flood, current, resetFlood } from "./flood.js";
import {
  loose,
  objects,
  step,
  lean,
  integrate,
  release,
  resetPhysics,
  harm,
  terrainCollision,
} from "./physics.js";
import {
  mist,
  puff,
  dust,
  flame,
  meteor,
  tornado,
  effect,
  fissure,
  clearGroup,
  clearParticles,
  updateParticles,
} from "./effects.js";
import { sfx, mix } from "./audio.js";
export const events = [],
  scars = new T.Group();
scene.add(scars);
export const radii = [
  (l) => 10 + 2.45 * l,
  (l) => 39 + 7 * l,
  (l) => 22 + 6 * l,
  (l) => 12 + 4.5 * l,
];
let ticks = 0,
  aftershock = 0,
  fire,
  carry = 0;
export function launch(type, l, p, x, z, delay = 0) {
  if (type === 4) {
    for (let i of [2, 0, 1, 3])
      launch(
        i,
        l,
        p,
        x + (i === 0 ? -19 : i === 3 ? 12 : 0),
        z,
        [1, 1.5, 0, 5][i],
      );
    return;
  }
  if (events.length >= 10) finish(events[0]);
  let impact = 5.15 - p * 0.023;
  let e = {
    type,
    l,
    p,
    x,
    z,
    y: max(0.15, height(x, z)),
    x0: x,
    z0: z,
    t: -delay,
    r: radii[type](l),
    end: [21, 27, 13, impact + 9][type],
    impact,
    cracks: 0,
  };
  effect(e);
  e.group.visible = false;
  events.push(e);
  S.paused = false;
}
function finish(e) {
  clearGroup(e.group);
  events.splice(events.indexOf(e), 1);
}
export function stop() {
  while (events.length) finish(events[0]);
  S.storm = S.flash = 0;
  for (let o of homes) o.fire = 0;
  flood([], 1, mist);
}
export function reset() {
  stop();
  clearParticles();
  resetFlood();
  clearGroup(scars);
  scene.add(scars);
  resetPhysics();
  carry = ticks = S.time = S.shaking = 0;
  S.wind = 3.2;
  S.speed = 1;
  S.paused = false;
  S.hour = 14.5;
  life();
}
function life() {
  let t = S.time;
  for (let p of cars) {
    if (p.broken) continue;
    let path = p.path,
      end = path.length - 1,
      f = (p.offset + t * 11) % (2 * end),
      dir = f < end ? 1 : -1;
    f = dir > 0 ? f : 2 * end - f;
    let i = min(end - 1, Math.floor(f)),
      [x, z, a] = path[i],
      [u, v, b] = path[i + 1];
    x += (u - x) * (f - i) + sin(a) * dir * 1.23;
    z += (v - z) * (f - i) + cos(a) * dir * 1.23;
    let y = height(x, z);
    p.pos.set(x, y + 0.93, z);
    p.q.setFromEuler(
      new T.Euler(
        -dir * Math.atan(height(x + 0.5, z) - height(x - 0.5, z)),
        a + dir * 1.571,
        0,
        "YXZ",
      ),
    );
    sync(p);
  }
  for (let p of boats) {
    if (p.broken) continue;
    let x = p.home.x + p.travel * sin(t * 0.077 + p.angle),
      z = p.home.z + p.travel * 0.26 * cos(t * 0.092 + p.angle);
    let h = height(x, z),
      water = seaY(x, z);
    p.pos.set(x, max(h, water) + 0.39 * p.s, z);
    p.q.setFromEuler(
      new T.Euler(
        0.058 * sin(t * 1.21 + x),
        p.angle + 0.17 * sin(t * 0.26) + 0.14 * sin(x * 0.5),
        0.091 * cos(t * 1.42 + z),
        "YXZ",
      ),
    );
    sync(p);
  }
  for (let p of birds) {
    let a = t * 0.36 + p.index;
    p.pos.set(
      p.home.x + sin(a) * 12,
      p.home.y + 2 * sin(a * 2),
      p.home.z + cos(a) * 10,
    );
    p.q.setFromEuler(
      new T.Euler(0.15 * sin(a * 7), a + 1.57, 0.29 * cos(a * 2), "YXZ"),
    );
    sync(p);
  }
  for (let f of motions) f(t);
  moveSigns();
}
function quake(e, d) {
  let a = e.t - d / 28;
  return (
    (a < 0
      ? 0
      : a < 1.8
        ? 0.09
        : a < 6.5
          ? 0.83 + 0.19 * sin(a * 12)
          : a < 9
            ? 0.04
            : a < 11
              ? 0.46
              : 0.015) * sat(1 - d / e.r)
  );
}
function force(p, b) {
  let v = b.linvel(),
    { x, y, z } = p.pos,
    k = idx(x, z),
    depth = level[k] - y;
  let ax = 0,
    ay = 0,
    az = 0;
  if (depth > -0.25) {
    let drift =
      p.kind === "boat" ||
      p.kind === "tree" ||
      p.kind === "deck" ||
      p.kind === "roof" ||
      p.kind === "car";
    ay += min(41, max(-2, depth * 11 + (drift ? 14 : 5) - v.y * 2.9));
    az += (-current[k] * 1.23 - v.z) * 1.4;
    ax -= v.x * 0.92;
  }
  for (let e of events) {
    if (e.t < 0) continue;
    let dx = x - e.x,
      dz = z - e.z,
      d = hypot(dx, dz) + 0.1;
    if (e.type === 0) {
      let k = sat(1 - d / e.r) * e.power * (0.47 + e.l * 0.09);
      if (k <= 0) continue;
      ax += k * ((-dx * 51 - dz * 62) / d - v.x * 1.32);
      az += k * ((dx * 62 - dz * 51) / d - v.z * 1.32);
      ay += k * (48 - max(0, y - e.y) * 0.94 - v.y * 1.42);
    } else if (e.type === 2 && y < height(x, z) + 3) {
      let k = quake(e, d) * e.l;
      ax += sin(e.t * 29) * k * 6;
      az += cos(e.t * 22) * k * 5;
    } else if (
      e.type === 3 &&
      e.burst &&
      abs(d - (e.t - e.impact) * 36) < 1.25 &&
      d < e.r
    ) {
      let k = (1 - d / e.r) * 260;
      ax += (dx / d) * k;
      az += (dz / d) * k;
      ay += k * 0.69;
    }
  }
  if (ax || ay || az)
    b.setLinvel(V(v.x + ax * step, v.y + ay * step, v.z + az * step), true);
}
function impact(e) {
  e.burst = true;
  e.splash = height(e.x, e.z) < 0;
  S.flash = 1.85;
  sfx("boom", e.x, e.z);
  if (!e.splash) {
    deform(e.x, e.z, e.r * 0.37, 3 + e.l * 0.89);
    terrainCollision();
    wavesChanged();
  }
  for (let j = 0; j < 250; j++) {
    let a = rnd(0, TAU),
      r = rnd(3, 30);
    puff(
      e.splash ? "spray" : "rock",
      e.x,
      e.y + 1,
      e.z,
      rnd(0.46, 2.3),
      4,
      r * sin(a),
      rnd(6, 32),
      r * cos(a),
      14,
    );
  }
}
function eventStep(e, dt) {
  e.t += dt;
  if (e.t < 0) return;
  if (e.t >= e.end) {
    finish(e);
    return;
  }
  if (!e.group.visible) {
    sfx("alarm", e.x, e.z);
    e.group.visible = true;
  }
  let { x, z, t, l, p, r } = e;
  if (e.type === 0) {
    let a = (p - 50) * 0.034,
      d = max(0, t - 3) * 3.19;
    e.x = e.x0 + d * cos(a) + sin(t * 0.72) * 4;
    e.z = e.z0 - d * sin(a) - d * 0.33 + sin(t * 0.57) * 5;
    e.y = height(e.x, e.z);
    e.power = smooth((t - 1.85) / 1.77) * smooth((e.end - t) / 3);
    S.storm = max(S.storm, smooth(t / 4) * smooth((e.end - t) / 4) * 0.86);
    if (tornado(e, dt)) sfx("thunder", x, z);
  } else if (e.type === 1) {
    S.storm = max(S.storm, smooth(t / 5) * smooth((e.end - t) / 5) * 0.27);
  } else if (e.type === 2) {
    S.shaking = max(S.shaking, quake(e, 0) * l * 0.062);
    if (t > 1.82 && !e.burst) {
      e.burst = true;
      deform(x, z, r, 0.43 + l * 0.14, true);
      terrainCollision();
      wavesChanged();
      sfx("thunder", x, z);
    }
    if (t > 1.82 + e.cracks * 0.29 && e.cracks < l + 3)
      fissure(e, scars, e.cracks++);
  } else {
    if (!e.burst && t >= e.impact) impact(e);
    meteor(e, dt);
    if (e.burst) S.shaking = max(S.shaking, g((t - e.impact) / 0.89) * 0.69);
  }
}
function breakFx(x, y, z, s) {
  for (let i = 0; i < 6 * s; i++)
    puff(
      "spray",
      x + rnd(-2, 2),
      y,
      z + rnd(-2, 2),
      rnd(0.07, 0.28),
      1.4,
      rnd(-5, 5),
      rnd(0, 5),
      rnd(-5, 5),
      10,
    );
  dust(x, y, z, s);
  sfx("hit", x, z);
}
function structures(dt) {
  fire = null;
  for (let o of homes) {
    let { x, y, z } = o,
      tilt = 0,
      k = idx(x, z),
      depth = level[k] - y;
    if (depth > 0.4) o.fire = 0;
    if (o.fire > 0) {
      fire = o;
      o.fire -= dt;
      if (Math.random() < dt * 12)
        flame(x + rnd(-2, 2), max(y, height(x, z)) + 1, z + rnd(-2, 2), 1.26);
    }
    if (o.stage >= 4) continue;
    let amount = o.fire > 0 ? 0.062 * dt : 0,
      kick = V();
    if (o.stage === 3 && S.time > o.deadline) amount += 0.85;
    if (depth > 0.25) {
      amount += dt * min(2, depth * 0.022 + abs(current[k]) * 0.025);
      kick.z = -current[k] * 0.64;
    }
    for (let e of events) {
      if (e.t < 0) continue;
      let u = x - e.x,
        v = z - e.z,
        d = hypot(u, v) + 0.01,
        a = sat(1 - d / e.r),
        l = e.l;
      if (!a) continue;
      if (e.type === 0) {
        let w = e.power * a;
        amount += w * dt * (0.26 + l * 0.15);
        kick.set((-v / d) * 9 * w, w * 10, (u / d) * w * 9);
      } else if (e.type === 2) {
        let w = quake(e, d) * (1 + 0.19 * sin(x * 0.14 - z * 0.23));
        tilt +=
          w *
          (0.028 + 0.008 * o.n) *
          sin(e.t * (15 + e.p * 0.17) - d * 0.52) *
          l *
          0.22;
        amount += w * dt * (0.044 + l * 0.047) * (0.79 + o.n * 0.134);
      } else if (e.type === 3 && e.burst) {
        let t = e.t - e.impact - d / 36;
        if (t >= 0 && t < 0.23) {
          amount += dt * a * (6 + l * 0.89) * (e.splash ? 0.54 : 1);
          kick.set(u / d, 0.75, v / d).multiplyScalar(a * 26);
          if (!e.splash && depth < 0.1 && a > 0.32) o.fire = 12 + l;
        }
      }
    }
    if (tilt || o.swung || o.stage === 3)
      lean(o, tilt + (o.stage === 3 ? 0.13 : 0));
    if (amount) harm(o, amount, kick, breakFx);
  }
}
function movable(p) {
  if (p.body) return;
  let { x, z, y } = p.pos,
    k = idx(x, z),
    c = current[k],
    w = level[k] - ground[k];
  if (
    w > 0.45 &&
    abs(c) >
      (p.kind === "tree"
        ? 4
        : p.kind === "bridge"
          ? 8
          : p.kind === "deck"
            ? 3
            : 1.1) &&
    level[k] > y - 2
  ) {
    release(p, V(rnd(-2, 2), 2, -c));
    return;
  }
  let sway = 0;
  for (let e of events) {
    if (e.t < 0) continue;
    let u = x - e.x,
      v = z - e.z,
      d = hypot(u, v) + 0.1,
      a = sat(1 - d / e.r);
    if (!a) continue;
    if (e.type === 0) {
      sway = e.power * a;
      if (sway > 0.19 && y < e.y + 47) {
        release(p, V((-v / d) * 4, 6, (u / d) * 4));
        return;
      }
    }
    if (e.type === 3 && e.burst && abs(d - (e.t - e.impact) * 36) < 3) {
      release(p, V(u / d, 0.93, v / d).multiplyScalar(a * 29));
      return;
    }
    if (e.type === 2 && quake(e, d) * e.l > (p.kind === "tree" ? 3.61 : 1.46)) {
      release(p, V(rnd(-3, 3), rnd(2, 6), rnd(-3, 3)));
      return;
    }
  }
  if (!p.broken && p.kind === "tree" && (sway || p.sway)) {
    p.sway = sway;
    p.q
      .copy(p.q0)
      .multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), sway * 2));
    sync(p);
  }
}
function tick() {
  ticks++;
  S.time += step;
  if (S.cycle) S.hour = (S.hour + step * 0.00417) % 24;
  S.storm = S.shaking = 0;
  S.flash = max(0, S.flash - step * 3.73);
  for (let i = events.length - 1; i >= 0; i--) eventStep(events[i], step);
  if (ticks % 3 === 0) {
    flood(events, step * 3, mist);
    structures(step * 3);
    if (events.length) {
      for (let p of objects) if (!p.broken) movable(p);
      for (let p of loose) if (!p.body) movable(p);
    }
  }
  if (loose.size) integrate(force, breakFx, (p) => sfx("hit", p.x, p.z));
  if (ticks % 15 === 0 && (events.length || S.active))
    render.shadowMap.needsUpdate = true;
}
export function simulate(dt) {
  let speed = S.paused ? 0 : S.speed;
  if (S.slow && events.some((e) => e.type === 3 && abs(e.impact - e.t) < 0.78))
    speed *= 0.21;
  let elapsed = dt * speed;
  carry += elapsed;
  while (carry + 1e-9 >= step) {
    tick();
    carry -= step;
  }
  if (elapsed) life();
  updateParticles(elapsed);
  mix(events, fire);
  S.wind = 3.2 + 0.48 * sin(S.time * 0.4) + S.storm * 34;
}
