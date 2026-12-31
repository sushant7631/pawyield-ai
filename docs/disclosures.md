# PawYield AI — Disclosures, Limitations & Verification Status

This document summarizes how AI tools, data, and models are used in **PawYield AI**, along with honest model limitations and what remains unverified.

---

## 1. AI Use & Media Disclosure

- **Code & Documentation:** Code, tests, and documentation were developed with assistance from AI coding tools, reviewed and tested by the author (Sushant, a retail planner in Sydney).
- **Demo Video Narration:** The narrated walkthrough uses **Sushant's own genuine recorded voice**. No voice cloning, synthetic text-to-speech replacement, pitch shifting, or altered wording was used.

---

## 2. Data Disclosure

- **Official Competition Data (Kaggle-Only):** `app/model-weights.json` was trained inside Kaggle's offline CPU environment (Internet off) on the official *PetFinder.my - AI Fur Good* competition datasets (`14,993` adoption listings and `9,912` Pawpularity rows).
- **No Competition CSV Redistribution:** Official Kaggle competition CSVs and images are **never** downloaded to, committed to, or redistributed from this repository.
- **Synthetic Demo Pets:** All shelter pet profiles shown in the web demo (`app/sample-pets.json`, such as Kopi, Mochi, and Milo) are fictional/synthetic sample profiles created for testing. No live data is scraped from PetFinder.my.
- **Simulated Payment & Sponsor Hooks:** All payment checkouts (FPX, DuitNow QR, Card), PawBoost RM10 pledges, and sponsor matching pools in the demo are **simulated sandbox hooks**. Zero real money is charged or transferred.

---

## 3. Model Metrics & Honest Limitations

The following Model 1 and Model 2 results are from the **v1 notebook**, whose weights the browser demo still uses.

### Model 1 — Long-Stay Risk (`AdoptionSpeed >= 3`)
Evaluated on **5-fold rescuer-disjoint cross-validation** grouped by `RescuerID` (seed 42, zero train/validation rescuer overlap):
- **Browser-exported blend (55% L2 Logistic + 45% Compact GBDT):** ROC-AUC **0.6627**, Log-loss **0.6524**, Brier **0.2302**, Calibration ECE **0.0180**, Top-10% lift **1.493×**, Ordinal QWK (0–4) **0.3101**.
- **Baselines & Benchmark (same 5 folds):** Dummy majority ROC-AUC **0.4822** (Brier 0.2501); Heuristic baseline ROC-AUC **0.6112** (ECE 0.0850); `scikit-learn` `HistGradientBoostingClassifier` ROC-AUC **0.6764**.
- **Honest limit:** A ROC-AUC of **~0.66** is **modest** discrimination. It is useful for prioritizing fundraising attention across a shelter's portfolio, not for predicting any individual animal's exact adoption day.

### Model 2 — Photo Appeal (`Pawpularity 1–100`)
Evaluated on **5-fold shuffled CV** (seed 43) using only the 12 binary metadata flags in `train.csv` (no image pixels):
- **Browser-exported blend (60% Ridge + 40% Compact GBDT):** RMSE **20.5932**, MAE **15.4217**, R² **−0.0002** vs dummy mean RMSE **20.5943** (R² −0.0003).
- **Honest limit:** **Model 2 does not beat the mean baseline** on official Kaggle data. The 12 binary composition flags alone carry negligible predictive signal for Pawpularity. Therefore, the Photo Appeal tab is explicitly disclosed as **baseline-level / composition checklist only** and is **never used to rank, hide, or down-rank any animal**.

### v2 Notebook Results on Official Kaggle Data
[ml/pawyield_kaggle_v2.ipynb](../ml/pawyield_kaggle_v2.ipynb) was run **privately** on official Kaggle competition data on **31 December 2026**, with the author's approval. It ran on CPU with Internet off, took about **11 minutes**, and cost **$0**. No Kaggle notebook version was saved. It used **14,993** adoption rows and **9,912** Pawpularity rows, and extracted simple image features (such as brightness, sharpness and colour) for **9,912/9,912** images.

