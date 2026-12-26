import { chromium } from "playwright";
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
  viewport: { width: +process.env.W || 1280, height: +process.env.H || 768 },
});
p.on("console", (m) => console.log(m.text().slice(0, 1200)));
p.on("pageerror", (e) => console.log(e.stack));
await p.goto("http://localhost:5150/?test");
await p.waitForFunction(() => window.paint !== undefined, null, {
  timeout: 90000,
});
for (let i of process.argv.slice(2).length
  ? process.argv.slice(2).map(Number)
  : [-1, 0, 1, 2, 3, 4]) {
  if (i >= 0)
    console.log(
      await p.evaluate((i) => {
        reset();
        launch(i, 9, 55, i === 0 ? -22 : 0, -10);
        let target = [8.55, 10.55, 6.3, 4.96, 12][i],
          max = 0;
        for (let j = 0; j < target * 20; j++) {
          simulate(0.05);
          max = Math.max(S.flood, max);
        }
        let result = [
          i,
          homes.filter((o) => o.stage).length,
          homes.filter((o) => o.stage === 4).length,
          S.active,
          max,
          loose.size,
          [...loose].filter((o) => !isFinite(o.pos.y)).length,
        ];
        if (i === 1) {
          cam.position.set(85, 49, 97);
          control.target.set(0, 6, 8);
          control.update();
        } else {
          cam.position.set(34, 64, 145);
          control.target.set(0, 8, 6);
          control.update();
        }
        paint();
        return result;
      }, i),
    );
  await p.screenshot({ path: "../scene" + i + ".png", timeout: 120000 });
}
await browser.close();
