#!/usr/bin/env node
/**
 * PawYield AI — drop a Kaggle-trained model-weights.json into the web app and refresh everything.
 *
 * Usage:
 *   node scripts/apply_kaggle_weights.mjs <path-to-model-weights.json> [--dry-run] [--allow-synthetic] [--skip-screenshots]
 *
 * Checks (always):
 *   1. File exists and is valid JSON.
 *   2. Required keys and schema_version 1.x.
 *   3. Feature lists match app/inference.js exactly (names and order).
 *   4. Every weight / mean / std / intercept / tree value is a finite number; std > 0; blend weights sum to 1.
 *   5. Tree structure is well-formed and feature indexes are in range.
 *   6. Python reference cases reproduce in app/inference.js (parity).
 *   7. Non-synthetic check: data_sources must come from the official Kaggle data
 *      (a "synthetic" source is refused unless --allow-synthetic is given).
 *
 * --dry-run stops after the checks and changes nothing.
 * Otherwise: back up app/model-weights.json, copy the new file in, run the test suite,
 * refresh screenshots (starts the local server itself), rebuild local gh-pages, and print
 * the CV metrics to paste into submission-pack.md. If the tests fail, the backup is restored.
 *
 * Never pushes, publishes or submits anything.
 * License: MIT
 */
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP_WEIGHTS = path.join(ROOT, "app", "model-weights.json");

const ADOPT_FEATURES = [
  "is_dog", "log_age_months", "is_senior_24m", "is_mixed_breed", "maturity_size", "fur_length",
  "unvaccinated", "undewormed", "unsterilized", "health_minor_or_worse", "health_serious",
  "is_group_listing", "has_fee", "log_fee", "photo_count_capped", "no_photo", "has_video",
  "log_desc_len", "short_desc", "dog_x_senior",
];
const PAW_FLAGS = ["Subject Focus", "Eyes", "Face", "Near", "Action", "Accessory", "Group", "Collage", "Human", "Occlusion", "Info", "Blur"];
const PAW_FEATURES = [...PAW_FLAGS, "eyes_near_sharp", "clutter_count"];

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const positional = args.filter((a) => !a.startsWith("--"));
const DRY = flags.has("--dry-run");
const ALLOW_SYNTHETIC = flags.has("--allow-synthetic");
const SKIP_SHOTS = flags.has("--skip-screenshots");
const known = new Set(["--dry-run", "--allow-synthetic", "--skip-screenshots", "--help"]);

function usage(code = 1) {
  console.log("Usage: node scripts/apply_kaggle_weights.mjs <path-to-model-weights.json> [--dry-run] [--allow-synthetic] [--skip-screenshots]");
  process.exit(code);
}
if (flags.has("--help")) usage(0);
for (const f of flags) if (!known.has(f)) { console.error("Unknown option: " + f); usage(1); }
if (positional.length !== 1) usage(1);

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const sameList = (a, b) => Array.isArray(a) && a.length === b.length && a.every((v, i) => v === b[i]);

function checkLinear(obj, name, n, { positiveStd = true } = {}) {
  if (!obj || typeof obj !== "object") return err(name + " is missing");
  if (!isNum(obj.intercept)) err(name + ".intercept is not a finite number");
  for (const k of ["coef", "mean", "std"]) {
    if (!Array.isArray(obj[k])) { err(name + "." + k + " is not an array"); continue; }
    if (obj[k].length !== n) err(name + "." + k + " has length " + obj[k].length + ", expected " + n);
    obj[k].forEach((v, i) => { if (!isNum(v)) err(name + "." + k + "[" + i + "] is not a finite number"); });
  }
  if (positiveStd && Array.isArray(obj.std)) {
    obj.std.forEach((v, i) => { if (isNum(v) && v <= 0) err(name + ".std[" + i + "] must be > 0"); });
  }
}