**The browser demo still uses the v1 official weights** (Model 1 blend ROC-AUC **0.6627**). The v2 results are for comparison only.

The v2 experiments use a different set of Model 1 features, and their exported weights cannot be installed in the browser app. The final section of the v2 notebook therefore reruns the original v1 training code, so one Kaggle notebook reproduces both the v2 experiments and the exact live models.

**Model 1 — Long-Stay Risk**, v2 5-fold cross-validation, keeping each rescuer's listings in only one fold (higher ROC-AUC is better):

| Model | ROC-AUC |
| --- | --- |
| Dummy majority | 0.4946 |
| Logistic regression (logistic_l2) | 0.6576 |
| Blend, 55% logistic + 45% GBDT (blend_55lr_45gbdt) | 0.661 |
| Tuned compact blend (tuned_compact_blend_60t) | 0.6686 |
| scikit-learn HistGBDT (sklearn_hist_gbdt) | **0.677** |

HistGBDT was the best v2 long-stay model (ROC-AUC **0.677**, Brier **0.2265**, calibration error ECE **0.0123**). It is a **benchmark only and has not been exported to the browser**. This is still modest accuracy.

**Model 2 — Photo Appeal**, v2 5-fold cross-validation (lower RMSE, or prediction error, is better):

| Model | RMSE |
| --- | --- |
| Average baseline (dummy_mean) | 20.5943 |
| Blend, 60% ridge + 40% GBDT (blend_60ridge_40gbdt) | 20.592 |
| Simple image features + photo tags, ridge (cpu_image_plus_flags_ridge) | **20.5572** (R² **0.0033**) |
| Simple image features + photo tags, HistGBDT (cpu_image_plus_flags_histgbdt) | 20.6108 |

Even with lightweight CPU image features, the photo model did **not meaningfully beat** simply guessing the average. The automatic check did not pass (beats_baseline=False, status baseline_level_not_used_for_ranking), so the photo model remains **baseline-level and is not used for ranking**. A pretrained image model on a GPU is a possible future step that was **not taken, to stay zero-cost**.

Evidence (aggregate results only): [ml/validation-report-v2.json](../ml/validation-report-v2.json) and [Kaggle v2 output screenshot](evidence/kaggle-v2-output.png).

### Calibration, Bias & Human-in-the-Loop Safeguards
- **Subgroup audit (Model 1 out-of-fold):** Checked across 6 groups (dogs, cats, young <12m, adult/senior 24m+, medical needs, zero photos). The largest calibration gap is **zero-photo listings** (n=341, predicted 67.2% vs actual 72.4%), which also have the weakest ranking (ROC-AUC **0.5844**).
- **Bias risks:** Adoption outcomes reflect historical shelter, regional, breed, color, and age preferences in Malaysia; predictions may carry those historical biases.
- **Planning assumptions:** Care costs (RM15–RM220), expected care days, conversion rates, and hosting/ledger estimates are **planning assumptions**, not model predictions or measured field metrics.
- **Human-in-the-loop only:** PawYield AI is strictly a fundraising prioritization aid. It must **never** be used for automated welfare, intake, euthanasia, or listing-visibility decisions about animals; shelter staff and rescuers stay in control.

---

## 4. What Remains Unverified

- **No real shelter pilot or live users:** No real shelters, rescuers, or donors have been onboarded or tested with real funds.
- **No live payment or PetFinder.my integration:** FPX / DuitNow QR / Stripe MY payout routing and PetFinder.my listing sync are architectural designs, not live integrations.
- **Pretrained image model:** Not tested. It remains a possible future step and was not taken, to stay zero-cost. The private v2 run is recorded through the saved aggregate report and screenshot; no Kaggle notebook version was saved.
- **Demo video & live GitHub Pages:** The live GitHub Pages site serves the official Kaggle weights. The narrated video v3 shows that live site. The cover image, thumbnail and product screenshots were refreshed on 1 January 2027 to match it. The video has not been uploaded to YouTube.
