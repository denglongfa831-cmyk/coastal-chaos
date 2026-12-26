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
let p = await browser.newPage({ viewport: { width: 1152, height: 720 } });
p.on("console", (m) => console.log(m.text().slice(0, 1200)));
p.on("pageerror", (e) => console.log(e.stack));
let t = Date.now();
await p.goto("http://localhost:5150/?test");
await p.waitForFunction(() => window.paint !== undefined, null, {
  timeout: 90000,
});
console.log("load", (Date.now() - t) / 1000);
console.log(
  await p.evaluate(async () => {
    let { scene } = window;
    const stats = [];
    for (let q of [1, 0]) {
      S.quality = q;
      render.shadowMap.enabled = q > 0;
      render.setPixelRatio(q ? 0.94 : 0.65);
      for (let j = 0; j < 5; j++) {
        let start = performance.now();
        simulate(0.05);
        paint();
        render
          .getContext()
          .readPixels(2, 2, 1, 1, 6408, 5121, new Uint8Array(4));
        stats.push([q, performance.now() - start, { ...render.info.render }]);
      }
    }
    let top = scene.children
      .map((m) => [
        m.geometry?.type,
        m.count,
        ((m.geometry?.index?.count ||
          m.geometry?.attributes.position.count ||
          0) *
          (m.count || 1)) /
          3,
      ])
      .sort((a, b) => b[2] - a[2])
      .slice(0, 20);
    return { stats, top };
  }),
);
await browser.close();
