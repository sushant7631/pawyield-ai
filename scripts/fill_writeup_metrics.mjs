#!/usr/bin/env node
// Writes a copy of the Kaggle writeup with Section 5 filled from trained weights.
//
//   node scripts/fill_writeup_metrics.mjs <model-weights.json> [output.md]
//
// Refuses synthetic or unverified weights unless --allow-synthetic is given
// for local testing. The original docs/kaggle-writeup.md is never changed.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const allowSynthetic = process.argv.includes("--allow-synthetic");
if (!args[0]) { console.error("Usage: node scripts/fill_writeup_metrics.mjs <model-weights.json> [output.md]"); process.exit(2); }

const w = JSON.parse(fs.readFileSync(args[0], "utf8"));
const ds = w.data_sources || {};
const official = [ds.adoption_model, ds.pawpularity_model].every((s) => String(s || "").startsWith("official_kaggle"));
if (!official && !allowSynthetic) { console.error("These weights are not from the Kaggle competition data. Nothing written."); process.exit(1); }

const out = path.resolve(args[1] || path.join(ROOT, "docs", "kaggle-writeup-final.md"));
const source = path.join(ROOT, "docs", "kaggle-writeup.md");
if (out === source) { console.error("Choose a new output file."); process.exit(2); }

const m1 = w.model_1_long_stay, m2 = w.model_2_pawpularity;
const c1 = m1.cv_metrics_5fold, c2 = m2.cv_metrics_5fold;
const f = (v, d = 3) => { const s = Number(v).toFixed(d); return Number(s) === 0 ? (0).toFixed(d) : s; };
const pct = (v) => (v * 100).toFixed(1) + "%";
const n = (v) => Number(v).toLocaleString("en-US");
const b1 = c1.blend_55lr_45gbdt, b2 = c2.blend_60ridge_40gbdt;

const rows1 = [["Dummy majority", "dummy_majority"], ["Age/photo/health heuristic", "heuristic_age_photo_health"],
  ["Logistic regression", "logistic_l2"], ["Compact GBDT", "compact_gbdt"], ["**PawYield blend**", "blend_55lr_45gbdt"]]
  .map(([label, k]) => "| " + label + " | " + f(c1[k].roc_auc) + " | " + f(c1[k].brier_score) + " | " + f(c1[k].calibration_ece) + " | " + f(c1[k].top_decile_lift, 2) + "x |");
const rows2 = [["Mean baseline", "dummy_mean"], ["Ridge", "ridge_l2"], ["Compact GBDT", "compact_gbdt"], ["**PawYield blend**", "blend_60ridge_40gbdt"]]
  .map(([label, k]) => "| " + label + " | " + f(c2[k].rmse, 2) + " | " + f(c2[k].mae, 2) + " | " + f(c2[k].r2) + " |");

// Describe the blend honestly against its best single part.
function versus(blend, parts, better) {
  const [name, value] = parts.reduce((a, b) => (better(b[1], a[1]) ? b : a));
  if (Math.abs(value - blend) < 0.005) return "the blend and " + name + " alone scored about the same";
  return better(value, blend) ? name + " alone scored better than the blend on this measure" : "the blend matched or beat each of its parts";
}
const v1 = versus(b1.roc_auc, [["Logistic regression", c1.logistic_l2.roc_auc], ["Compact GBDT", c1.compact_gbdt.roc_auc]], (a, b) => a > b);
const v2 = versus(b2.rmse, [["Ridge", c2.ridge_l2.rmse], ["Compact GBDT", c2.compact_gbdt.rmse]], (a, b) => a < b);

const groups = Object.entries(m1.subgroup_analysis || {});
const worst = groups.slice().sort((a, b) => Math.abs(b[1].pred_mean_risk - b[1].actual_long_stay_rate) - Math.abs(a[1].pred_mean_risk - a[1].actual_long_stay_rate))[0];
const weakest = groups.slice().sort((a, b) => a[1].roc_auc - b[1].roc_auc)[0];
const NAMES = { dogs: "dogs", cats: "cats", young_under_12m: "pets under 12 months", adult_senior_24m_plus: "pets 24 months or older", medical_needs: "pets with medical needs", zero_photos: "listings with no photo" };
const label = (k) => NAMES[k] || k.replace(/_/g, " ");
const kb = Math.round(fs.statSync(args[0]).size / 1024);

const section = `### 5. Data Science, 5-Fold Validation & Honest Error Analysis
${official ? "The Kaggle Notebook trains and exports both models on the competition starter datasets" : "**LOCAL TEST ONLY, NOT KAGGLE RESULTS.** Trained on local data"} (Adoption Prediction, ${n(ds.adoption_rows)} rows; Pawpularity, ${n(ds.pawpularity_rows)} rows). Model 1 validation: ${w.cv_scheme?.model_1_long_stay || "5-fold CV"}. Model 2 validation: ${w.cv_scheme?.model_2_pawpularity || "5-fold CV"}. The notebook also shows 95% bootstrap intervals, calibration and lift charts, and a scikit-learn benchmark on the same folds.

**Model 1 — Long-Stay Risk (\`AdoptionSpeed ≥ 3\`)**, 55% logistic regression + 45% compact GBDT:

| Model | ROC-AUC | Brier | ECE | Top-10% lift |
| --- | --- | --- | --- | --- |
${rows1.join("\n")}

Against the heuristic, ROC-AUC moves from ${f(c1.heuristic_age_photo_health.roc_auc)} to ${f(b1.roc_auc)}; ${v1}.${w.ordinal_adoption_speed_qwk_5fold != null ? " Ordinal QWK on AdoptionSpeed 0–4 is " + f(w.ordinal_adoption_speed_qwk_5fold) + "." : ""}

**Model 2 — Photo Appeal (\`Pawpularity 1–100\`)**, 60% ridge + 40% compact GBDT:

| Model | RMSE | MAE | R² |
| --- | --- | --- | --- |
${rows2.join("\n")}

${v2[0].toUpperCase() + v2.slice(1)}.

- **Error and fairness audit:** ${groups.length} subgroups were checked. The largest calibration gap is ${label(worst[0])} (predicted ${pct(worst[1].pred_mean_risk)}, actual ${pct(worst[1].actual_long_stay_rate)}). The weakest ranking is ${label(weakest[0])} (ROC-AUC ${f(weakest[1].roc_auc)}).
- **Limitations:** Care costs and expected care days are planning assumptions, not model outputs. Model 2 explains a limited share of Pawpularity (R² ${f(b2.r2)}), so it is used only for photo coaching, never to hide or down-rank an animal.
- **Exact parity:** Both models export to one ${kb} KB \`model-weights.json\`, and automated tests confirm the browser matches Python.

---

`;
const text = fs.readFileSync(source, "utf8");
const start = text.indexOf("### 5."), end = text.indexOf("### 6.");
if (start < 0 || end < 0) { console.error("Could not find sections 5 and 6."); process.exit(1); }
if (!text.slice(start, end).startsWith("### 5. Data Science, 5-Fold Validation & Honest Error Analysis")) {
  console.error("The current write-up already contains the official metrics. Edit docs/kaggle-writeup.md directly; nothing was written.");
  process.exit(1);
}
const filled = text.slice(0, start) + section + text.slice(end);
fs.writeFileSync(out, filled);
const words = filled.split(/\s+/).filter((t) => /[A-Za-z0-9]/.test(t)).length;
console.log("Wrote " + out + " (" + words + " words)");
if (words > 1500) { console.error("Over the 1,500-word limit. Shorten before submitting."); process.exit(1); }