function checkTree(node, name, nFeat, depth = 0) {
  if (!node || typeof node !== "object") return err(name + ": tree node is not an object");
  if (depth > 8) return err(name + ": tree deeper than expected");
  if (node.leaf !== undefined) {
    if (!isNum(node.leaf)) err(name + ": leaf value is not a finite number");
    return;
  }
  if (!Number.isInteger(node.f) || node.f < 0 || node.f >= nFeat) err(name + ": split feature index out of range");
  if (!isNum(node.t)) err(name + ": split threshold is not a finite number");
  checkTree(node.l, name, nFeat, depth + 1);
  checkTree(node.r, name, nFeat, depth + 1);
}

function checkGbdt(g, name, nFeat, task, expectedTrees) {
  if (!g || typeof g !== "object") return err(name + " is missing");
  if (g.task !== task) err(name + ".task is " + JSON.stringify(g.task) + ", expected " + JSON.stringify(task));
  if (!isNum(g.lr) || g.lr <= 0) err(name + ".lr must be a positive number");
  if (!isNum(g.init_score)) err(name + ".init_score is not a finite number");
  if (!Array.isArray(g.trees) || g.trees.length === 0) return err(name + ".trees is missing or empty");
  if (g.trees.length !== expectedTrees) warnings.push(name + " has " + g.trees.length + " trees (training default is " + expectedTrees + ")");
  g.trees.forEach((t, i) => checkTree(t, name + ".trees[" + i + "]", nFeat));
}

function checkBlend(b, keys, name) {
  if (!b || typeof b !== "object") return err(name + " is missing");
  let sum = 0;
  for (const k of keys) {
    if (!isNum(b[k]) || b[k] < 0 || b[k] > 1) err(name + "." + k + " must be a number between 0 and 1");
    else sum += b[k];
  }
  if (Math.abs(sum - 1) > 1e-6) err(name + " weights sum to " + sum + ", expected 1");
}

function checkMetrics(m, name, keys) {
  if (!m || typeof m !== "object") return err(name + " is missing");
  for (const k of keys) if (!isNum(m[k])) err(name + "." + k + " is not a finite number");
}

// ---------- 1. read ----------
const inputPath = path.resolve(process.cwd(), positional[0]);
console.log("PawYield AI weights check" + (DRY ? " (dry run: nothing will be changed)" : ""));
console.log("Input: " + inputPath);
if (!fs.existsSync(inputPath) || !fs.statSync(inputPath).isFile()) {
  console.error("ERROR: file not found: " + inputPath);
  process.exit(1);
}
const raw = fs.readFileSync(inputPath, "utf8");
let w;
try {
  w = JSON.parse(raw);
} catch (e) {
  console.error("ERROR: not valid JSON: " + e.message);
  process.exit(1);
}
if (!w || typeof w !== "object" || Array.isArray(w)) {
  console.error("ERROR: top level of the JSON must be an object");
  process.exit(1);
}

// ---------- 2. structure ----------
for (const k of ["schema_version", "generated_at_utc", "data_sources", "model_1_long_stay", "model_2_pawpularity"]) {
  if (!(k in w)) err("missing top-level key: " + k);
}
if (typeof w.schema_version !== "string" || !/^1\./.test(w.schema_version)) {
  err("schema_version must be 1.x, got " + JSON.stringify(w.schema_version));
}
const ds = w.data_sources || {};
for (const k of ["adoption_model", "pawpularity_model", "adoption_rows", "pawpularity_rows"]) {
  if (!(k in ds)) err("missing data_sources." + k);
}
for (const k of ["adoption_rows", "pawpularity_rows"]) {
  if (k in ds && (!Number.isInteger(ds[k]) || ds[k] <= 0)) err("data_sources." + k + " must be a positive integer");
}

