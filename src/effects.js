import {
  T,
  V,
  TAU,
  scene,
  render,
  state as S,
  rnd,
  pick,
  sin,
  cos,
  max,
  smooth,
  abs,
} from "./core.js";
import { height } from "./land.js";
const cap = 5800,
  particles = [],
  geo = new T.BufferGeometry(),
  pos = new T.BufferAttribute(new Float32Array(cap * 3), 3),
  col = new T.BufferAttribute(new Float32Array(cap * 4), 4),
  size = new T.BufferAttribute(new Float32Array(cap), 1);
geo.setAttribute("position", pos);
geo.setAttribute("tint", col);
geo.setAttribute("radius", size);
let mat = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { scale: { value: 1000 } },
  vertexShader: `
 attribute vec4 tint;attribute float radius;varying vec4 color;uniform float scale;
 void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(scale*radius/(-m.z),1.,250.);color=tint;}`,
  fragmentShader: `
 varying vec4 color;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;if(r>1.)discard;
 float v=smoothstep(1.,.15,r)*(.88+.12*sin(p.x*13.+sin(p.y*26.))*cos(p.y*15.));
 gl_FragColor=vec4(color.rgb,color.a*v);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
});
let points = new T.Points(geo, mat);
points.frustumCulled = false;
points.renderOrder = 5;
points.userData.live = true;
scene.add(points);
const palette = {
  fog: [0.88, 0.81, 0.72],
  smoke: [0.113, 0.098, 0.094],
  dust: [0.64, 0.47, 0.31],
  spray: [1.51, 1.8, 2],
  fire: [4, 0.35, 0.01],
  core: [7, 2.2, 0.16],
  spark: [9, 2.3, 0.06],
  rock: [0.135, 0.09, 0.064],
  ash: [0.4, 0.35, 0.3],
};
let index = 0;
export function puff(
  kind,
  x,
  y,
  z,
  r,
  life,
  vx = 0,
  vy = 0,
  vz = 0,
  gravity = 0,
  alpha = 0.86,
  expand = 1,
) {
  let p = (particles[index] ??= {});
  index = (index + 1) % [1650, 2700, 4300, cap][S.quality];
  Object.assign(p, {
    kind,
    x,
    y,
    z,
    r,
    life,
    age: 0,
    vx,
    vy,
    vz,
    gravity,
    alpha,
    expand,
  });
}
export function mist(x, y, z) {
  puff(
    "spray",
    x,
    y,
    z,
    rnd(1.6, 4.8),
    rnd(0.5, 1.57),
    rnd(-2, 2),
    rnd(1, 8),
    rnd(-6, 1),
    6,
    0.69,
  );
  puff("spray", x, y, z, rnd(0.18, 0.88), 1.35, rnd(-4, 4), rnd(4, 11), -7, 13);
}
export function dust(x, y, z, n = 1) {
  for (let i = 0; i < 6 * n; i++)
    puff(
      "dust",
      x + rnd(-2, 2),
      y + rnd(-2, 1),
      z + rnd(-2, 2),
      rnd(1.5, 3.45),
      rnd(1, 3.2),
      rnd(-3, 3),
      rnd(1, 4),
      rnd(-3, 3),
      0.4,
      0.58,
      1.96,
    );
}
export function flame(x, y, z, scale = 1) {
  puff(
    pick(["fire", "core", "fire"]),
    x + rnd(-1, 1),
    y,
    z + rnd(-1, 1),
    rnd(1.7, 3.8) * scale,
    rnd(0.45, 1.5),
    rnd(-1, 1),
    rnd(2, 6) * scale,
    rnd(-1, 1),
    0,
    0.95,
    -0.87,
  );
  puff(
    "smoke",
    x,
    y + 2,
    z,
    3 * scale,
    rnd(2.2, 4.5),
    1.8,
    rnd(3, 6),
    rnd(-1, 1),
    0,
    0.61,
    1.85,
  );
  puff("spark", x, y, z, 0.24, 2, rnd(-2, 2), rnd(3, 8), rnd(-2, 2), 1);
}
export function updateParticles(dt) {
  let j = 0;
  mat.uniforms.scale.value = render.domElement.height * 1.28;
  for (let p of particles) {
    p.age += dt;
    if (p.age > p.life) continue;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.y += (p.vy -= dt * p.gravity) * dt;
    let k = p.age / p.life,
      c = palette[p.kind];
    pos.setXYZ(j, p.x, p.y, p.z);
    col.setXYZW(j, ...c, p.alpha * (1 - k * k));
    size.setX(j, p.r * (1 + k * p.expand));
    j++;
  }
  geo.setDrawRange(0, j);
  pos.needsUpdate = col.needsUpdate = size.needsUpdate = true;
}
export function clearParticles() {
  particles.length = index = 0;
  geo.setDrawRange(0, 0);
}
function put(e, geo, mat) {
  let m = new T.Mesh(geo, mat);
  e.group.add(m);
  return m;
}
export function effect(e) {
  e.group = new T.Group();
  scene.add(e.group);
  if (e.type === 0) {
    e.funnel = [];
    for (let k = 0; k < 3; k++) {
      let m = put(
        e,
        new T.PlaneGeometry(1, 1, 52, 41),
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: k === 0,
          side: T.DoubleSide,
          uniforms: { t: { value: 0 }, layer: { value: k } },
          vertexShader: `
 varying vec2 st;varying vec3 n;void main(){st=uv;n=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
          fragmentShader: `varying vec2 st;varying vec3 n;uniform float t,layer;
 void main(){
 float a=st.x*6.283,b=st.y,u=a*7.+b*17.-t*8.+sin(b*23.-t)*.62;
 float p=.5+.19*sin(u)+.11*sin(u*3.+b*37.+t)+.086*cos(b*112.+u)+.056*cos(b*286.-t*3.+u*4.);
 float l=.44+.31*sin(a-.84)+p*.42;
 vec3 c=mix(vec3(.023,.031,.05),vec3(.42,.47,.49),l*p+.11);
 gl_FragColor=vec4(c,(layer<.5?.99:.41*p)*smoothstep(0.,.06,b)*(1.-smoothstep(.86,1.,b)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
        }),
      );
      m.frustumCulled = false;
      e.funnel.push(m);
    }
    e.clouds = [];
    for (let i = 0; i < 46; i++) {
      let m = put(
        e,
        new T.DodecahedronGeometry(1, 1),
        new T.MeshStandardMaterial({
          color: pick([0x555d6b, 0x384254, 0x69717a]),
          flatShading: true,
        }),
      );
      e.clouds.push(m);
    }
  } else if (e.type === 3) {
    e.ball = put(
      e,
      new T.IcosahedronGeometry(1, 3),
      new T.ShaderMaterial({
        vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying vec3 p;
 void main(){float r=abs(sin(p.x*8.+sin(p.z*14.)+sin(p.y*12.))+cos(p.y*8.+p.z*5.));
 gl_FragColor=vec4(mix(vec3(7.,1.35,.035),vec3(.21,.025,.008),smoothstep(.05,.48,r)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
      }),
    );
    e.light = new T.PointLight(0xff6412, 1800, 85, 1.65);
    e.group.add(e.light);
    e.ring = put(
      e,
      new T.RingGeometry(0.943, 1, 128),
      new T.MeshBasicMaterial({
        side: T.DoubleSide,
        color: 0xffedbe,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    e.ring.rotation.x = -Math.PI / 2;
  }
}
export function clearGroup(group) {
  group.traverse((m) => {
    m.geometry?.dispose();
    m.material?.dispose();
  });
  group.removeFromParent();
  group.clear();
}
export function tornado(e, dt) {
  let { t, x, z, l } = e,
    h = height(x, z),
    k = smooth((t - 0.7) / 3) * (1 - smooth((t - e.end + 4) / 4)),
    scale = 0.6 + l * 0.071;
  for (let j = 0; j < 3; j++) {
    let m = e.funnel[j],
      pos = m.geometry.attributes.position,
      uv = m.geometry.attributes.uv;
    m.material.uniforms.t.value = t;
    for (let i = 0; i < pos.count; i++) {
      let a = uv.getX(i) * TAU,
        b = uv.getY(i),
        r =
          scale *
          (2.54 + 6 * b + Math.pow(b, 4) * 22 + sin(b * 16 + t) * 0.8) *
          (1 + j * 0.21 + 0.068 * cos(a * 6 + b * 17 - t * 5)) *
          (0.11 + k * 0.89);
      pos.setXYZ(
        i,
        x + r * sin(a) + b * 8 * sin(t * 0.7 + 2 * b),
        h + 53 * (1 - (1 - b) * k),
        z + r * cos(a) + b * 8 * cos(t * 0.65 + b * 2),
      );
    }
    pos.needsUpdate = true;
  }
  e.clouds.forEach((m, i) => {
    let a = i * 2.4 + t * 0.41,
      r = 13 + i * 0.47;
    m.scale
      .set(14, 6 + (i % 5), 14)
      .multiplyScalar(smooth(t * 0.58) * (1 - smooth((t - e.end + 3) / 3)));
    m.position.set(x + sin(a) * r, h + 53 + (i % 7), z + cos(a) * r);
  });
  if (k > 0.73) {
    for (let i = 0; i < dt * 194; i++) {
      let a = rnd(0, TAU),
        r = rnd(2, 12) * scale;
      puff(
        i % 5 ? "dust" : "rock",
        x + r * cos(a),
        h + rnd(0, 4),
        z + r * sin(a),
        i % 5 ? rnd(2, 6) : 0.86,
        0.77,
        -sin(a) * 12,
        rnd(2, 13),
        cos(a) * 12,
        2,
        0.73,
      );
    }
  }
  if (e.bolt) e.bolt.visible = t - e.boltTime < 0.18;
  if (Math.random() < dt * 0.45) {
    S.flash = 0.72;
    e.boltTime = t;
    if (e.bolt) {
      e.bolt.geometry.dispose();
      e.bolt.material.dispose();
      e.bolt.removeFromParent();
    }
    let u = x + rnd(-32, 32),
      v = z + rnd(-16, 16),
      a = [];
    for (let j = 0; j <= 15; j++)
      a.push(V(u + rnd(-2, 2) + j * 0.32, h + j * 3.4, v + rnd(-2, 2)));
    e.bolt = new T.Line(
      new T.BufferGeometry().setFromPoints(a),
      new T.LineBasicMaterial({ color: 0xeaffff }),
    );
    e.group.add(e.bolt);
    return true;
  }
}
export function meteor(e, dt) {
  let { t, l, x, z, impact, y } = e,
    s = t - impact,
    k = 0.74 + l * 0.15;
  e.ball.visible = s < 0;
  e.light.position.set(x, y + 6, z);
  e.light.intensity = 2400 * k * max(0, 1 - s * 0.38);
  if (s < 0) {
    let m = e.ball;
    m.scale.setScalar(2.55 * k);
    m.position.set(x + s * 31, y - s * (27 + e.p * 0.27), z + s * 15);
    m.rotation.set(t * 2, t * 3, t * 0.62);
    e.light.position.copy(m.position);
    for (let j = 0; j < dt * 170; j++) {
      let a = rnd(-1, 1) * k,
        b = rnd(-1, 1) * k;
      puff(
        j % 3 ? "fire" : "core",
        m.position.x + a,
        m.position.y + b,
        m.position.z + a,
        5.1 * k,
        0.89,
        -8,
        8,
        -5,
        0,
        0.94,
        -0.84,
      );
      puff(
        "smoke",
        m.position.x,
        m.position.y + 2,
        m.position.z,
        4 * k,
        2.45,
        -6,
        6,
        0,
        0,
        0.52,
        1.2,
      );
    }
    return;
  }
  e.ring.position.set(x, y + 1 + s * 2, z);
  e.ring.scale.setScalar(s * 36);
  e.ring.material.opacity = max(0, 0.9 - s * 0.32);
  if (s < 1.38)
    for (let j = 0; j < dt * 430; j++) {
      let a = rnd(0, TAU),
        r = rnd(3, 17) * k;
      let kind = e.splash ? "spray" : pick(["core", "fire", "fire", "smoke"]);
      puff(
        kind,
        x,
        y + rnd(1, 7),
        z,
        rnd(3, 7) * k,
        rnd(1, 2.54),
        r * sin(a),
        rnd(6, 20) * k,
        r * cos(a),
        9,
        0.91,
        0.57,
      );
      puff(
        e.splash ? "spray" : "spark",
        x,
        y + 1,
        z,
        rnd(0.3, 1.16),
        3.7,
        r * 2 * sin(a),
        rnd(10, 35),
        r * 2 * cos(a),
        18,
      );
    }
  if (s < 5 && !e.splash) {
    for (let j = 0; j < dt * 85; j++) {
      let a = rnd(0, TAU);
      puff(
        "smoke",
        x + sin(a) * 6,
        y + 9,
        z + cos(a) * 6,
        9,
        5,
        4 * sin(a) + 1.3,
        rnd(5, 12),
        4 * cos(a),
        0.8,
        0.56,
        2,
      );
      puff(
        "ash",
        x + rnd(-27, 27),
        y + 30,
        z + rnd(-27, 27),
        0.31,
        8,
        1,
        -3,
        0,
      );
    }
  }
}
export function fissure(e, group, i) {
  let a = i * 2.4,
    x = e.x,
    z = e.z,
    pts = [];
  for (let j = 0; j < 17 + e.l * 4; j++) {
    let w = (1 - j / 64) * rnd(0.21, 0.88);
    for (let s of [-1, 1]) {
      let u = x + cos(a) * w * s,
        v = z - sin(a) * w * s;
      pts.push(u, height(u, v) + 0.205, v);
    }
    x += sin(a) * 1.27 + rnd(-0.85, 0.85);
    z += cos(a) * 1.27 + rnd(-0.85, 0.85);
  }
  let geo = new T.BufferGeometry(),
    ids = [];
  for (let j = 0; j < pts.length / 3 - 2; j++) ids.push(j, j + 1, j + 2);
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setIndex(ids);
  let m = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0x241a16 }),
  );
  group.add(m);
}
