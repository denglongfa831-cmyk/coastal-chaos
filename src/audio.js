import { cam, V, state as S, min, max, sin, boats, cars } from "./core.js";
export const sound = { all: 0.52, env: 0.46, fx: 0.73, mute: false };
let ctx,
  master,
  noise,
  buses = [],
  loop = [],
  next = 0,
  impact = 0;
export function audioInit() {
  if (ctx) {
    ctx.resume();
    return;
  }
  if (!window.AudioContext) return;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  let a = noise.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  for (let i = 0; i < 2; i++) {
    let b = ctx.createGain();
    b.connect(master);
    buses.push(b);
  }
  for (let i = 0; i < 7; i++)
    loop.push(
      voice(
        [550, 130, 85, 330, 1040, 69, 2200][i],
        0,
        0,
        0,
        0,
        i < 3 ? 0 : 1,
        i === 2,
      ),
    );
  mix([]);
}
function voice(f, v, d, x, z, b = 1, tone = false, end = f) {
  if (!ctx) return;
  let n = tone ? ctx.createOscillator() : ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    pan = ctx.createStereoPanner(),
    gain = ctx.createGain(),
    t = ctx.currentTime;
  if (tone) {
    n.type = "sine";
    n.frequency.value = f;
    if (d) n.frequency.exponentialRampToValueAtTime(end, t + d);
  } else {
    n.buffer = noise;
    n.loop = true;
  }
  filter.frequency.value = tone ? 4500 : f;
  n.connect(filter).connect(pan).connect(gain).connect(buses[b]);
  gain.gain.value = 0;
  if (d) {
    let [k, p] = spatial(x, z);
    pan.pan.value = p;
    gain.gain.linearRampToValueAtTime(v * k, t + min(0.055, d * 0.23));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
  }
  n.start(t, tone ? 0 : Math.random() * 3);
  if (d) n.stop(t + d + 0.1);
  return { gain: gain.gain, pan: pan.pan, filter: filter.frequency };
}
function spatial(x, z) {
  let v = V(x, 4, z).sub(cam.position);
  return [
    1 / (1 + v.length() / 107),
    v.normalize().dot(V(1, 0, 0).applyQuaternion(cam.quaternion)) * 0.87,
  ];
}
export function sfx(type, x, z) {
  if (!ctx) return;
  if (type === "alarm")
    for (let f of [412, 418]) voice(f, 0.11, 2.4, x, z, 1, true, 805);
  if (type === "boom" || type === "thunder") {
    voice(214, 2, 3, x, z);
    voice(97, 0.84, 2.2, x, z, 1, true, 27);
    voice(1800, 0.37, 0.75, x, z);
  }
  if (type === "hit" && ctx.currentTime > impact) {
    impact = ctx.currentTime + 0.105;
    voice(380, 0.55, 0.56, x, z);
    voice(3520, 0.125, 0.35, x, z);
    voice(2930, 0.046, 0.24, x, z, 1, true, 1686);
  }
}
export function mix(events, fire) {
  if (!ctx) return;
  let t = ctx.currentTime;
  master.gain.setTargetAtTime(sound.mute || S.paused ? 0 : sound.all, t, 0.07);
  buses[0].gain.value = sound.env;
  buses[1].gain.value = sound.fx;
  let levels = [
      0.33 + 0.12 * sin(t * 1.24),
      0.24,
      0.026,
      0,
      0,
      0,
      fire ? 0.17 : 0,
    ],
    src = [boats[1].pos, boats[12].pos, cars[4].pos, null, null, null, fire];
  for (let e of events)
    if (e.t > 0 && e.type < 3) {
      levels[e.type + 3] =
        (0.6 + e.l * 0.08) * min(1, e.t, (e.end - e.t) * 0.55);
      src[e.type + 3] = e;
    }
  loop.forEach((o, i) => {
    let [v, p] = src[i] ? spatial(src[i].x, src[i].z) : [0, 0];
    o.gain.setTargetAtTime(max(0, levels[i] * v), t, 0.16);
    o.pan.setTargetAtTime(p, t, 0.15);
  });
  loop[3].filter.value = 480 + 155 * sin(t * 4);
  if (t > next) {
    next = t + 6 + Math.random() * 9;
    voice(1340, 0.057, 0.63, -26, 40, 0, true, 653);
    voice(172, 0.042, 2, -42, 18, 0, true, 143);
  }
}
