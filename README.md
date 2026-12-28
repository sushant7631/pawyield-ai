# PawYield AI — Zero-Cost Smart Fundraising for PetFinder.my

**Competition:** [PetFinder.my - AI Fur Good (Kaggle 2027)](https://www.kaggle.com/competitions/petfinder-ai-fur-good)  
**License:** MIT (code) / CC BY 4.0 (documentation)  
**Live demo:** https://sushant7631.github.io/pawyield-ai/  
**Repository:** https://github.com/sushant7631/pawyield-ai

> **Status:** The committed `app/model-weights.json` was trained on synthetic test data. Run the Kaggle notebook and replace it before submitting.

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
Needs Node 22 or later. The browser tests use an installed Chrome or Chromium (set `CHROME_PATH` if it isn't found).

## Capture Demo Screenshots

With `node server.mjs` running in another terminal:

```bash
node tests/capture_screenshots.mjs
```

![Pet risk and micro-sponsorship](docs/demo-tab1-risk.png)

## Retrain / Verify ML Pipeline Locally

```bash
python3 ml/train_and_export.py
```
- **On Kaggle:** Upload `ml/kaggle_notebook.ipynb`, attach the `petfinder-ai-fur-good` competition dataset, and click **Run All**. It finds the starter CSVs under `/kaggle/input/` (including `/kaggle/input/petfinder-adoption-prediction/train/train.csv` and other folder layouts), runs leakage-checked rescuer-disjoint 5-fold CV + `scikit-learn` benchmarks + subgroup audits, and writes `/kaggle/working/model-weights.json` plus a paste-ready metrics summary. Step-by-step: [`docs/kaggle-run-guide.md`](docs/kaggle-run-guide.md).
- **Locally:** Falls back cleanly to a documented synthetic PetFinder-schema dataset (zero real/private PII, zero scraped data, zero Kaggle CSV redistribution).

## Refresh the App with Kaggle-Trained Weights

```bash
node scripts/apply_kaggle_weights.mjs --dry-run ~/Downloads/model-weights.json   # check only
node scripts/apply_kaggle_weights.mjs ~/Downloads/model-weights.json             # back up, copy, test, screenshots, rebuild gh-pages
```

## Project Structure

- `app/` — Zero-dependency static web app (`index.html`, `styles.css`, `app.js`, `inference.js`, `photo-analyzer.js`, `plan.js` for validation and export, `i18n.js` for EN/BM/ZH, `model-weights.json`, `sample-pets.json`)
- `ml/train_and_export.py` — Reproducible ML training, 5-fold CV, calibration, subgroup error analysis, and JSON exporter
- `ml/kaggle_notebook.ipynb` — Upload-ready Kaggle Notebook (nbformat 4)
- `ml/validation-report.json` — Latest CV and subgroup audit metrics
- `tests/run_tests.mjs` — 29 automated tests covering model parity, adversarial inputs, translations, export/reset, and headless Chrome layout
- `tests/browser.mjs`, `tests/capture_screenshots.mjs` — dependency-free headless Chrome driver and screenshot capture
- `docs/` — demo screenshots, `kaggle-run-guide.md` (beginner Kaggle run + refresh steps), `youtube-metadata.md` (video title, description, tags, visibility), `narration-script-final.md` (voiceover script) and `pawyield-demo-captions.srt` (timed captions)
- `scripts/record_silent_demo` — records a silent, captioned 2:40 headless-Chrome walkthrough of the live site following the Section 2A cue sheet (output goes outside the repo)
- `scripts/apply_kaggle_weights.mjs` — validates and installs a Kaggle-trained `model-weights.json`, then refreshes tests, screenshots and local `gh-pages`
- `scripts/publish_github_pages.sh` — creates/pushes `sushant7631/pawyield-ai` and enables GitHub Pages (dry run by default; real publish needs `--execute --confirm-push` and `gh auth login`)
- `rules-and-rubric.md` — Verified official Kaggle rules, deadlines (UTC + AEDT), and 100-point rubric
- `submission-pack.md` — Paste-ready ≤1,500-word Kaggle Writeup, ≤3-minute demo script and recording cue sheet, unit economics, and checklist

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
