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
let p = await browser.newPage({ viewport: { width: 1280, height: 760 } });
p.on("console", (m) => console.log(m.text().slice(0, 400)));
p.on("pageerror", (e) => console.log(e.stack));
try {
  let t = Date.now();
  await p.goto("http://localhost:3000/");
  await p.waitForSelector("#load", { state: "detached", timeout: 90000 });
  console.log("boot seconds", (Date.now() - t) / 1000);
  await p.waitForTimeout(11500);
  await p.screenshot({ path: "../prod.png", timeout: 120000 });
  for (let i = 0; i < 2; i++) {
    let stats = await p.evaluate(async () => {
      let t = performance.now(),
        count = 0;
      while (performance.now() - t < 12000) {
        await new Promise((r) => requestAnimationFrame(r));
        count++;
      }
      return [
        count,
        (performance.now() - t) / 1000,
        document.querySelector("#fps").textContent,
        document.querySelector("#active").textContent,
      ];
    });
    console.log(i ? "disaster" : "calm", stats);
    if (!i) {
      await p.evaluate(() => {
        document.querySelector("#d3").click();
        document.querySelector("#go").click();
        document.querySelector("#faster").click();
      });
    }
  }
  await p.screenshot({ path: "../boom.png", timeout: 120000 });
  await p.keyboard.press("r");
  await p.waitForFunction(
    () => document.querySelector("#ratio").textContent === "0.0%",
    null,
    { timeout: 60000 },
  );
  console.log("reset", await p.locator("#ratio").textContent());
} finally {
  await browser.close();
}
