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
  const p = await b.newPage({ viewport: { width: 640, height: 400 } });
  p.on("console", (m) => console.log(m.text().slice(0, 600)));
  p.on("pageerror", (e) => console.log(e.stack));
  await p.goto("http://localhost:5150/?test");
  await p.waitForFunction(() => window.paint !== undefined, null, {
    timeout: 90000,
  });
  let out = await p.evaluate(() => {
    let cycles = [],
      baseline = scene.children.length;
    for (let i of [1, 4, 3]) {
      reset();
      launch(i, 9, 55, 0, i === 3 ? 32 : -10);
      let flooded = 0,
        peak = 0;
      for (let j = 0; j < 650; j++) {
        simulate(0.05);
        flooded = Math.max(flooded, S.flood);
        peak = Math.max(peak, S.active);
      }
      let corrupt = [...loose].filter(
        (p) => !isFinite(p.pos.x + p.pos.y + p.pos.z),
      ).length;
      let result = {
        i,
        peak,
        flooded,
        ponds: S.flood,
        built: homes.length,
        damaged: homes.filter((o) => o.stage).length,
        collapsed: homes.filter((o) => o.stage === 4).length,
        corrupt,
        events: events.length,
      };
      console.log(JSON.stringify(result));
      reset();
      cycles.push({
        ...result,
        resetCount: scene.children.length - baseline,
        remaining: loose.size,
      });
    }
    return cycles;
  });
  for (let c of out) {
    assert.equal(c.events + c.corrupt + c.resetCount + c.remaining, 0);
    assert.ok(c.flooded > 0);
    if (c.i !== 3) assert.ok(c.collapsed > 0);
  }
} finally {
  await b.close();
}