const m1 = w.model_1_long_stay || {};
const m2 = w.model_2_pawpularity || {};
for (const k of ["blend_weights", "features", "logistic", "gbdt", "cv_metrics_5fold", "subgroup_analysis", "reference_cases"]) {
  if (!(k in m1)) err("missing model_1_long_stay." + k);
}
for (const k of ["blend_weights", "features", "flag_columns", "ridge", "gbdt", "cv_metrics_5fold", "reference_cases"]) {
  if (!(k in m2)) err("missing model_2_pawpularity." + k);
}

if (!sameList(m1.features, ADOPT_FEATURES)) err("model_1_long_stay.features does not match the 20 features app/inference.js builds (names/order)");
if (!sameList(m2.features, PAW_FEATURES)) err("model_2_pawpularity.features does not match the 14 features app/inference.js builds (names/order)");
if (!sameList(m2.flag_columns, PAW_FLAGS)) err("model_2_pawpularity.flag_columns does not match the 12 Pawpularity flags used by the app");

checkBlend(m1.blend_weights, ["logistic", "gbdt"], "model_1_long_stay.blend_weights");
checkBlend(m2.blend_weights, ["ridge", "gbdt"], "model_2_pawpularity.blend_weights");
checkLinear(m1.logistic, "model_1_long_stay.logistic", ADOPT_FEATURES.length);
checkLinear(m2.ridge, "model_2_pawpularity.ridge", PAW_FEATURES.length);
checkGbdt(m1.gbdt, "model_1_long_stay.gbdt", ADOPT_FEATURES.length, "binary", 40);
checkGbdt(m2.gbdt, "model_2_pawpularity.gbdt", PAW_FEATURES.length, "regression", 30);

const cv1 = m1.cv_metrics_5fold || {};
const cv2 = m2.cv_metrics_5fold || {};
for (const k of ["dummy_majority", "heuristic_age_photo_health", "logistic_l2", "compact_gbdt", "blend_55lr_45gbdt"]) {
  checkMetrics(cv1[k], "model_1_long_stay.cv_metrics_5fold." + k, ["roc_auc", "log_loss", "brier_score", "calibration_ece", "top_decile_lift"]);
}
for (const k of ["dummy_mean", "ridge_l2", "compact_gbdt", "blend_60ridge_40gbdt"]) {
  checkMetrics(cv2[k], "model_2_pawpularity.cv_metrics_5fold." + k, ["rmse", "mae", "r2"]);
}

for (const [rc, n, key, label] of [
  [m1.reference_cases, ADOPT_FEATURES.length, "expected_prob", "model_1_long_stay.reference_cases"],
  [m2.reference_cases, PAW_FEATURES.length, "expected_score", "model_2_pawpularity.reference_cases"],
]) {
  if (!Array.isArray(rc) || rc.length === 0) { err(label + " is missing or empty"); continue; }
  rc.forEach((c, i) => {
    if (!c || !Array.isArray(c.vec) || c.vec.length !== n || !c.vec.every(isNum)) err(label + "[" + i + "].vec must be " + n + " finite numbers");
    if (!c || !isNum(c[key])) err(label + "[" + i + "]." + key + " is not a finite number");
  });
}

// ---------- 3. non-synthetic ----------
const srcA = String(ds.adoption_model ?? "");
const srcP = String(ds.pawpularity_model ?? "");
const synthetic = [srcA, srcP].some((s) => !s || s.startsWith("synthetic") || !s.startsWith("official_kaggle"));
console.log("Data sources: adoption=" + srcA + " | pawpularity=" + srcP);
if (synthetic) {
  const msg = "these weights were NOT trained on the official Kaggle competition data (synthetic or unknown source)";
  if (ALLOW_SYNTHETIC) warnings.push(msg + " — allowed by --allow-synthetic");
  else if (DRY) warnings.push(msg + " — a real (non-dry-run) apply would refuse this file");
  else err(msg + ". Run the Kaggle notebook with the competition data attached, or pass --allow-synthetic for local testing only");
} else {
  console.log("Non-synthetic check: OK (trained on official Kaggle competition data)");
}

