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

await test("1. model-weights.json exists, is compact (<100KB), and beats dummy baselines", () => {
  const bytes = Buffer.byteLength(weightsRaw, "utf8");
  assert.ok(bytes > 2000 && bytes < 100_000, `Unexpected weights size: ${bytes}`);
  const cv1 = weights.model_1_long_stay.cv_metrics_5fold;
  assert.ok(cv1.blend_55lr_45gbdt.roc_auc > cv1.dummy_majority.roc_auc + 0.1, "Model 1 must beat dummy AUC");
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
  assert.ok(highRisk.prob > lowRisk.prob + 0.25, `Expected Kopi (${highRisk.prob}) >> Lulu (${lowRisk.prob})`);
});

await test("5. Photo counterfactual coaching identifies positive uplift for blurry/occluded photo", () => {
  const badFlags = {
    "Subject Focus": 0, Eyes: 0, Face: 1, Near: 0, Action: 0, Accessory: 0,
    Group: 0, Collage: 1, Human: 0, Occlusion: 1, Info: 1, Blur: 1,
  };
  const out = analyzePhotoCounterfactuals(weights, badFlags);
  assert.ok(out.recommendations.length >= 3, "Expected >=3 actionable photo fixes");
  assert.ok(out.recommendations[0].upliftPoints > 2.0, "Expected meaningful top fix uplift");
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
    for (const p of ["/", "/styles.css", "/app.js", "/inference.js", "/photo-analyzer.js", "/model-weights.json", "/sample-pets.json"]) {
      const r = await fetch(`http://127.0.0.1:${port}${p}`);
      assert.equal(r.status, 200, `Expected 200 for ${p}, got ${r.status}`);
    }
    const r404 = await fetch(`http://127.0.0.1:${port}/does-not-exist.xyz`);
    assert.equal(r404.status, 404);
  } finally {
    srv.close();
  }
});

console.log(`\nALL ${passed} AUTOMATED TESTS PASSED.`);
