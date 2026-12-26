import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.BROWSER || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
try {
  const p = await b.newPage({
    viewport: { width: 854, height: 512 },
    hasTouch: true,
  });
  let errors = [];
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
    console.log(m.text().slice(0, 300));
  });
  p.on("pageerror", (e) => {
    console.log(e.stack);
    errors.push(e.stack);
  });
  await p.goto("http://localhost:5150/?test");
  await p.waitForFunction(() => window.paint !== undefined, null, {
    timeout: 90000,
  });
  const click = (id) => p.locator("#" + id).click({ timeout: 18000 });
  await click("config");
  await p.locator("#quality").selectOption("0");
  await click("again");
  await p.evaluate(() => paint(2.1));
  await p.screenshot({ path: "../intro.png" });
  await click("skip");
  await click("audio");
  await click("audio");
  await click("help");
  await click("dismiss");
  await click("hide");
  await click("show");
  await click("fold");
  await click("fold");
  await click("speed");
  await click("opt0");
  assert.equal(await p.evaluate(() => S.speed), 0.1);
  await click("d0");
  await click("apoc");
  await click("go");
  assert.equal(await p.evaluate(() => events.length), 4);
  await click("stop");
  assert.equal(await p.evaluate(() => events.length), 0);
  await click("rebuild");
  for (let i of [1, 2, 3, 4, 5, 0]) {
    await click("camera");
    await click("opt" + i);
    let mode = await p.evaluate(() => {
      paint(0.016);
      return view.mode;
    });
    assert.equal(i, mode);
    if (i === 2) await p.screenshot({ path: "../street.png" });
  }
  let download = p.waitForEvent("download");
  await click("shot");
  console.log("saved", (await download).suggestedFilename());
  await click("full");
  await p.waitForTimeout(800);
  console.log(
    "fullscreen",
    await p.evaluate(() => !!document.fullscreenElement),
  );
  if (await p.evaluate(() => !!document.fullscreenElement)) await click("full");
  let c = await p.context().newCDPSession(p);
  let before = await p.evaluate(() => control.getDistance());
  for (let [type, touchPoints] of [
    [
      "touchStart",
      [
        { x: 300, y: 202, id: 1 },
        { x: 440, y: 240, id: 2 },
      ],
    ],
    [
      "touchMove",
      [
        { x: 250, y: 210, id: 1 },
        { x: 490, y: 250, id: 2 },
      ],
    ],
    ["touchEnd", []],
  ])
    await c.send("Input.dispatchTouchEvent", { type, touchPoints });
  let after = await p.evaluate(() => control.getDistance());
  console.log("pinch", before, after);
  assert.notEqual(before, after);
  assert.equal(errors.length, 0);
  console.log("Passed");
} finally {
  await b.close();
}
