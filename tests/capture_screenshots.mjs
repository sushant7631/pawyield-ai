#!/usr/bin/env node
/**
 * Capture demo screenshots of the local app into docs/.
 * Start the app first with `node server.mjs`, then run `node tests/capture_screenshots.mjs`.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { launchChrome } from "./browser.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "docs");
const URL_ = process.env.APP_URL || "http://127.0.0.1:4173/";
fs.mkdirSync(OUT, { recursive: true });

const b = await launchChrome();
const click = (id) => b.evaluate(`document.getElementById("${id}").click()`);
try {
  await b.viewport(1280, 900, 2);
  await b.goto(URL_);
  const shots = [
    ["tabBtnPlanner", "demo-tab1-risk.png"],
    ["tabBtnPhoto", "demo-tab2-photo.png", "btnSampleBlurry"],
    ["tabBtnPortfolio", "demo-tab3-optimizer.png"],
    ["tabBtnValidation", "demo-tab4-economics.png"],
  ];
  for (const [tab, file, action] of shots) {
    await click(tab);
    if (action) await click(action);
    await b.sleep(150);
    await b.screenshot(path.join(OUT, file));
    console.log("saved docs/" + file);
  }
  await click("btnReset");
  await b.viewport(390, 844, 2, true);
  await b.sleep(150);
  await b.screenshot(path.join(OUT, "demo-mobile.png"));
  console.log("saved docs/demo-mobile.png");
  if (b.errors.length) { console.error(b.errors); process.exitCode = 1; }
} finally {
  await b.close();
}
