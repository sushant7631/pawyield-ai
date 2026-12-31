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

### Model 1 — Long-Stay Risk (`AdoptionSpeed >= 3`)
Evaluated on **5-fold rescuer-disjoint cross-validation** grouped by `RescuerID` (seed 42, zero train/validation rescuer overlap):
- **Browser-exported blend (55% L2 Logistic + 45% Compact GBDT):** ROC-AUC **0.6627**, Log-loss **0.6524**, Brier **0.2302**, Calibration ECE **0.0180**, Top-10% lift **1.493×**, Ordinal QWK (0–4) **0.3101**.
- **Baselines & Benchmark (same 5 folds):** Dummy majority ROC-AUC **0.4822** (Brier 0.2501); Heuristic baseline ROC-AUC **0.6112** (ECE 0.0850); `scikit-learn` `HistGradientBoostingClassifier` ROC-AUC **0.6764**.
- **Honest limit:** A ROC-AUC of **~0.66** is **modest** discrimination. It is useful for prioritizing fundraising attention across a shelter's portfolio, not for predicting any individual animal's exact adoption day.

### Model 2 — Photo Appeal (`Pawpularity 1–100`)
Evaluated on **5-fold shuffled CV** (seed 43) using only the 12 binary metadata flags in `train.csv` (no image pixels):
- **Browser-exported blend (60% Ridge + 40% Compact GBDT):** RMSE **20.5932**, MAE **15.4217**, R² **−0.0002** vs dummy mean RMSE **20.5943** (R² −0.0003).
- **Honest limit:** **Model 2 does not beat the mean baseline** on official Kaggle data. The 12 binary composition flags alone carry negligible predictive signal for Pawpularity. Therefore, the Photo Appeal tab is explicitly disclosed as **baseline-level / composition checklist only** and is **never used to rank, hide, or down-rank any animal**.
- **Next experiment (`ml/pawyield_kaggle_v2.ipynb`):** A CPU-only, Internet-off v2 notebook has been prepared to test lightweight Pillow/NumPy image-quality features (`64×64` thumbnails) and an automatic baseline gate; it has only been smoke-tested on synthetic data locally and has **not** yet been run on official Kaggle data.

### Calibration, Bias & Human-in-the-Loop Safeguards
- **Subgroup audit (Model 1 out-of-fold):** Checked across 6 groups (dogs, cats, young <12m, adult/senior 24m+, medical needs, zero photos). The largest calibration gap is **zero-photo listings** (n=341, predicted 67.2% vs actual 72.4%), which also have the weakest ranking (ROC-AUC **0.5844**).
- **Bias risks:** Adoption outcomes reflect historical shelter, regional, breed, color, and age preferences in Malaysia; predictions may carry those historical biases.
- **Planning assumptions:** Care costs (RM15–RM220), expected care days, conversion rates, and hosting/ledger estimates are **planning assumptions**, not model predictions or measured field metrics.
- **Human-in-the-loop only:** PawYield AI is strictly a fundraising prioritization aid. It must **never** be used for automated welfare, intake, euthanasia, or listing-visibility decisions about animals; shelter staff and rescuers stay in control.

---

## 4. What Remains Unverified

- **No real shelter pilot or live users:** No real shelters, rescuers, or donors have been onboarded or tested with real funds.
- **No live payment or PetFinder.my integration:** FPX / DuitNow QR / Stripe MY payout routing and PetFinder.my listing sync are architectural designs, not live integrations.
- **v2 Kaggle notebook unrun on official data:** `ml/pawyield_kaggle_v2.ipynb` has only passed a local synthetic smoke test; official Kaggle CPU results are pending.
- **Demo video & live GitHub Pages:** The live GitHub Pages site and narrated video v2 still reflect the earlier synthetic-weights build until approved for push, republish, and video refresh.
