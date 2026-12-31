#!/usr/bin/env node
/**
 * Automated verification suite for PawYield AI (PetFinder.my - AI Fur Good 2027).
 * Run with: node tests/run_tests.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  predictLongStayFromVector,
  predictPetProfile,
  predictPawpularityFromVector,
  analyzePhotoCounterfactuals,
  optimizeSponsorAllocation,
  evaluatePledgeIntegrity,
} from "../app/inference.js";
import { analyzeImageDataToFlags } from "../app/photo-analyzer.js";
import { createServer } from "../server.mjs";
import { I18N, LANGS, translate, URGENCY_KEYS, CATEGORY_KEYS, milestoneKey } from "../app/i18n.js";
import { FIELD_RULES, DEFAULTS, validateNumber, validateFields, createDemoState, buildActionPlan, actionPlanToCSV, actionPlanToJSON, csvCell, computeEconomics } from "../app/plan.js";
import { MAX_BUDGET_RM, computeCarePlan } from "../app/inference.js";
import { findChrome, launchChrome } from "./browser.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

let passed = 0;
function test(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed++;
      console.log(`  PASS  ${name}`);
    });
}

const weightsPath = path.join(ROOT, "app", "model-weights.json");
const weightsRaw = fs.readFileSync(weightsPath, "utf8");
const weights = JSON.parse(weightsRaw);
const samplePets = JSON.parse(fs.readFileSync(path.join(ROOT, "app", "sample-pets.json"), "utf8"));

const isSynthetic = String(weights.data_sources.adoption_model).startsWith("synthetic");

await test("1. model-weights.json exists, is compact (<100KB), and beats dummy baselines", () => {
  const bytes = Buffer.byteLength(weightsRaw, "utf8");
  assert.ok(bytes > 2000 && bytes < 100_000, `Unexpected weights size: ${bytes}`);
  const cv1 = weights.model_1_long_stay.cv_metrics_5fold;
  assert.ok(cv1.blend_55lr_45gbdt.roc_auc > cv1.dummy_majority.roc_auc + (isSynthetic ? 0.1 : 0.05), "Model 1 must beat dummy AUC");
  assert.ok(cv1.blend_55lr_45gbdt.brier_score < cv1.dummy_majority.brier_score, "Model 1 must beat dummy Brier");
  const cv2 = weights.model_2_pawpularity.cv_metrics_5fold;
  assert.ok(cv2.blend_60ridge_40gbdt.rmse < cv2.dummy_mean.rmse, "Model 2 must beat dummy RMSE");
});

await test("2. Model 1 JS inference matches Python reference cases within <1e-5", () => {
  for (const rc of weights.model_1_long_stay.reference_cases) {
    const out = predictLongStayFromVector(weights, rc.vec);
    const diff = Math.abs(out.prob - rc.expected_prob);
    assert.ok(diff < 1e-5, `Parity mismatch on ${rc.name}: js=${out.prob} py=${rc.expected_prob}`);
  }
});

await test("3. Model 2 JS inference matches Python reference cases within <1e-4", () => {
  for (const rc of weights.model_2_pawpularity.reference_cases) {
    const out = predictPawpularityFromVector(weights, rc.vec);
    const diff = Math.abs(out.score - rc.expected_score);
    assert.ok(diff < 1e-4, `Parity mismatch on ${rc.name}: js=${out.score} py=${rc.expected_score}`);
  }
});

await test("4. Pet profile edge cases (NaN, empty, extreme age, zero photos) never crash", () => {
  const edgePets = [
    {},
    { Type: "bad", Age: -50, Fee: NaN, PhotoAmt: 0, Health: 3, Description: "" },
    { Type: 2, Age: 999, Fee: 99999, PhotoAmt: 50, Health: 1, Vaccinated: 1, Dewormed: 1, Sterilized: 1 },
  ];
  for (const p of edgePets) {
    const res = predictPetProfile(weights, p);
    assert.ok(Number.isFinite(res.prob) && res.prob >= 0 && res.prob <= 1);
    assert.ok(res.care.milestones.length >= 1);
    assert.ok(res.care.totalGoalRM >= 15);
  }
  // Senior injured dog with 0 photos must score higher risk than healthy young kitten with 6 photos
  const highRisk = predictPetProfile(weights, samplePets[0]);
  const lowRisk = predictPetProfile(weights, samplePets[4]);
  assert.ok(highRisk.prob > lowRisk.prob + (isSynthetic ? 0.25 : 0), `Expected Kopi (${highRisk.prob}) >> Lulu (${lowRisk.prob})`);
});

await test("5. Photo counterfactual coaching identifies positive uplift for blurry/occluded photo", () => {
  const badFlags = {
    "Subject Focus": 0, Eyes: 0, Face: 1, Near: 0, Action: 0, Accessory: 0,
    Group: 0, Collage: 1, Human: 0, Occlusion: 1, Info: 1, Blur: 1,
  };
  const out = analyzePhotoCounterfactuals(weights, badFlags);
  assert.ok(out.recommendations.every((r) => r.upliftPoints > 0));
  if (isSynthetic) {
    assert.ok(out.recommendations.length >= 3, "Expected >=3 actionable photo fixes");
    assert.ok(out.recommendations[0].upliftPoints > 2.0, "Expected meaningful top fix uplift");
  }
});

await test("6. Client-side Canvas photo analyzer distinguishes sharp high-contrast vs flat blurry buffer", () => {
  const w = 64, h = 64;
  const flat = new Uint8ClampedArray(w * h * 4).fill(110);
  const sharp = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const inCenter = x >= 20 && x <= 44 && y >= 20 && y <= 44;
      const val = inCenter ? ((x + y) % 2 === 0 ? 235 : 25) : 130;
      sharp[i] = val; sharp[i + 1] = val; sharp[i + 2] = val; sharp[i + 3] = 255;
    }
  }
  const rFlat = analyzeImageDataToFlags({ width: w, height: h, data: flat });
  const rSharp = analyzeImageDataToFlags({ width: w, height: h, data: sharp });
  assert.equal(rFlat.suggestedFlags.Blur, 1, "Flat image should be flagged blurry");
  assert.equal(rSharp.suggestedFlags.Blur, 0, "High-edge center image should be sharp");
  assert.ok(rSharp.metrics.sharpnessVariance > rFlat.metrics.sharpnessVariance + 500);
});

await test("7. Sponsor portfolio optimizer respects budget & per-pet cap and prioritizes high-urgency pets", () => {
  const res = optimizeSponsorAllocation(weights, samplePets, 400, 0.35);
  assert.ok(res.totalAllocatedRM <= 400, "Must never exceed budget");
  assert.ok(res.petsFunded >= 2, "Cap must spread funds across multiple urgent pets");
  const topPet = res.allocations[0];
  assert.ok(topPet.allocatedRM > 0, "Highest urgency pet must receive funding");
  const big = optimizeSponsorAllocation(weights, samplePets, 1000, 0.15);
  assert.ok(big.allocations.every((a) => a.allocatedRM <= 150), "Per-pet cap must hold");
  assert.equal(big.totalAllocatedRM + big.unallocatedRM, 1000);
});

await test("8. Bot & abuse integrity guard allows clean pledge and blocks bots/bursts/unverified shelters", () => {
  const now = 1_700_000_000_000;
  const clean = evaluatePledgeIntegrity(
    { petId: "PF-SYN-001", milestoneId: "food-week", amountRM: 35, shelterVerified: true, honeypot: "", formFillMs: 4200, timestampMs: now },
    []
  );
  assert.equal(clean.allowed, true);
  assert.equal(clean.status, "VERIFIED");

  const bot = evaluatePledgeIntegrity(
    { petId: "PF-SYN-001", milestoneId: "food-week", amountRM: 35, shelterVerified: true, honeypot: "spam", formFillMs: 120, timestampMs: now },
    []
  );
  assert.equal(bot.allowed, false);
  assert.equal(bot.status, "BLOCKED");

  const unverified = evaluatePledgeIntegrity(
    { petId: "X", milestoneId: "m1", amountRM: 50, shelterVerified: false, honeypot: "", formFillMs: 3000, timestampMs: now },
    []
  );
  assert.equal(unverified.allowed, false);

  const burstHist = [
    { petId: "A", milestoneId: "m1", amountRM: 15, timestampMs: now - 5000 },
    { petId: "B", milestoneId: "m1", amountRM: 15, timestampMs: now - 3000 },
    { petId: "C", milestoneId: "m1", amountRM: 15, timestampMs: now - 1000 },
  ];
  const burst = evaluatePledgeIntegrity(
    { petId: "D", milestoneId: "m1", amountRM: 15, shelterVerified: true, honeypot: "", formFillMs: 2500, timestampMs: now },
    burstHist
  );
  assert.equal(burst.allowed, false);
});

await test("9. Kaggle notebook is valid nbformat 4 JSON with >=6 cells", () => {
  const nb = JSON.parse(fs.readFileSync(path.join(ROOT, "ml", "kaggle_notebook.ipynb"), "utf8"));
  assert.equal(nb.nbformat, 4);
  assert.ok(Array.isArray(nb.cells) && nb.cells.length >= 6);
});

await test("10. Local static server serves all app assets with HTTP 200 and 404 on missing path", async () => {
  const srv = createServer();
  await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
  const { port } = srv.address();
  try {
    for (const p of ["/", "/styles.css", "/app.js", "/inference.js", "/photo-analyzer.js", "/model-weights.json", "/sample-pets.json", "/i18n.js", "/plan.js"]) {
      const r = await fetch(`http://127.0.0.1:${port}${p}`);
      assert.equal(r.status, 200, `Expected 200 for ${p}, got ${r.status}`);
    }
    const r404 = await fetch(`http://127.0.0.1:${port}/does-not-exist.xyz`);
    assert.equal(r404.status, 404);
  } finally {
    srv.close();
  }
});


const html = fs.readFileSync(path.join(ROOT, "app", "index.html"), "utf8");
const appSrc = fs.readFileSync(path.join(ROOT, "app", "app.js"), "utf8");

await test("11. EN/BM/ZH have identical, non-empty keys and matching placeholders", () => {
  const keys = Object.keys(I18N.en).sort();
  assert.ok(keys.length > 200);
  const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join(",");
  for (const l of Object.keys(LANGS)) {
    assert.deepEqual(Object.keys(I18N[l]).sort(), keys, "key mismatch in " + l);
    for (const k of keys) {
      assert.ok(I18N[l][k].trim(), l + "." + k + " is empty");
      assert.equal(ph(I18N[l][k]), ph(I18N.en[k]), "placeholder mismatch in " + l + "." + k);
    }
  }
  const same = keys.filter((k) => I18N.bm[k] === I18N.en[k] && /[a-z]{4}/i.test(I18N.en[k].replace(/\{\w+\}/g, "")));
  assert.deepEqual(same, ["thModel"], "untranslated BM strings: " + same.join(","));
  const noHan = keys.filter((k) => !/\p{Script=Han}/u.test(I18N.zh[k]));
  assert.deepEqual(noHan, [], "ZH strings without Chinese: " + noHan.join(","));
});

await test("12. Every translation key used by the HTML, app and models exists", () => {
  const used = new Set();
  for (const m of html.matchAll(/data-i18n(?:-aria|-ph)?="([^"]+)"/g)) used.add(m[1]);
  for (const m of appSrc.matchAll(/\bt\("([A-Za-z0-9_]+)"[,)]/g)) used.add(m[1]);
  for (const m of appSrc.matchAll(/kpiHtml\("([A-Za-z0-9_]+)"/g)) used.add(m[1]);
  for (const m of appSrc.matchAll(/\bt\([^,()]*\? "([A-Za-z]+)" : "([A-Za-z]+)"\)/g)) { used.add(m[1]); used.add(m[2]); }
  for (const f of weights.model_1_long_stay.features) used.add("d_" + f);
  for (const f of weights.model_2_pawpularity.flag_columns) used.add("f_" + f);
  for (const k of [...Object.keys(weights.model_1_long_stay.cv_metrics_5fold), ...Object.keys(weights.model_2_pawpularity.cv_metrics_5fold)]) used.add("m_" + k);
  for (const k of Object.keys(weights.model_1_long_stay.subgroup_analysis)) used.add("g_" + k);
  for (const k of [...Object.values(URGENCY_KEYS), ...Object.values(CATEGORY_KEYS)]) used.add(k);
  for (const h of [1, 2, 3]) for (const m of computeCarePlan({ Health: h, Vaccinated: 2, Sterilized: 2 }, 0.9).milestones) {
    used.add(milestoneKey(m)); assert.ok(CATEGORY_KEYS[m.category]);
  }
  for (const r of analyzePhotoCounterfactuals(weights, { Blur: 1, Occlusion: 1, Collage: 1, Info: 1 }).recommendations) used.add(r.tipKey);
  for (const k of evaluatePledgeIntegrity({ honeypot: "x", formFillMs: 1, amountRM: -1 }).flagKeys) used.add(k);
  for (const k of ["errRequired", "errNumber", "errInteger", "errRange", "lightOk", "lightPoor", "flagVelocity", "flagDuplicate", "payFpx", "payDuit", "payCard"]) used.add(k);
  const missing = [...used].filter((k) => !(k in I18N.en));
  assert.deepEqual(missing, []);
  assert.equal(translate("xx", "dog"), "Dog");
});

await test("13. Action plan export covers every pet and milestone in CSV and JSON", () => {
  const plan = buildActionPlan(weights, samplePets, 600, 40);
  assert.equal(plan.pets.length, samplePets.length);
  assert.equal(plan.pets.reduce((s, p) => s + p.sponsor_allocation_rm, 0), plan.sponsor_pool.allocated_rm);
  assert.equal(plan.sponsor_pool.allocated_rm + plan.sponsor_pool.unallocated_rm, 600);
  for (const p of plan.pets) assert.equal(p.milestones.reduce((s, m) => s + m.amount_rm, 0), p.goal_rm);
  const csv = actionPlanToCSV(plan).trim().split("\r\n");
  assert.equal(csv.length - 1, plan.pets.reduce((s, p) => s + p.milestones.length, 0));
  assert.ok(csv[0].startsWith("pet_id,pet_name"));
  assert.deepEqual(JSON.parse(actionPlanToJSON(plan)), plan);
});

await test("14. CSV export escapes quotes and blocks spreadsheet formula injection", () => {
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
  assert.equal(csvCell("=HYPERLINK(1)"), "'=HYPERLINK(1)");
  assert.equal(csvCell("@SUM(A1)"), "'@SUM(A1)");
  assert.equal(csvCell(-5), "-5");
  assert.equal(csvCell(null), "");
});

await test("15. Reset helper returns an independent copy of the starting state", () => {
  const s1 = createDemoState(samplePets);
  s1.pets[0].fundedRM = 9999; s1.pets[0].photoFlags.Blur = 0; s1.pledgeHistory.push({}); s1.defaults.optBudget = 1;
  const s2 = createDemoState(samplePets);
  assert.deepEqual(s2.pets, samplePets);
  assert.equal(s2.pledgeHistory.length, 0);
  assert.equal(s2.lastPledge, null);
  assert.deepEqual(s2.defaults, DEFAULTS);
  assert.deepEqual(createDemoState(null).pets, []);
});

await test("16. Input validation rejects empty, negative, fractional and out-of-range values", () => {
  const r = FIELD_RULES.inAge;
  assert.equal(validateNumber("", r).errorKey, "errRequired");
  assert.equal(validateNumber("abc", r).errorKey, "errNumber");
  assert.equal(validateNumber("Infinity", r).errorKey, "errNumber");
  assert.equal(validateNumber("-1", r).errorKey, "errRange");
  assert.equal(validateNumber("241", r).errorKey, "errRange");
  assert.equal(validateNumber("2.5", r).errorKey, "errInteger");
  assert.deepEqual(validateNumber("0", r), { ok: true, value: 0 });
  assert.equal(validateFields(DEFAULTS).ok, true);
  const bad = validateFields({ inAge: -3, inQty: 0, inFee: 10 });
  assert.deepEqual(Object.keys(bad.errors).sort(), ["inAge", "inQty"]);
});

await test("17. Adversarial pet inputs never produce NaN or throw", () => {
  const inputs = [null, undefined, 42, "dog", [], { Age: -100 }, { Age: "1e309" }, { Age: null, Type: {} }, { Description: { length: 5 } },
    { Quantity: 1e9, Fee: -50, Health: 99, fundedRM: -10 }, { Quantity: 2.7, PhotoAmt: -4 }, JSON.parse('{"__proto__": {"Age": 5}}')];
  for (const p of inputs) {
    const res = predictPetProfile(weights, p);
    assert.ok(res.prob > 0 && res.prob < 1, JSON.stringify(p));
    assert.ok(res.vector.every(Number.isFinite));
    for (const m of res.care.milestones) assert.ok(Number.isInteger(m.amountRM) && m.amountRM > 0 && m.amountRM <= 5000);
    assert.ok(res.care.fundedRM >= 0);
  }
  assert.equal(predictPetProfile(weights, { Age: -100 }).prob, predictPetProfile(weights, { Age: 0 }).prob);
});

await test("18. Optimizer handles zero, negative, huge and malformed budgets", () => {
  for (const b of [0, -500, NaN, null, "abc", undefined]) {
    const o = optimizeSponsorAllocation(weights, samplePets, b, 0.4);
    assert.equal(o.totalAllocatedRM, 0); assert.equal(o.budgetRM, 0);
  }
  const huge = optimizeSponsorAllocation(weights, samplePets, 1e15, 1);
  assert.equal(huge.budgetRM, MAX_BUDGET_RM);
  assert.ok(huge.allocations.every((a) => a.allocatedRM === a.remainingGapRM));
  assert.equal(huge.totalAllocatedRM + huge.unallocatedRM, MAX_BUDGET_RM);
  const odd = optimizeSponsorAllocation(weights, samplePets, 333.7, "nope");
  assert.equal(odd.totalAllocatedRM + odd.unallocatedRM, 333);
  assert.equal(optimizeSponsorAllocation(weights, null, 100).allocations.length, 0);
  assert.equal(optimizeSponsorAllocation(weights, [null, {}], 100).allocations.length, 1);
  assert.equal(buildActionPlan(weights, null, 0).pets.length, 0);
});

await test("19. Photo and integrity helpers tolerate malformed input", () => {
  assert.ok(Number.isFinite(analyzePhotoCounterfactuals(weights, null).score));
  assert.ok(Number.isFinite(analyzePhotoCounterfactuals(weights, { Blur: "x", Eyes: 99 }).score));
  assert.throws(() => analyzeImageDataToFlags(null), RangeError);
  assert.throws(() => analyzeImageDataToFlags({ width: 10, height: 10, data: new Uint8ClampedArray(4) }), RangeError);
  assert.equal(evaluatePledgeIntegrity(null, null).allowed, false);
  assert.equal(evaluatePledgeIntegrity({ amountRM: 20, shelterVerified: "yes" }, [null]).allowed, false);
});

await test("20. Unit economics match the write-up figures", () => {
  const e = computeEconomics({ mau: 1000, convPct: 3.5, avgRM: 38, serverUsdPer1k: 0.5 });
  assert.equal(e.donors, 35); assert.equal(e.grossRM, 1330);
  assert.equal(e.netMarginPct.toFixed(1), "95.2");
  assert.equal(Math.round(e.netRM), 1266);
});

await test("21. App uses only relative asset paths and makes no external requests", () => {
  assert.ok(!/(src|href)="(\/|https?:)/.test(html));
  for (const f of fs.readdirSync(path.join(ROOT, "app")).filter((f) => f.endsWith(".js"))) {
    const src = fs.readFileSync(path.join(ROOT, "app", f), "utf8");
    assert.ok(!/fetch\(\s*["'\x60](https?:|\/)/.test(src), f + " has an absolute fetch");
    assert.ok(!/XMLHttpRequest|WebSocket|sendBeacon/.test(src), f);
  }
});

await test("22. .gitignore excludes CSVs, Kaggle data and secrets", () => {
  const gi = fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8").split("\n");
  for (const p of ["*.csv", ".env", "kaggle.json", "*.pem", "*.key", "petfinder-adoption-prediction/", "petfinder-pawpularity-score/", "__pycache__/"]) assert.ok(gi.includes(p), p);
});

if (findChrome()) {
  const srv = createServer();
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  // APP_URL lets the same browser checks run against the deployed site, e.g.
  // APP_URL=https://sushant7631.github.io/pawyield-ai/ node tests/run_tests.mjs
  const url = process.env.APP_URL || "http://127.0.0.1:" + srv.address().port + "/";
  console.log("  Browser checks against " + url);
  const b = await launchChrome();
  const q = (id) => "document.getElementById(" + JSON.stringify(id) + ")";
  const text = (id) => b.evaluate(q(id) + ".textContent");
  const click = (id) => b.evaluate(q(id) + ".click()");
  const setVal = (id, v, ev = "input") => b.evaluate("(() => { const e = " + q(id) + "; e.value = " + JSON.stringify(v) + "; e.dispatchEvent(new Event(" + JSON.stringify(ev) + ", { bubbles: true })); })()");
  const tabs = ["tabBtnPlanner", "tabBtnPhoto", "tabBtnPortfolio", "tabBtnValidation"];
  try {
    await b.viewport(1280, 900);
    await b.goto(url, 30000);

    await test("23. Browser: desktop layout renders all four tabs side by side", async () => {
      assert.match(await text("outRiskPct"), /^\d+\.\d%$/);
      const cols = await b.evaluate("getComputedStyle(document.querySelector('#tab-planner .grid-2')).gridTemplateColumns.split(' ').length");
      assert.equal(cols, 2);
      for (const id of tabs) {
        await click(id);
        assert.equal(await b.evaluate("document.querySelectorAll('[role=tabpanel]:not([hidden])').length"), 1);
        assert.ok(await b.evaluate("document.documentElement.scrollWidth <= window.innerWidth"));
      }
    });

    await test("24. Browser: tabs support arrow, Home and End keys with ARIA state", async () => {
      await click("tabBtnPlanner");
      await b.evaluate(q("tabBtnPlanner") + ".focus()");
      const active = () => b.evaluate("document.activeElement.id");
      await b.key("ArrowRight"); assert.equal(await active(), "tabBtnPhoto");
      assert.equal(await b.evaluate(q("tabBtnPhoto") + ".getAttribute('aria-selected')"), "true");
      assert.equal(await b.evaluate(q("tabBtnPlanner") + ".tabIndex"), -1);
      await b.key("End"); assert.equal(await active(), "tabBtnValidation");
      await b.key("ArrowRight"); assert.equal(await active(), "tabBtnPlanner");
      await b.key("ArrowLeft"); assert.equal(await active(), "tabBtnValidation");
      await b.key("Home"); assert.equal(await active(), "tabBtnPlanner");
      assert.equal(await b.evaluate("getComputedStyle(document.activeElement).outlineStyle"), "solid");
      const unlabeled = await b.evaluate("[...document.querySelectorAll('input,select,textarea')].filter(e => e.getAttribute('aria-hidden') !== 'true' && !e.labels.length).map(e => e.id)");
      assert.deepEqual(unlabeled, []);
    });

    await test("25. Browser: invalid input shows an error and blocks pledging", async () => {
      await setVal("inAge", "-5");
      assert.equal(await b.evaluate(q("inAge") + ".getAttribute('aria-invalid')"), "true");
      assert.match(await text("inAge-err"), /0 to 240/);
      assert.equal(await b.evaluate(q("plannerError") + ".hidden"), false);
      assert.equal(await b.evaluate("document.querySelector('button[data-ms]').disabled"), true);
      await setVal("inAge", "66");
      assert.equal(await b.evaluate(q("plannerError") + ".hidden"), true);
      await setVal("optBudget", "");
      assert.equal(await b.evaluate(q("btnExportCsv") + ".disabled"), true);
      await setVal("optBudget", "600");
      await setVal("econConv", "50");
      assert.equal(await b.evaluate(q("econError") + ".hidden"), false);
      await setVal("econConv", "3.5");
    });

    await test("26. Browser: pledge, CSV/JSON export and Reset Demo work end to end", async () => {
      await b.sleep(900);
      const before = await text("outGapRM");
      await b.evaluate("document.querySelector('button[data-ms]').click()");
      assert.match(await text("integrityStatus"), /accepted/);
      assert.notEqual(await text("outGapRM"), before);
      await click("tabBtnPortfolio");
      await click("btnExportCsv"); await click("btnExportJson");
      const csvP = path.join(b.downloads, "pawyield-shelter-action-plan.csv");
      const jsonP = path.join(b.downloads, "pawyield-shelter-action-plan.json");
      for (let i = 0; i < 100 && !(fs.existsSync(csvP) && fs.existsSync(jsonP)); i++) await b.sleep(50);
      assert.ok(fs.readFileSync(csvP, "utf8").includes("pet_id,pet_name"));
      assert.equal(JSON.parse(fs.readFileSync(jsonP, "utf8")).pets.length, samplePets.length);
      await click("btnReset");
      assert.equal(await text("outGapRM"), before);
      assert.equal(await b.evaluate(q("btnDownloadCert") + ".disabled"), true);
      assert.equal(await b.evaluate(q("tabBtnPlanner") + ".getAttribute('aria-selected')"), "true");
    });

    await test("27. Browser: BM and ZH leave no untranslated UI labels or raw keys", async () => {
      for (const l of ["bm", "zh"]) {
        await setVal("langSelect", l, "change");
        assert.equal(await b.evaluate("document.documentElement.lang"), LANGS[l]);
        await click("btnSampleBlurry"); await click("btnSimulateBot");
        const body = await b.evaluate("document.body.textContent");
        assert.ok(!/\{\w+\}/.test(body), "unfilled placeholder in " + l);
        assert.ok(!/\b(d_|f_|m_|g_)[a-z]/i.test(body), "raw key in " + l);
        const leftovers = Object.entries(I18N.en).filter(([k, v]) => v.length > 12 && !v.includes("{") && v !== I18N[l][k] && body.includes(v)).map(([k]) => k);
        assert.deepEqual(leftovers, [], "English left in " + l);
      }
      await setVal("langSelect", "en", "change");
      await click("btnReset");
    });

    await test("28. Browser: mobile layout stacks to one column without horizontal overflow", async () => {
      await b.viewport(375, 800, 2, true);
      await b.sleep(100);
      assert.equal(await b.evaluate("getComputedStyle(document.querySelector('#tab-planner .grid-2')).gridTemplateColumns.split(' ').length"), 1);
      for (const l of ["en", "bm", "zh"]) {
        await setVal("langSelect", l, "change");
        for (const id of tabs) {
          await click(id);
          const w = await b.evaluate("document.documentElement.scrollWidth");
          assert.ok(w <= 375, l + " " + id + " overflows to " + w);
        }
      }
    });

    await test("30. Browser: official Kaggle weights & baseline-level Model 2 disclosure shown", async () => {
      await setVal("langSelect", "en", "change");
      const banner = await text("modelSourceBanner");
      assert.match(banner, /official Kaggle/i);
      assert.match(banner, /0\.6627/);
      assert.match(banner, /baseline-level/i);
      assert.doesNotMatch(banner, /synthetic test data/i);
      await click("tabBtnPhoto");
      const paw = await text("pawNote");
      assert.match(paw, /does not beat the mean baseline/i);
      assert.match(paw, /never used to rank/i);
    });

    await test("29. Browser: zero console errors across the whole session", () => {
      assert.deepEqual(b.errors, []);
    });
  } finally {
    await b.close();
    srv.close();
  }
} else {
  console.log("  SKIP  browser tests (Chrome not found; set CHROME_PATH)");
}

await test("31. Weights: app/model-weights.json uses official Kaggle sources", () => {
  assert.ok(String(weights.data_sources.adoption_model).startsWith("official_kaggle"), "adoption_model should be official_kaggle");
  assert.ok(String(weights.data_sources.pawpularity_model).startsWith("official_kaggle"), "pawpularity_model should be official_kaggle");
});

await test("32. Disclosures: docs/disclosures.md exists and is linked from README and writeup", () => {
  const disc = fs.readFileSync(path.join(ROOT, "docs", "disclosures.md"), "utf8");
  assert.match(disc, /AI Use/i);
  assert.match(disc, /Data Disclosure/i);
  assert.match(disc, /does not beat the mean baseline/i);
  assert.match(disc, /What Remains Unverified/i);
  const rd = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  const wu = fs.readFileSync(path.join(ROOT, "docs", "kaggle-writeup.md"), "utf8");
  assert.ok(rd.includes("docs/disclosures.md"), "README.md must link docs/disclosures.md");
  assert.ok(wu.includes("docs/disclosures.md"), "docs/kaggle-writeup.md must link docs/disclosures.md");
});

await test("33. v2 official results are documented and browser demo keeps v1 weights", () => {
  const load = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
  const report = JSON.parse(load("ml/validation-report-v2.json"));
  assert.equal(report.data_sources.adoption_rows, 14993);
  assert.equal(report.data_sources.pawpularity_rows, 9912);
  assert.equal(report.data_sources.pawpularity_images_used, 9912);
  assert.equal(report.model_2_beats_baseline, false);
  assert.equal(report.model_2_status, "baseline_level_not_used_for_ranking");

  // The demo must continue to use the v1 official long-stay blend.
  assert.equal(weights.model_1_long_stay.cv_metrics_5fold.blend_55lr_45gbdt.roc_auc, 0.6627);

  const m1 = report.model_1_cv, m2 = report.model_2_cv;
  const expected = [
    m1.dummy_majority.roc_auc, m1.logistic_l2.roc_auc, m1.blend_55lr_45gbdt.roc_auc,
    m1.tuned_compact_blend_60t.roc_auc, m1.sklearn_hist_gbdt.roc_auc,
    m1.sklearn_hist_gbdt.brier_score, m1.sklearn_hist_gbdt.calibration_ece,
    m2.dummy_mean.rmse, m2.blend_60ridge_40gbdt.rmse, m2.cpu_image_plus_flags_ridge.rmse,
    m2.cpu_image_plus_flags_ridge.r2, m2.cpu_image_plus_flags_histgbdt.rmse,
    0.6627,
  ].map(String);
  for (const f of ["README.md", "docs/disclosures.md", "docs/kaggle-writeup.md"]) {
    const doc = load(f);
    for (const value of expected) assert.ok(doc.includes(value), f + " must include " + value);
    assert.match(doc, /31 December 2026/, f + " must record the v2 run date");
    assert.match(doc, /baseline_level_not_used_for_ranking/, f + " must disclose the photo model status");
    assert.match(doc, /pretrained image model on a GPU/i);
    assert.match(doc, /not (?:been )?exported to the browser/i);
    assert.doesNotMatch(doc, /local synthetic smoke test only|unrun on official data|official Kaggle CPU results are pending|has\s+\**not\**\s+yet been run|v2 has not been run/i);
    assert.ok(doc.includes("ml/validation-report-v2.json"), f + " must link the v2 report");
  }
  const png = fs.readFileSync(path.join(ROOT, "docs/evidence/kaggle-v2-output.png"));
  assert.equal(png.subarray(1, 4).toString("ascii"), "PNG");
  const words = load("docs/kaggle-writeup.md").split(/\s+/).filter((t) => /[A-Za-z0-9]/.test(t)).length;
  assert.ok(words < 1500, "Kaggle write-up must be under 1,500 words, got " + words);
});

console.log(`\nALL ${passed} AUTOMATED TESTS PASSED.`);
