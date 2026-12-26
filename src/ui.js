import "@fontsource/barlow-condensed/latin-800-italic.css";
import "@fontsource/rajdhani/latin-600.css";
import "@fontsource/rajdhani/latin-700.css";
import "./ui.css";
import {
  Clock3,
  Wind,
  Sun,
  Moon,
  CloudLightning,
  Activity,
  Building2,
  House,
  Waves,
  Boxes,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Settings,
  Maximize,
  Minimize,
  Camera,
  RotateCcw,
  EyeOff,
  Eye,
  Video,
  Pause,
  Play,
  FastForward,
  TriangleAlert,
  CircleHelp,
  ChartNoAxesColumn,
  MapPin,
  X,
  Radio,
  Square,
  Crosshair,
  Skull,
  CloudSun,
} from "lucide";
import { state as S, render, homes } from "./core.js";
import { view as v, cameraMode, intro } from "./camera.js";
import { launch, reset, events, stop, radii } from "./simulation.js";
import { sound, audioInit } from "./audio.js";
import { icons, logo, accents } from "./art.js";
let $ = (id) => document.getElementById(id),
  txt = (id, x) => {
    let el = $(id);
    if (el.textContent !== String(x)) el.textContent = x;
  };
function ico(i, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${i
    .map(
      ([tag, attrs]) =>
        "<" +
        tag +
        " " +
        Object.entries(attrs)
          .map(([k, val]) => k + '="' + val + '"')
          .join(" ") +
        "/>",
    )
    .join("")}</svg>`;
}
const btn = (id, title, i, label = "") =>
  `<button id="${id}" aria-label="${title}" title="${title}">${ico(i)}${label}</button>`;
const names = ["龙卷风", "海啸", "地震", "陨石撞击", "末日模式"],
  eng = ["TORNADO", "TSUNAMI", "EARTHQUAKE", "METEOR IMPACT", "APOCALYPSE"],
  modes = [
    "自由视角",
    "等距沙盘",
    "街道漫游",
    "灾害追踪",
    "电影运镜",
    "高空俯瞰",
  ],
  speeds = [0.1, 0.25, 0.5, 1, 2, 4];
let fold = false,
  popup = "",
  messageAt = 0,
  previousMode = -1,
  previousPaused = null,
  previousWeather = "",
  params = [50, 50, 50, 50, 50],
  levels = [7, 7, 7, 7, 10];
const range = (id, name, value, max = 100, min = 0) =>
  `<label class="range"><span>${name}</span><b id="${id}V">${value}</b><input aria-label="${name}" id="${id}" type="range" min="${min}" max="${max}" value="${value}"></label>`;
export function hud(resize) {
  $("ui").innerHTML = `
 <div class="brand">${logo}<div><strong>COASTAL <em>CHAOS</em></strong><small>滨海浩劫</small></div></div>
 <div class="glass top"><span>${ico(Clock3)}<b id="clock"></b></span><span id="weather"></span><span>${ico(Wind)}<b id="wind"></b><small>m/s</small></span><span class="fps">${ico(Activity)}<b id="fps"></b><small>FPS</small></span><span id="state"><i></i><strong id="stateText">平静</strong></span></div>
 <div class="tools glass">${btn("audio", "声音", Volume2)}${btn("help", "操作指南", CircleHelp)}${btn("config", "设置", Settings)}${btn("full", "全屏 F", Maximize)}</div>
 <button id="north" title="复位视角"><b>N</b><svg viewBox="0 0 70 70"><circle cx="35" cy="35" r="29" fill="none" stroke="white" stroke-dasharray="1 5.5" stroke-width="3"/><path d="M35 11 43 38 35 34 27 38Z" fill="#ffb63e"/><path d="M35 59 27 38 35 42 43 38Z" fill="white"/></svg></button>
 <div id="stats" class="glass"><button id="fold">${ico(ChartNoAxesColumn, 19)} 城市监测 <span>LIVE</span>${ico(ChevronDown, 15)}</button><div class="records">
 ${[
   [Building2, "建筑总数", "total"],
   [House, "受损建筑", "damaged"],
   [Waves, "淹没面积", "water"],
   [Boxes, "活跃刚体", "active"],
 ]
   .map(([i, s, id]) => `<div>${ico(i, 15)}${s}<b id="${id}"></b></div>`)
   .join("")}
 <section>城市损毁率 <b id="ratio"></b></section><div class="meter"><div id="meter"></div></div></div></div>
 <div id="dock">
 <div class="docklabel"><span></span>${ico(TriangleAlert, 15)} 灾害控制 <span></span></div>
 <nav>${icons.map((art, i) => `<button id="d${i}" style="--accent:${accents[i]}" aria-label="${names[i]}"><kbd>${i + 1}</kbd>${art}<div>${names[i]}</div></button>`).join("")}</nav>
 </div>
 <div class="bottom"><div class="glass camera">${btn("camera", "切换镜头", Video, '<span id="mode"></span>' + ico(ChevronDown, 15))}</div>
 <div class="glass speed">${btn("pause", "暂停 / 继续 Space", Pause)}<u></u>${btn("slower", "减速", ChevronLeft)}<button title="模拟速度" id="speed"></button>${btn("faster", "加速", ChevronRight)}</div>
 <div class="glass extras">${btn("rebuild", "重建城市 R", RotateCcw)}${btn("shot", "保存实景截图", Camera)}${btn("hide", "隐藏界面 H", EyeOff)}</div></div>
 <aside id="panel" class="glass" hidden>
 <header>${ico(Radio)}<div id="name"></div>${btn("close", "取消选择", X)}</header>
 ${range("power", "灾害强度", 7, 10, 1)}${range("param", "参数", 50)}
 <div id="range"></div><div class="hint">${ico(MapPin, 15)}<span id="site"></span></div>
 <button id="go">${ico(Crosshair, 17)} 释放灾害</button><button id="apoc">${ico(Skull, 16)} 末日模式</button>
 </aside>
 <button id="stop" class="glass" hidden>${ico(Square, 13)} 停止灾害</button>
 <article id="popup" class="glass" hidden></article>
 <div id="toast"></div>`;
  document.body.insertAdjacentHTML(
    "beforeend",
    `<button class="glass" id="show" title="恢复界面">${ico(Eye)}</button><div id="movie"><strong>COASTAL <em>CHAOS</em></strong><small>滨 海 浩 劫</small></div><button id="skip" class="glass">跳过开场 ${ico(FastForward, 15)}</button>`,
  );
  txt("total", homes.length);
  const click = (id, fn) =>
    ($(id).onclick = () => {
      fn();
      status();
      $(id)?.blur();
    });
  function notify(text) {
    txt("toast", text);
    messageAt = performance.now();
    $("toast").classList.add("on");
  }
  function pop(type = "") {
    popup = popup === type ? "" : type;
    let el = $("popup");
    el.hidden = !popup;
    if (!popup) return;
    el.className = "glass " + popup;
    let title = {
      camera: "镜头模式",
      config: "模拟设置",
      help: "操作指南",
      speed: "模拟速度",
    }[popup];
    let html = `<header>${title}${btn("dismiss", "关闭", X)}</header>`;
    if (type === "camera" || type === "speed") {
      let list = type === "camera" ? modes : speeds;
      html += list
        .map(
          (s, i) =>
            `<button class="option ${(type === "camera" ? v.mode === i : S.speed === s) ? "selected" : ""}" id="opt${i}">${s}${type === "speed" ? "×" : ""}</button>`,
        )
        .join("");
      el.innerHTML = html;
      list.forEach((s, i) =>
        click("opt" + i, () => {
          if (type === "camera") {
            cameraMode(i);
            if (i === 3 && !events.length) notify("释放灾害后自动追踪");
          } else {
            S.speed = s;
            S.paused = false;
          }
          pop();
        }),
      );
    } else if (type === "help") {
      el.innerHTML =
        html +
        `<p>选择底部灾害，在地图上点选目标，调节强度后释放。海啸以选定的海岸段为中心，由外海涌入。灾害可以叠加，重建可恢复小镇。</p><p>左键旋转 · 右键平移 · 滚轮缩放<br>单指旋转 · 双指平移和缩放<br>街道模式下拖动环视，WASD 行走</p><p>WASD 移动　Q / E 降低或升高<br>1 – 4 选择灾害　空格 暂停<br>R 重建　F 全屏　H 隐藏界面<br>Esc 关闭面板　双击空白处恢复界面</p>`;
    } else {
      el.innerHTML =
        html +
        `<label>渲染质量<select id="quality">${["LOW · 流畅", "MEDIUM · 均衡", "HIGH · 高清", "ULTRA · 极致"].map((s, i) => `<option value="${i}">${s}</option>`).join("")}</select></label>
 ${[
   ["adaptive", "自适应分辨率"],
   ["shake", "地震与冲击镜头震动"],
   ["slow", "陨石撞击慢动作"],
   ["cycle", "昼夜循环"],
 ]
   .map(
     ([k, s]) =>
       `<label>${s}<input type="checkbox" id="${k}" ${S[k] ? "checked" : ""}></label>`,
   )
   .join("")}
 ${range("hour", "太阳时", Math.floor(S.hour * 10), 239)}
 ${range("all", "总音量", sound.all * 100)}${range("env", "环境音量", sound.env * 100)}${range("fx", "灾害音量", sound.fx * 100)}
 <button id="again" class="option">重播开场</button>`;
      $("quality").value = S.quality;
      $("quality").onchange = (e) => {
        S.quality = +e.target.value;
        resize();
      };
      for (let k of ["adaptive", "shake", "slow", "cycle"])
        $(k).onchange = (e) => {
          S[k] = e.target.checked;
          if (k === "adaptive") resize();
        };
      for (let k of ["all", "env", "fx", "hour"]) {
        let update = () => {
          let x = +$(k).value;
          if (k === "hour") {
            S.hour = x / 10;
          } else sound[k] = x / 100;
          txt(k + "V", k === "hour" ? timeText(x / 10) : x + "%");
          fill($(k));
        };
        $(k).oninput = () => {
          if (k === "hour") {
            S.cycle = $("cycle").checked = false;
          }
          update();
        };
        if (k === "hour") {
          txt("hourV", timeText(S.hour));
          fill($(k));
        } else update();
      }
      click("again", () => {
        pop();
        select(-1);
        intro();
      });
    }
    click("dismiss", () => pop());
  }
  function fill(input) {
    input.style.setProperty(
      "--percent",
      (100 * (input.value - input.min)) / (input.max - input.min) + "%",
    );
  }
  function inputs() {
    let i = v.sel;
    v.l = levels[i] = +$("power").value;
    v.p = params[i] = +$("param").value;
    fill($("power"));
    fill($("param"));
    txt("powerV", v.l + " / 10");
    txt(
      "paramV",
      [
        Math.round((v.p - 50) * 1.95) + "°",
        (8 + v.p * 0.073).toFixed(1) + " m/s",
        ((15 + v.p * 0.17) / 6.283).toFixed(1) + " Hz",
        Math.round(27 + v.p * 0.27) + " m/s",
        "",
      ][i],
    );
    txt(
      "range",
      i === 4
        ? "地震 · 龙卷风 · 海啸 · 陨石"
        : (i === 1 ? "主要波峰宽度约 " : "中心影响半径约 ") +
            Math.round(radii[i](v.l) * (i === 1 ? 2 : 1)) +
            " m",
    );
  }
  function select(i) {
    pop();
    v.sel = i;
    $("panel").hidden = i < 0;
    for (let j = 0; j < 4; j++)
      $("d" + j).classList.toggle("selected", i === j);
    if (i < 0) return;
    txt(
      "site",
      (innerWidth < 500 ? "定位 " : "点击地图定位　") +
        Math.round(v.x) +
        " , " +
        Math.round(v.z),
    );
    let panel = $("panel");
    panel.style.setProperty("--accent", accents[i]);
    $("name").innerHTML = names[i] + "<small>" + eng[i] + "</small>";
    $("power").value = levels[i];
    $("param").value = params[i];
    $("param").parentNode.hidden = i === 4;
    $("param").parentNode.firstChild.textContent = [
      "移动方向",
      "推进速度",
      "振动频率",
      "下落速度",
      "",
    ][i];
    $("apoc").hidden = i === 4;
    inputs();
  }
  $("power").oninput = $("param").oninput = inputs;
  for (let i = 0; i < 4; i++)
    click("d" + i, () => select(i === v.sel ? -1 : i));
  click("close", () => select(-1));
  click("apoc", () => select(4));
  click("go", () => {
    launch(v.sel, v.l, v.p, v.x, v.z);
    notify(names[v.sel] + " · " + v.l + " 级预警");
    select(-1);
  });
  click("stop", () => {
    stop();
    notify("灾害已停止 · 保留受损状态");
  });
  click("rebuild", () => {
    reset();
    select(-1);
    notify("城市已重建");
  });
  click("audio", () => {
    sound.mute = !sound.mute;
    $("audio").innerHTML = ico(sound.mute ? VolumeX : Volume2);
  });
  click("pause", () => (S.paused = !S.paused));
  for (let id of ["config", "help", "camera", "speed"])
    click(id, () => pop(id));
  click("fold", () => {
    $("stats").classList.toggle("folded");
    fold = !fold;
  });
  click("north", () => cameraMode(0));
  for (let id of ["hide", "show"])
    click(id, () => document.body.classList.toggle("clean"));
  click("skip", () => cameraMode(0));
  click("slower", () => {
    S.speed = speeds[Math.max(0, speeds.indexOf(S.speed) - 1)];
    S.paused = false;
  });
  click("faster", () => {
    S.speed = speeds[Math.min(5, speeds.indexOf(S.speed) + 1)];
    S.paused = false;
  });
  click("full", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      notify("浏览器限制全屏，可使用 F11");
    }
  });
  document.onfullscreenchange = () =>
    ($("full").innerHTML = ico(
      document.fullscreenElement ? Minimize : Maximize,
    ));
  click("shot", () => {
    let a = document.createElement("a");
    a.download = "COASTAL-CHAOS-" + Date.now() + ".png";
    a.href = render.domElement.toDataURL("image/png");
    a.click();
    notify("已保存无界面截图");
  });
  render.domElement.addEventListener("pointerdown", () => {
    if (popup) pop();
  });
  render.domElement.ondblclick = () => document.body.classList.remove("clean");
  // A finger can lift over a different SVG child than the one it first touched.
  let pressed;
  document.addEventListener(
    "touchstart",
    (e) => {
      pressed = e.touches.length === 1 ? e.target.closest("button") : null;
    },
    { passive: true },
  );
  document.addEventListener(
    "touchend",
    (e) => {
      const t = e.changedTouches[0],
        b = pressed;
      pressed = null;
      if (
        b &&
        document.elementFromPoint(t.clientX, t.clientY)?.closest("button") ===
          b &&
        e.cancelable
      ) {
        e.preventDefault();
        b.click();
      }
    },
    { passive: false },
  );
  window.addEventListener("pointerdown", audioInit, { once: true });
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    audioInit();
    if (v.intro) {
      cameraMode(0);
      return;
    }
    let id = {
      Space: "pause",
      KeyF: "full",
      KeyH: "hide",
      KeyR: "rebuild",
      Digit1: "d0",
      Digit2: "d1",
      Digit3: "d2",
      Digit4: "d3",
    }[e.code];
    if (id) {
      e.preventDefault();
      $(id).click();
    }
    if (e.code === "Escape") {
      if (popup) pop();
      else select(-1);
      document.body.classList.remove("clean");
    }
  });
}
function timeText(h) {
  return [Math.floor(h), Math.floor((h % 1) * 60 + 0.001)]
    .map((x) => String(x).padStart(2, 0))
    .join(":");
}
export function status() {
  let list = events.filter((e) => e.t >= 0),
    night = S.hour < 6 || S.hour > 18,
    weather =
      S.storm > 0.48
        ? "雷暴"
        : S.storm > 0.1
          ? "多云"
          : night
            ? "晴夜"
            : "晴朗";
  if (previousWeather !== weather) {
    $("weather").innerHTML =
      ico(
        S.storm > 0.48
          ? CloudLightning
          : S.storm > 0.1
            ? CloudSun
            : night
              ? Moon
              : Sun,
        19,
      ) + weather;
    previousWeather = weather;
  }
  if (popup === "config" && S.cycle) {
    $("hour").value = Math.floor(S.hour * 10);
    txt("hourV", timeText(S.hour));
  }
  let count = homes.filter((o) => o.stage).length,
    ratio = (100 * homes.reduce((s, o) => s + o.damage, 0)) / homes.length;
  txt("clock", timeText(S.hour));
  txt("fps", S.fps || "–");
  txt("wind", S.wind.toFixed(1));
  txt("mode", modes[v.mode]);
  txt("speed", S.speed + "×");
  txt("damaged", count);
  txt("ratio", ratio.toFixed(1) + "%");
  txt("active", S.active);
  txt("water", S.flood.toLocaleString() + " m²");
  $("meter").style.width = ratio + "%";
  $("north").style.transform = "rotate(" + -v.angle + "rad)";
  $("stop").hidden = !events.length;
  $("state").classList.toggle("danger", !!list.length);
  txt(
    "stateText",
    S.paused
      ? "已暂停"
      : list.length > 1
        ? "复合灾害"
        : list.length
          ? names[list[0].type]
          : "平静",
  );
  if (v.sel >= 0)
    txt(
      "site",
      (innerWidth < 500 ? "定位 " : "点击地图定位　") +
        Math.round(v.x) +
        " , " +
        Math.round(v.z),
    );
  if (previousPaused !== S.paused) {
    $("pause").innerHTML = ico(S.paused ? Play : Pause, 19);
    previousPaused = S.paused;
  }
  if (performance.now() - messageAt > 2400) $("toast").classList.remove("on");
  if (v.intro)
    $("movie").style.opacity = Math.min(
      1,
      Math.max(0, (v.intro - 4.8) * 1.4),
      Math.max(0, (7.8 - v.intro) * 1.8),
    );
}
