// CPU WebGL fallback. Reuse opaque color and depth only while both camera
// and city are still. Boats, traffic, particles and water remain live.
import { T, render, scene, cam } from "./core.js";
let cache,
  key = "",
  screen,
  quad,
  valid = false;
const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export function invalidate() {
  valid = false;
}
export function cachedView(allow) {
  if (!allow || !render.extensions.has("EXT_color_buffer_float")) {
    invalidate();
    return false;
  }
  cam.updateMatrixWorld();
  const signature =
    cam.matrixWorld.elements.map((x) => x.toFixed(5)).join() + "-" + cam.aspect;
  const moving = signature !== key;
  key = signature;
  if (moving) {
    invalidate();
    return false;
  }
  let w = render.domElement.width,
    h = render.domElement.height;
  if (!cache || cache.width !== w || cache.height !== h) {
    cache?.dispose();
    cache = new T.WebGLRenderTarget(w, h, {
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(w, h),
    });
    if (!quad) {
      screen = new T.Scene();
      quad = new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.ShaderMaterial({
          uniforms: { picture: { value: null }, depth: { value: null } },
          depthTest: true,
          vertexShader: `
 varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
          fragmentShader: `
 varying vec2 v;uniform sampler2D picture,depth;
 void main(){gl_FragDepth=texture2D(depth,v).r;gl_FragColor=texture2D(picture,v);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
        }),
      );
      screen.add(quad);
    }
    quad.material.uniforms.picture.value = cache.texture;
    quad.material.uniforms.depth.value = cache.depthTexture;
    valid = false;
  }
  const fixed = [],
    live = [];
  for (let m of scene.children)
    if (m.visible && !m.isLight) (m.userData.live ? live : fixed).push(m);
  if (!valid || render.shadowMap.needsUpdate) {
    for (let m of live) m.visible = false;
    render.setRenderTarget(cache);
    render.render(scene, cam);
    render.setRenderTarget(null);
    for (let m of live) m.visible = true;
    valid = true;
  }
  for (let m of fixed) m.visible = false;
  render.render(screen, lens);
  render.autoClear = false;
  render.render(scene, cam);
  render.autoClear = true;
  for (let m of fixed) m.visible = true;
  return true;
}
