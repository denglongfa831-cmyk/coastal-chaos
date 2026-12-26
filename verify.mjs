import { chromium } from "playwright";
import assert from "node:assert/strict";
let browser = await chromium.launch({
  executablePath: process.env.BROWSER || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
    "--disable-dev-shm-usage",
  ],
});
let p = await browser.newPage({
  viewport: { width: 980, height: 640 },
  hasTouch: true,
});
let errors = [];
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
  console.log(m.text().slice(0, 600));
});
p.on("pageerror", (e) => {
  errors.push(e.stack);
  console.log(e.stack);
});
try {
  await p.goto("http://localhost:5150/?test");
  await p.waitForFunction(() => window.paint !== undefined, null, {
    timeout: 90000,
  });
  let click = (id) => p.locator("#" + id).click({ timeout: 12000 });
  await click("d0");
  await p.mouse.click(592, 359);
  await p.locator("#power").fill("9");
  await p.evaluate(() => paint());
  await p.screenshot({ path: "../panel.png" });
  await click("go");
  await click("d2");
  await click("go");
  assert.equal(await p.evaluate(() => events.length), 2);
  await p.keyboard.press("Space");
  assert.equal(await p.evaluate(() => S.paused), true);
  await p.keyboard.press("Space");
  await click("faster");
  assert.equal(await p.evaluate(() => S.speed), 2);
  await p.evaluate(() => {
    simulate(1.8);
    console.log("compound", events.length, view.x, view.z, S.active);
  });
  await p.keyboard.press("r");
  await p.evaluate(() => {
    console.log(
      "reset",
      events.length,
      S.active,
      S.flood,
      loose.size,
      homes.reduce((a, o) => a + o.damage, 0),
    );
  });
  await click("config");
  await p.locator("#quality").selectOption("1");
  await p.locator("#hour").fill("211");
  await p.locator("#slow").check();
  await p.locator("#all").fill("26");
  await click("dismiss");
  await click("camera");
  await click("opt5");
  assert.equal(await p.evaluate(() => view.mode), 5);
  await click("north");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForTimeout(600);
  await p.evaluate(() => paint());
  await p.locator("#d1").tap();
  await p.waitForTimeout(500);
  await p.evaluate(() => paint());
  await p.screenshot({ path: "../mobile.png" });
  await p.evaluate(() => document.getElementById("close").click());
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(700);
  await p.evaluate(() => {
    S.hour = 14.5;
    document.getElementById("north").click();
    paint();
  });
  await p.screenshot({ path: "../portrait.png" });
  await p.evaluate(() => {
    for (let k of [
      "click",
      "pointerdown",
      "pointerup",
      "pointercancel",
      "touchend",
    ])
      window.addEventListener(k, (e) =>
        console.log(k, e.target.tagName, e.target.closest("button")?.id),
      );
  });
  let before = await p.evaluate(() => cam.position.toArray());
  let c = await p.context().newCDPSession(p);
  for (let [type, touchPoints] of [
    ["touchStart", [{ x: 170, y: 309 }]],
    ["touchMove", [{ x: 222, y: 341 }]],
    ["touchEnd", []],
  ])
    await c.send("Input.dispatchTouchEvent", { type, touchPoints });
  assert.notDeepEqual(await p.evaluate(() => cam.position.toArray()), before);
  await p.waitForTimeout(750);
  console.log(
    "size",
    await p.evaluate(() => [
      innerWidth,
      innerHeight,
      cam.position.toArray(),
      view.sel,
    ]),
  );
  await p.locator("#d1").tap();
  await p.waitForTimeout(600);
  await p.evaluate(() => paint());
  await p.touchscreen.tap(68, 306);
  await p.screenshot({ path: "../touch.png" });
  await click("go");
  console.log(
    "mobile launch",
    await p.evaluate(() => [events[0].type, view.x, view.z]),
  );
  await click("rebuild");
  await p.evaluate(() => {
    S.slow = false;
  });
  console.log(
    "cycles",
    await p.evaluate(() => {
      let out = [];
      for (let i = 0; i < 6; i++) {
        reset();
        launch(3, 8, 50, 0, i % 2 ? 36 : -10);
        for (let j = 0; j < 120; j++) simulate(0.05);
        out.push([
          events[0].splash,
          loose.size,
          S.flood,
          scene.children.length,
        ]);
      }
      reset();
      return [out, S.active, S.flood, loose.size, scene.children.length];
    }),
  );
  console.log("errors", errors);
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}