// ---------- 4. inference.js compatibility ----------
if (errors.length === 0) {
  try {
    const inf = await import(pathToFileURL(path.join(ROOT, "app", "inference.js")).href);
    for (const c of m1.reference_cases) {
      const out = inf.predictLongStayFromVector(w, c.vec);
      const d = Math.abs(out.prob - c.expected_prob);
      if (!(d < 1e-5)) err("Model 1 parity mismatch on " + c.name + ": js=" + out.prob + " python=" + c.expected_prob);
    }
    for (const c of m2.reference_cases) {
      const out = inf.predictPawpularityFromVector(w, c.vec);
      const d = Math.abs(out.score - c.expected_score);
      if (!(d < 1e-4)) err("Model 2 parity mismatch on " + c.name + ": js=" + out.score + " python=" + c.expected_score);
    }
    const pets = JSON.parse(fs.readFileSync(path.join(ROOT, "app", "sample-pets.json"), "utf8"));
    const list = Array.isArray(pets) ? pets : pets.pets || [];
    for (const p of list) {
      const r = inf.predictPetProfile(w, p);
      if (!Number.isFinite(r.prob) || r.prob < 0 || r.prob > 1) err("sample pet " + (p.id || p.PetID || "?") + " scored a non-probability");
    }
    const edge = inf.predictPetProfile(w, {});
    if (!Number.isFinite(edge.prob)) err("empty pet profile did not score");
    if (errors.length === 0) console.log("inference.js compatibility: OK (reference-case parity, " + list.length + " sample pets, empty profile)");
  } catch (e) {
    err("app/inference.js could not score these weights: " + (e && e.message ? e.message : e));
  }
}

for (const m of warnings) console.log("WARNING: " + m);
if (errors.length) {
  console.error("\nVALIDATION FAILED (" + errors.length + " problem" + (errors.length === 1 ? "" : "s") + "):");
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}
console.log("Structure, numeric weights and schema checks: OK");

function printMetrics() {
  const b1 = cv1.blend_55lr_45gbdt;
  const b2 = cv2.blend_60ridge_40gbdt;
  const f = (v, d = 4) => (isNum(v) ? v.toFixed(d) : "n/a");
  console.log("\n=== CV metrics to paste into submission-pack.md (Section 1, part 5) ===");
  if (synthetic) console.log("NOTE: synthetic/unknown data source — do NOT present these as Kaggle results.");
  console.log("Rows: adoption " + ds.adoption_rows + ", pawpularity " + ds.pawpularity_rows);
  if (w.cv_scheme) {
    console.log("CV scheme, Model 1: " + w.cv_scheme.model_1_long_stay);
    console.log("CV scheme, Model 2: " + w.cv_scheme.model_2_pawpularity);
  }
  console.log("- Model 1 blend (55% LR + 45% GBDT): ROC-AUC " + f(b1.roc_auc) + ", log-loss " + f(b1.log_loss) +
    ", Brier " + f(b1.brier_score) + ", calibration ECE " + f(b1.calibration_ece) + ", top-10% lift " + f(b1.top_decile_lift, 2) + "x" +
    (isNum(b1.qwk_binary_at_0_5) ? ", binary QWK " + f(b1.qwk_binary_at_0_5) : ""));
  if (isNum(w.ordinal_adoption_speed_qwk_5fold)) console.log("- Model 1 ordinal QWK (AdoptionSpeed 0-4): " + f(w.ordinal_adoption_speed_qwk_5fold));
  console.log("- Model 1 dummy majority: ROC-AUC " + f(cv1.dummy_majority.roc_auc) + ", Brier " + f(cv1.dummy_majority.brier_score));
  console.log("- Model 1 heuristic baseline: ROC-AUC " + f(cv1.heuristic_age_photo_health.roc_auc) + ", ECE " + f(cv1.heuristic_age_photo_health.calibration_ece));
  console.log("- Model 2 blend (60% ridge + 40% GBDT): RMSE " + f(b2.rmse) + ", MAE " + f(b2.mae) + ", R2 " + f(b2.r2) +
    " (dummy mean RMSE " + f(cv2.dummy_mean.rmse) + ")");
  const sg = m1.subgroup_analysis;
  if (sg && typeof sg === "object") {
    for (const [k, v] of Object.entries(sg)) {
      console.log("- Subgroup " + k + ": n=" + v.count + ", actual " + f(v.actual_long_stay_rate) + ", predicted " + f(v.pred_mean_risk) + ", ROC-AUC " + f(v.roc_auc));
    }
  }
  console.log("=== end of metrics ===");
}

