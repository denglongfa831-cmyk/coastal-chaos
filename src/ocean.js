import {
  T,
  V,
  C,
  scene,
  cam,
  uniforms as U,
  render,
  sun,
  hemi,
  state as S,
  sin,
  cos,
  max,
  smooth,
  abs,
} from "./core.js";
import { W, H, N, ground, height } from "./land.js";
export const level = new Float32Array(N),
  spray = new Float32Array(N);
let water,
  lite,
  seaGeo,
  mirror,
  rt,
  reflectMat = new T.Matrix4(),
  dirty = true;
const noise = `
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return noise(p)*.52+noise(p*2.13)*.28+noise(p*4.21)*.14+noise(p*8.4)*.06;}
`;
export function ocean() {
  let sky = new T.Mesh(
    new T.SphereGeometry(1050, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: U,
      vertexShader: `
 varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: `
 varying vec3 v;uniform float time,storm,night,flash;uniform vec3 sunDir;
 ${noise}
 void main(){
 vec3 d=normalize(v);float h=max(0.,d.y),l=max(0.,dot(sunDir,d));
 vec3 col=mix(vec3(.85,.93,.93),vec3(.065,.42,.87),smoothstep(-.08,.52,h));
 vec2 p=d.xz/(h+.1)*1.6+time*.008;
 float cloudy=smoothstep(.49-storm*.16,.73,fb(p+fb(p*2.)))*smoothstep(-.01,.25,h);
 col=mix(col,vec3(1.7,1.56,1.44),cloudy)+pow(l,52.)*.56+pow(l,1500.)*4.;
 col=mix(col,vec3(.075,.122,.18)*(1.43-cloudy),storm*.91);
 col=mix(col,vec3(.003,.012,.046)+step(.997,hash(floor(d.xy*500.)))*.36,night);
 gl_FragColor=vec4(col+flash,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(sky);
  rt = new T.WebGLRenderTarget(640, 360);
  mirror = cam.clone();
  seaGeo = new T.PlaneGeometry(W - 1, H - 1, W - 1, H - 1)
    .rotateX(-Math.PI / 2)
    .translate(0, 0, -20);
  // Stretch only the outermost sea cells beyond the horizon.
  let pos = seaGeo.attributes.position;
  for (let i = 0; i < N; i++) {
    if (i % W === 0 || i % W === W - 1) pos.setX(i, pos.getX(i) * 5);
    if (i >= N - W) pos.setZ(i, 800);
  }
  for (let [k, a] of Object.entries({ bed: ground, foam: spray }))
    seaGeo.setAttribute(k, new T.BufferAttribute(a, 1));
  water = new T.Mesh(
    seaGeo,
    new T.ShaderMaterial({
      uniforms: {
        ...U,
        reflection: { value: rt.texture },
        mirrorM: { value: reflectMat },
        enable: { value: 0 },
      },
      side: T.DoubleSide,
      vertexShader: `
 attribute float bed,foam;varying vec3 v;varying float h,f;uniform float time;
 void main(){v=position;float t=time;
 v.y+=.12*sin(v.x*.52+v.z*.83+t*1.65)+.082*sin(v.z*1.24-v.x*.42+t*1.23)+.07*sin(v.z*.81+t*2.3);
 h=v.y-bed;f=foam;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}
 `,
      fragmentShader: `
 varying vec3 v;varying float h,f;uniform float time,night,storm,enable,flash;uniform sampler2D reflection;uniform mat4 mirrorM;uniform vec3 sunDir;
 ${noise}
 void main(){
 vec2 p=v.xz;float t=time;
 vec2 uv=p*vec2(.6,1.8);
 float a=fb(uv+vec2(t*.46,t*.31)),b=noise(uv*1.7-t*.72);
 vec3 view=normalize(cameraPosition-v);
 vec3 face=normalize(cross(dFdx(v),dFdy(v)));if(face.y<0.)face=-face;
 vec3 n=normalize(face+vec3((a-.5)*.52,0.,(b-.5)*.28));
 float depth=max(0.,mix(h,16.,smoothstep(159.,165.,abs(p.x)))+(a-.5)*1.45);
 vec3 col=mix(vec3(.15,.83,.73),vec3(.004,.345,.46),smoothstep(.12,5.5,depth));
 col=mix(col,vec3(.002,.090,.255),smoothstep(3.,15.,depth+1.8*sin(p.x*.09+p.y*.13)));
 float fres=pow(1.-max(0.,dot(view,n)),3.);
 vec4 r=mirrorM*vec4(v.x,0.,v.z,1.);
 vec3 ref=texture2D(reflection,r.xy/r.w*.5+.5+n.xz*.047).rgb;
 col*=.81+a*.37+.045*sin(p.x*.5+p.y+t);
 col=mix(col,mix(vec3(.55,.84,.98),ref,enable),.035+fres*.48);
 col+=vec3(.32,.64,.58)*smoothstep(.72,.93,a*.5+b*.5)*(1.-smoothstep(0.,6.,depth));
 col=mix(col,vec3(.71,.72,.49),.57*(1.-smoothstep(0.,.8,h))*(1.-smoothstep(159.,165.,abs(p.x))));
 float edge=1.-smoothstep(.075,.37,h-.155*sin(t+p.x));
 float white=edge+smoothstep(.68,.84,a*.65+b*.35)*.46+smoothstep(.35,.85,f+a-.43);
 white+=.8*(1.-smoothstep(0.,.13,abs(h-.56-.24*sin(p.x*.64+t))))*smoothstep(.28,.62,b);
 white*=1.-smoothstep(159.,165.,abs(p.x));col=mix(col,vec3(1.45,1.63,1.64),clamp(white,0.,1.));
 float spec=pow(max(0.,dot(n,normalize(view+sunDir))),92.);
 col+=vec3(1.,.95,.8)*(spec*2.8+smoothstep(.84,.935,b*.57+a*.43)*1.7);
 col*=1.-.7*storm;col*=1.-night*.88;col+=flash;
 col=mix(col,vec3(.58,.8,.9)*(1.-night*.92-storm*.54),smoothstep(140.,610.,distance(v,cameraPosition)));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  water.userData.live = true;
  water.frustumCulled = false;
  scene.add(water);
  lite = new T.PlaneGeometry(320, 280, 160, 140)
    .rotateX(-Math.PI / 2)
    .translate(0, 0, -20);
  let attrs = lite.attributes,
    n = attrs.position.count;
  let bed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let x = attrs.position.getX(i),
      z = attrs.position.getZ(i);
    bed[i] = height(x, z);
    if (Math.abs(x) > 159) attrs.position.setX(i, x * 5);
    if (z > 119) attrs.position.setZ(i, 800);
  }
  lite.setAttribute("bed", new T.BufferAttribute(bed, 1));
  lite.setAttribute("foam", new T.BufferAttribute(new Float32Array(n), 1));
}
export function wavesChanged() {
  let attr = seaGeo.attributes;
  for (let i = 0; i < N; i++) attr.position.setY(i, level[i]);
  attr.position.needsUpdate =
    attr.bed.needsUpdate =
    attr.foam.needsUpdate =
      true;
  dirty = true;
}
export function seaY(x, z, t = S.time) {
  return (
    height(x, z, level) +
    0.12 * sin(x * 0.52 + z * 0.83 + t * 1.65) +
    0.082 * sin(z * 1.24 - x * 0.42 + t * 1.23) +
    0.07 * sin(z * 0.81 + t * 2.3)
  );
}
let last = -1,
  prev = V();
export function lighting() {
  let night = 1 - smooth((cos(((S.hour - 12) * Math.PI) / 12) + 0.14) * 3),
    storm = S.storm;
  U.time.value = S.time;
  U.night.value = night;
  U.storm.value = storm;
  U.flash.value = S.flash;
  let a = (S.hour - 12) * 0.247;
  sun.position.set(-sin(a) * 185, max(32, cos(a) * 172), 70 * cos(a));
  U.sunDir.value.copy(sun.position).sub(sun.target.position).normalize();
  sun.intensity =
    (3.67 + S.flash * 6) * (1 - night * 0.84) * (1 - storm * 0.86);
  hemi.intensity =
    (1.13 + S.flash * 2.5) * (1 - night * 0.73) * (1 - storm * 0.51);
  sun.color.set(0xffefd8).lerp(C(0xff9652), smooth((abs(S.hour - 12) - 3) / 3));
  scene.fog.color
    .set(0xa4d3ed)
    .lerp(C(0x536273), storm)
    .lerp(C(0x0c2136), night);
  if (abs(last - S.hour) > 0.055) {
    last = S.hour;
    render.shadowMap.needsUpdate = true;
  }
  if (
    S.quality > 1 &&
    cam.position.y > 2 &&
    (dirty ||
      prev.distanceTo(cam.position) > 0.75 ||
      Math.abs(S.time - (mirror.userData.t || 0)) > 0.42)
  ) {
    prev.copy(cam.position);
    dirty = false;
    mirror.copy(cam);
    mirror.userData.t = S.time;
    mirror.position.y *= -1;
    let d = cam.getWorldDirection(V());
    d.y *= -1;
    mirror.up.set(0, -1, 0);
    mirror.lookAt(mirror.position.clone().add(d));
    mirror.updateMatrixWorld();
    reflectMat.multiplyMatrices(
      mirror.projectionMatrix,
      mirror.matrixWorldInverse,
    );
    water.visible = false;
    render.setRenderTarget(rt);
    render.render(scene, mirror);
    render.setRenderTarget(null);
    water.visible = true;
  }
  water.geometry =
    S.quality <= 1 && !level.some((x) => x !== 0) ? lite : seaGeo;
  water.material.uniforms.enable.value = +(S.quality > 1 && cam.position.y > 2);
}
