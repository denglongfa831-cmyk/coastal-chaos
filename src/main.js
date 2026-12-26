import {
  scene,
  cam,
  render,
  state as S,
  batchAll,
  aoMesh,
  homes,
  cars,
  boats,
} from "./core.js";
import { land } from "./land.js";
import { town } from "./town.js";
import { ocean, lighting } from "./ocean.js";
import { physics, loose } from "./physics.js";
import { launch, simulate, reset, events } from "./simulation.js";
import { cameraMode, updateCam, control, view } from "./camera.js";
import { resize, draw } from "./post.js";
import { hud, status } from "./ui.js";
import { cachedView, invalidate } from "./cache.js";
import { intro } from "./camera.js";
const test = import.meta.env.DEV && location.search.includes("test"),
  gpu = render.getContext(),
  info = gpu.getExtension("WEBGL_debug_renderer_info");
const software =
  info &&
  /swiftshader|llvmpipe|software/i.test(
    gpu.getParameter(info.UNMASKED_RENDERER_WEBGL),
  );
let scale = 1,
  previous = performance.now(),
  lastFrame = previous,
  frames = 0,
  adapt = 0;
function size(reset = true) {
  if (reset) scale = 1;
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  render.setPixelRatio(
    Math.min(devicePixelRatio, [0.74, 1, 1.35, 2][S.quality]) * scale,
  );
  render.setSize(innerWidth, innerHeight, false);
  invalidate();
  render.shadowMap.enabled = S.quality !== 0;
  render.shadowMap.needsUpdate = true;
  resize();
}
function paint(dt = 0.016) {
  updateCam(dt);
  lighting();
  if (
    !cachedView(
      software && S.quality <= 1 && !events.length && !S.active && !view.intro,
    )
  )
    draw(control.getDistance());
  status();
}
function loop(now) {
  let elapsed = (now - previous) / 1000;
  previous = now;
  let dt = Math.min(software ? 0.45 : 0.11, Math.max(0, elapsed));
  simulate(dt);
  paint(dt);
  frames++;
  if (now - lastFrame >= 1100) {
    S.fps = Number(
      ((frames * 1000) / (now - lastFrame)).toFixed(
        (frames * 1000) / (now - lastFrame) < 10 ? 1 : 0,
      ),
    );
    frames = 0;
    lastFrame = now;
    if (S.adaptive && now > adapt) {
      let next =
        S.fps < 26
          ? Math.max(software ? 0.84 : 0.68, scale - 0.16)
          : S.fps > 53
            ? Math.min(1, scale + 0.06)
            : scale;
      if (next !== scale) {
        scale = next;
        size(false);
        adapt = now + 2200;
      }
    }
  }
  requestAnimationFrame(loop);
}
async function ready(n, label) {
  document.querySelector("#progress").value = n;
  document.querySelector("#status").textContent = label;
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
}
async function boot() {
  await ready(1, "塑造山脉与海岸");
  land();
  await ready(2, "建造街区与港口");
  town();
  batchAll();
  aoMesh();
  ocean();
  await ready(3, "初始化刚体与海浪");
  await physics();
  if (software && !test) {
    S.quality = 1;
    S.adaptive = false;
  }
  size();
  window.addEventListener("resize", () => size());
  cameraMode(0);
  hud(size);
  simulate(0.017);
  await ready(4, "预热光影与粒子着色器");
  await render.compileAsync(scene, cam);
  await ready(5, "准备镜头");
  if (
    !test &&
    !software &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    intro();
  paint(0);
  await ready(6, "小镇已就绪");
  document.querySelector("#load").remove();
  if (test)
    Object.assign(window, {
      control,
      S,
      simulate,
      reset,
      launch,
      view,
      events,
      loose,
      homes,
      render,
      paint,
      cam,
      boats,
      cars,
      scene,
      stepFrame: loop,
    });
  else {
    previous = lastFrame = performance.now();
    requestAnimationFrame(loop);
  }
}
boot().catch((e) => {
  console.error(e);
  document.querySelector("#status").textContent =
    "初始化失败，请启用 WebGL 2 后刷新";
});