if (DRY) {
  printMetrics();
  console.log("\nDry run complete: the file is valid. Nothing was changed.");
  process.exit(0);
}

// ---------- 5. apply ----------
function run(cmd, cmdArgs, opts = {}) {
  console.log("\n$ " + cmd + " " + cmdArgs.join(" "));
  const r = spawnSync(cmd, cmdArgs, { cwd: ROOT, stdio: "inherit", ...opts });
  return r.status === 0;
}

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const backupDir = path.join(ROOT, "backups");
fs.mkdirSync(backupDir, { recursive: true });
const backup = path.join(backupDir, "model-weights." + stamp + ".json");
if (fs.existsSync(APP_WEIGHTS)) fs.copyFileSync(APP_WEIGHTS, backup);
console.log("Backed up current app/model-weights.json to " + path.relative(ROOT, backup));
fs.copyFileSync(inputPath, APP_WEIGHTS);
console.log("Copied " + inputPath + " -> app/model-weights.json");

function restore(reason) {
  if (fs.existsSync(backup)) fs.copyFileSync(backup, APP_WEIGHTS);
  console.error("\n" + reason + " Restored the previous app/model-weights.json from " + path.relative(ROOT, backup) + ".");
  process.exit(1);
}

if (!run("node", ["tests/run_tests.mjs"])) restore("Tests failed with the new weights.");

if (!SKIP_SHOTS) {
  const port = 4173 + Math.floor(Math.random() * 1000);
  const srv = spawn(process.execPath, ["server.mjs"], { cwd: ROOT, env: { ...process.env, PORT: String(port) }, stdio: "ignore" });
  const url = "http://127.0.0.1:" + port + "/";
  let up = false;
  for (let i = 0; i < 50 && !up; i++) {
    try { up = (await fetch(url)).ok; } catch { await new Promise((r) => setTimeout(r, 200)); }
  }
  let shotOk = false;
  try {
    if (!up) console.error("Local server did not start on port " + port);
    else shotOk = run("node", ["tests/capture_screenshots.mjs"], { env: { ...process.env, APP_URL: url } });
  } finally {
    srv.kill();
  }
  if (!shotOk) restore("Screenshot capture failed.");
  // Refresh the Kaggle cover and YouTube thumbnail so they match the new weights.
  if (fs.existsSync(path.join(ROOT, "scripts", "make_media_gallery.py")) && !run("python3", ["scripts/make_media_gallery.py"])) {
    console.log("WARNING: could not refresh the cover and thumbnail (needs Python 3 with Pillow).");
  }
}

if (!run("bash", ["tests/build_gh_pages.sh"])) restore("Rebuilding local gh-pages failed.");
{
  const committed = spawnSync("git", ["show", "gh-pages:model-weights.json"], { cwd: ROOT });
  if (committed.status === 0 && !committed.stdout.equals(fs.readFileSync(APP_WEIGHTS))) {
    console.log("\nNote: local gh-pages is built from the committed app/ folder, so it still has the previous weights.");
    console.log("After you commit the new app/model-weights.json on main, run: bash tests/build_gh_pages.sh");
  }
}

printMetrics();
console.log("\nDone. Next: update the synthetic-metric lines in submission-pack.md with the numbers above,");
console.log("review the refreshed docs/ screenshots, then commit locally. Nothing was pushed or submitted.");
