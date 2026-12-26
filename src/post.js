import { T, scene, cam, render, state as S } from "./core.js";
let rt,
  quad,
  screen = new T.Scene(),
  lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export function resize() {
  let w = render.domElement.width,
    h = render.domElement.height;
  if (rt) {
    rt.dispose();
    rt.depthTexture.dispose();
  }
  rt = new T.WebGLRenderTarget(w, h, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(w, h),
    samples: S.quality === 3 ? 4 : 0,
  });
  if (!quad) {
    quad = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: {
          map: { value: null },
          depth: { value: null },
          px: { value: new T.Vector2() },
          focus: { value: 155 },
        },
        vertexShader: `
 varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `
 varying vec2 v;uniform sampler2D map,depth;uniform vec2 px;uniform float focus;
 float z(vec2 u){float t=texture2D(depth,u).x;return .23/(1.-t*(1.-.23/1450.));}
 void main(){
 float d=z(v),ao=0.;vec3 c=texture2D(map,v).rgb,bloom=vec3(0.),nearby=vec3(0.);
 float blur=clamp(abs(d-focus)/max(12.,focus)*1.64,0.,1.)*smoothstep(.23,.52,abs(v.y-.53));
 for(int i=0;i<10;i++){
 float a=float(i)*2.4;vec2 off=vec2(cos(a),sin(a))*px;
 float u=d-z(v+off*(2.+float(i)*.73));
 ao+=smoothstep(.15,.92,u)*(1.-smoothstep(1.,5.,u));
 nearby+=texture2D(map,v+off*(.79+blur*1.77)).rgb;
 bloom+=max(vec3(0.),texture2D(map,v+off*(3.+float(i)*1.8)).rgb-1.25);
 }
 c=mix(c,nearby*.1,.265+.63*blur)*(1.-ao*.037)+bloom*.016;
 c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.13);c*=1.06-.44*dot(v-.5,v-.5);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
      }),
    );
    screen.add(quad);
  }
  let u = quad.material.uniforms;
  u.map.value = rt.texture;
  u.depth.value = rt.depthTexture;
  u.px.value.set(1 / w, 1 / h);
}
export function draw(distance) {
  if (S.quality < 2 || !render.extensions.has("EXT_color_buffer_float")) {
    render.render(scene, cam);
    return;
  }
  quad.material.uniforms.focus.value = distance;
  render.setRenderTarget(rt);
  render.render(scene, cam);
  render.setRenderTarget(null);
  render.render(screen, lens);
}
