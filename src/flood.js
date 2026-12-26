import {
  state as S,
  homes,
  props,
  sin,
  cos,
  g,
  abs,
  min,
  max,
  smooth,
  hypot,
} from "./core.js";
import { level, spray, wavesChanged } from "./ocean.js";
import { idx, W, X, Z, N, ground, shore } from "./land.js";
export const current = new Float32Array(N);
const obstruction = new Float32Array(N),
  lag = new Float32Array(N),
  pond = new Float32Array(N),
  wet = new Float32Array(N);
let was = false,
  elapsed = 0;
export function resetFlood() {
  for (let a of [level, spray, current, pond, wet]) a.fill(0);
  S.flood = 0;
  was = false;
  wavesChanged();
}
// Semi-empirical wave envelope. A minimum travel time sweep routes the
// incoming front around ridges, quays and occupied lots.
function routes() {
  obstruction.fill(0);
  lag.fill(0);
  for (let o of homes) {
    if (o.stage >= 4) continue;
    for (let i = -o.w * 0.5; i <= o.w * 0.5; i++)
      for (let j = -o.d * 0.5; j <= o.d * 0.5; j++)
        obstruction[idx(o.x + i, o.z + j)] = 0.62;
  }
  for (let p of props)
    if (p.kind === "bridge" && !p.broken)
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++)
          obstruction[idx(p.pos.x + i, p.pos.z + j)] = 1.2;
  for (let i = N - W - 2; i >= W; i--) {
    let cost = max(0, ground[i] - 5) * 0.048 + obstruction[i];
    lag[i] = min(
      31,
      cost + min(lag[i + W], lag[i + W - 1] + 0.39, lag[i + W + 1] + 0.39),
    );
  }
}
export function flood(events, dt, emit) {
  elapsed += dt;
  if (elapsed < 1 / 25) return;
  let waves = events.filter((e) => e.type === 1 || e.splash);
  if (!waves.length && !was) {
    elapsed = 0;
    return;
  }
  let delta = elapsed;
  elapsed = 0;
  was = waves.length > 0;
  if (was) routes();
  level.fill(0);
  spray.fill(0);
  current.fill(0);
  for (let e of waves) {
    let { x, z, t, l, p } = e,
      radial = e.splash,
      age = radial ? t - e.impact : t - 2.8;
    let speed = radial ? 14 : 8 + p * 0.073,
      front = radial ? age * speed : shore(x) + 92 - age * speed;
    let amp = radial ? l * 1.45 + 1 : 3.4 + l * 1.88;
    e.front = front;
    if (radial && age < 0) continue;
    for (let i = 0; i < N; i++) {
      let u = (i % W) - X - x,
        v = Math.floor(i / W) - Z;
      if (!radial && abs(u) > 145) continue;
      let d = radial ? hypot(u, v - z) : 0;
      let s = radial
        ? front - d
        : v -
          front -
          lag[i] +
          2.15 * sin(u * 0.093) +
          sin(u * 0.43) * 0.63 -
          abs(u) * 0.054;
      if (s < -18) {
        if (!radial && ground[i] < 1.45)
          level[i] -=
            min(4, l * 0.5) *
            smooth((age + 1.89) * 0.48) *
            smooth((-s - 17) / 28) *
            g(u / 97);
        continue;
      }
      if (s > 144) continue;
      let energy = radial
        ? 1 / (1 + d * 0.047)
        : g(u / (39 + l * 7)) *
          min(1, max(0.0, (v + 93) / 98)) *
          (1 - lag[i] * 0.025);
      let crest = amp * energy * smooth((age + 0.3) * 0.54);
      let wave =
        crest *
        (s < 0
          ? g(s / (radial ? 4 : 5.8))
          : 0.8 * g(s / (radial ? 14 : 52)) + 0.2 * g(s / 9));
      let f = g((s + 2) / 4.45);
      wave +=
        f *
        min(1.34, crest * 0.086) *
        (sin(u * 1.53 + v * 0.71 + age * 4) + 0.64 * cos(v * 2 + u + age * 3));
      if (wave > level[i]) {
        level[i] = wave;
        current[i] = wave * (s < 12 ? 1.13 : -0.26);
        spray[i] =
          min(1, wave * 0.39) *
          (f * 1.18 + (s > 0 ? 0.14 : 0) + 0.12 * sin(2 * u + v));
        if (wave > ground[i] + 0.2 && f > 0.58 && Math.random() < delta * 0.87)
          emit(u + x, wave, v);
      }
    }
  }
  let area = 0;
  for (let i = 0; i < N; i++) {
    let h = ground[i];
    if (h > 0.18) {
      if (level[i] > h + 0.4) {
        wet[i] = 1;
        if (
          h < 5.1 &&
          h <=
            min(
              ground[i + 3],
              ground[i - 3],
              ground[i + W * 3],
              ground[i - W * 3],
            ) +
              0.062
        )
          pond[i] = h + 0.162;
      }
      if (pond[i] > 0) level[i] = max(pond[i], level[i]);
      if (level[i] - h > 0.12) area++;
    }
  }
  S.flood = area;
  wavesChanged();
}
