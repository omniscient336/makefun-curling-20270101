// Deterministic screenshots + interaction smoke test via puppeteer-core
// driving the system Chrome. Usage: node toolchain/shots.mjs
import puppeteer from "puppeteer-core";
import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const chrome = process.env.CHROME || "/opt/meta-chromium/chrome";
const browser = await puppeteer.launch({ executablePath: chrome, args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 720 });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(String(e)));
const scenes = [["menu", "1-menu"], ["aim", "2-aim"], ["sweep", "3-sweep"], ["score", "4-scorecard"]];
for (const [scene, name] of scenes) {
  await page.goto(`file://${root}/game/index.html?scene=${scene}`, { waitUntil: "domcontentloaded" });
  await new Promise((r) => setTimeout(r, 700));
  await page.screenshot({ path: `${root}/screenshots/${name}.jpg`, type: "jpeg", quality: 90 });
  console.log("shot", name);
}
// interaction: start match, call takeout, throw, let it settle
await page.goto(`file://${root}/game/index.html`, { waitUntil: "domcontentloaded" });
await page.keyboard.press("Enter");
await new Promise((r) => setTimeout(r, 600));
await page.keyboard.press("Digit4");
await page.keyboard.press("Space");
await new Promise((r) => setTimeout(r, 6000));
await page.screenshot({ path: `${root}/screenshots/5-live-play.jpg`, type: "jpeg", quality: 90 });
const perf = await page.evaluate(() => new Promise((resolve) => {
  let frames = 0; const start = performance.now();
  const tick = () => { frames++; if (performance.now() - start < 2000) requestAnimationFrame(tick);
    else resolve({ fps: Math.round(frames / 2), heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null }); };
  requestAnimationFrame(tick);
}));
console.log("perf", JSON.stringify(perf), "consoleErrors", errors.length, errors.slice(0, 3));
await browser.close();
if (errors.length) process.exit(1);
