# PawYield AI — Zero-Cost Smart Fundraising for PetFinder.my

**Competition:** [PetFinder.my - AI Fur Good (Kaggle 2027)](https://www.kaggle.com/competitions/petfinder-ai-fur-good)  
**License:** MIT (code) / CC BY 4.0 (documentation)  
**Live demo:** https://sushant7631.github.io/pawyield-ai/  
**Repository:** https://github.com/sushant7631/pawyield-ai

> **Status:** `app/model-weights.json` uses real weights trained on the official Kaggle competition data (Model 1 long-stay risk 5-fold CV ROC-AUC **0.6627**, Brier **0.2302**, ECE **0.0180**; Model 2 photo appeal is **baseline-level** at RMSE **20.5932** vs dummy **20.5943**, R² **−0.0002**, and is **not used for ranking**). All demo shelter profiles and payment/sponsor hooks remain simulated/synthetic. See [`docs/disclosures.md`](docs/disclosures.md) for full AI, data, and model disclosures.

PawYield AI is a purely digital, 100% client-side ML fundraising and micro-sponsorship engine built for PetFinder.my, animal shelters, and individual rescuers. Both trained classical ML ensembles export to a single **~14.6 KB `model-weights.json`** file that runs directly in any browser in **<2 ms** at **$0.00 / 1,000 MAU inference cost**.

## Quick Start (One Command)

```bash
node server.mjs
```
Then open `http://127.0.0.1:4173` in any browser.

## Run Automated Tests

```bash
node tests/run_tests.mjs
```
Needs Node 22 or later. The browser tests use an installed Chrome or Chromium (set `CHROME_PATH` if it isn't found). To run the browser checks against the live site:

```bash
APP_URL=https://sushant7631.github.io/pawyield-ai/ node tests/run_tests.mjs
```

## Capture Demo Screenshots

With `node server.mjs` running in another terminal:

```bash
node tests/capture_screenshots.mjs
```

![Pet risk and micro-sponsorship](docs/demo-tab1-risk.png)

## Retrain / Verify ML Pipeline Locally

```bash
PAWYIELD_OUTPUT_DIR=/tmp/pawyield-check python3 ml/train_and_export.py
```
Without `PAWYIELD_OUTPUT_DIR`, a local run overwrites `app/model-weights.json`.
- **On Kaggle (original v1 notebook):** Upload `ml/kaggle_notebook.ipynb`, attach the `petfinder-ai-fur-good` competition dataset, and click **Run All**. It finds the starter CSVs under `/kaggle/input/` (including `/kaggle/input/petfinder-adoption-prediction/train/train.csv` and other folder layouts), runs leakage-checked rescuer-disjoint 5-fold CV + `scikit-learn` benchmarks + subgroup audits, and writes `/kaggle/working/model-weights.json` plus a paste-ready metrics summary. Step-by-step: [`docs/kaggle-run-guide.md`](docs/kaggle-run-guide.md).
- **Locally:** Falls back cleanly to a documented synthetic PetFinder-schema dataset (zero real/private PII, zero scraped data, zero Kaggle CSV redistribution).

## Refresh the App with Kaggle-Trained Weights

```bash
node scripts/apply_kaggle_weights.mjs --dry-run ~/Downloads/model-weights.json   # check only
node scripts/apply_kaggle_weights.mjs ~/Downloads/model-weights.json             # back up, copy, test, screenshots, rebuild gh-pages
```

## v2 Notebook Results on Official Kaggle Data
[ml/pawyield_kaggle_v2.ipynb](ml/pawyield_kaggle_v2.ipynb) was run **privately** on official Kaggle competition data on **31 December 2026**, with the author's approval. It ran on CPU with Internet off, took about **11 minutes**, and cost **$0**. No Kaggle notebook version was saved. It used **14,993** adoption rows and **9,912** Pawpularity rows, and extracted simple image features (such as brightness, sharpness and colour) for **9,912/9,912** images.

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

Evidence (aggregate results only): [ml/validation-report-v2.json](ml/validation-report-v2.json) and [Kaggle v2 output screenshot](docs/evidence/kaggle-v2-output.png).

![Kaggle v2 output: photo model results and baseline check](docs/evidence/kaggle-v2-output.png)

## Refresh the Demo Video

Once the new weights are live, this re-records the walkthrough and re-applies the recorded narration, timing and captions:

```bash
python3 scripts/rerecord_narrated_demo.py
```

## Project Structure

- `app/` — Zero-dependency static web app (`index.html`, `styles.css`, `app.js`, `inference.js`, `photo-analyzer.js`, `plan.js` for validation and export, `i18n.js` for EN/BM/ZH, `model-weights.json`, `sample-pets.json`)
- `ml/train_and_export.py` — Reproducible ML training, 5-fold CV, calibration, subgroup error analysis, and JSON exporter
- `ml/kaggle_notebook.ipynb` — Upload-ready Kaggle Notebook (v1, source of the browser demo weights)
- `ml/pawyield_kaggle_v2.ipynb` — CPU-only v2 Kaggle Notebook adding lightweight image-quality features, HistGBDT benchmark, and an automatic baseline gate for Model 2 (run privately on official Kaggle data on 31 December 2026; results above)
- `ml/validation-report.json` — v1 CV and subgroup audit metrics for the weights used in the browser demo
- `ml/validation-report-v2.json` — v2 official Kaggle CV metrics (comparison only)
- `tests/run_tests.mjs` — 33 automated tests covering model parity, adversarial inputs, translations, export/reset, and headless Chrome layout
- `tests/browser.mjs`, `tests/capture_screenshots.mjs` — dependency-free headless Chrome driver and screenshot capture
- `docs/` — `disclosures.md` (AI, data, and model-limit disclosures), `evidence/kaggle-v2-output.png` (v2 Kaggle output screenshot), demo screenshots, Kaggle cover, YouTube thumbnail, `kaggle-writeup.md`, `kaggle-run-guide.md` (beginner Kaggle run + refresh steps), `youtube-metadata.md` (video title, description, tags, visibility), `narration-script-final.md` (recorded narration) and `pawyield-demo-captions.srt` (timed captions)
- `scripts/record_silent_demo` — records a silent, captioned 2:40 headless-Chrome walkthrough of the live site following a 15-shot cue sheet (output goes outside the repo)
- `scripts/rerecord_narrated_demo.py` and `scripts/v2-edit-plan.json` — re-record the walkthrough and re-apply the v2 narration timing, audio and captions
- `scripts/make_media_gallery.py` — builds the Kaggle cover and YouTube thumbnail from the current screenshots
- `scripts/apply_kaggle_weights.mjs` — validates and installs a Kaggle-trained `model-weights.json`, then refreshes tests, screenshots and local `gh-pages`
- `scripts/publish_github_pages.sh` — creates/pushes `sushant7631/pawyield-ai` and enables GitHub Pages (dry run by default; real publish needs `--execute --confirm-push` and `gh auth login`)
- `rules-and-rubric.md` — Verified official Kaggle rules, deadlines (UTC + AEDT), and 100-point rubric
- `submission-pack.md` — Paste-ready ≤1,500-word Kaggle Writeup, demo video details, unit economics, media gallery and checklist
- `readiness-report.md` — Requirement-by-requirement readiness checklist

## Publish updates (only after approval)

```bash
bash scripts/publish_github_pages.sh --dry-run   # shows every step, changes nothing
gh auth login                                   # one-time, sign in as sushant7631
bash scripts/publish_github_pages.sh --execute --confirm-push   # after approval: creates the public repo if missing, pushes main + gh-pages, enables Pages
```
Live demo: https://sushant7631.github.io/pawyield-ai/ (published 28 Dec 2026)

## Data & Ethics Compliance
- **Zero scraping** of live PetFinder.my website, app, or APIs.
- **No Kaggle Competition Data redistributed** in this repository.
- **Simulated sandbox payments** (FPX, DuitNow QR, Card) clearly labeled for judge testing with zero real charges.
