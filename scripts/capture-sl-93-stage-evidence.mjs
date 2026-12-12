#!/usr/bin/env node
/** Full-stage element shots for SL-93 evidence (requires dev server on :3040). */
import { chromium } from "playwright";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "docs/sl-93-evidence");
const base = process.env.SL93_DEV_URL ?? "http://localhost:3040/venting#explorer";

async function setSlider(page, value) {
  await page.evaluate((v) => {
    const el = document.getElementById("vent-explode-range");
    if (!el) throw new Error("vent-explode-range missing");
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    setter.call(el, String(v));
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
}

const shots = [
  { slider: 0, file: "explorer-slider-0.png" },
  { slider: 50, file: "explorer-slider-50.png" },
  { slider: 100, file: "explorer-slider-100.png" },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto(base, { waitUntil: "networkidle" });
await page.waitForSelector(".vent-layered-stage", { timeout: 30_000 });

for (const { slider, file } of shots) {
  await setSlider(page, slider);
  await page.waitForTimeout(400);
  await page.locator(".vent-layered-stage").screenshot({ path: join(outDir, file) });
  console.log(`wrote ${file} (slider ${slider})`);
}

await browser.close();
console.log("capture-sl-93-stage-evidence: ok");