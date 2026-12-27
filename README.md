# PawYield AI — Zero-Cost Smart Fundraising for PetFinder.my

**Competition:** [PetFinder.my - AI Fur Good (Kaggle 2027)](https://www.kaggle.com/competitions/petfinder-ai-fur-good)  
**License:** MIT (code) / CC BY 4.0 (documentation)  
**Live demo:** not deployed yet  
**Repository:** not pushed yet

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

## Retrain / Verify ML Pipeline Locally

```bash
python3 ml/train_and_export.py
```
- **On Kaggle:** Upload `ml/kaggle_notebook.ipynb`, attach the `petfinder-ai-fur-good` competition dataset, and click **Run All**. It finds the starter CSVs under `/kaggle/input/`, runs 5-fold CV + `scikit-learn` benchmarks + subgroup audits, and exports `app/model-weights.json` to the notebook output.
- **Locally:** Falls back cleanly to a documented synthetic PetFinder-schema dataset (zero real/private PII, zero scraped data, zero Kaggle CSV redistribution).

## Project Structure

- `app/` — Zero-dependency static web app (`index.html`, `styles.css`, `app.js`, `inference.js`, `photo-analyzer.js`, `model-weights.json`, `sample-pets.json`)
- `ml/train_and_export.py` — Reproducible ML training, 5-fold CV, calibration, subgroup error analysis, and JSON exporter
- `ml/kaggle_notebook.ipynb` — Upload-ready Kaggle Notebook (nbformat 4)
- `ml/validation-report.json` — Latest CV and subgroup audit metrics
- `tests/run_tests.mjs` — 10 automated parity, edge-case, optimizer, integrity-guard, and HTTP tests
- `rules-and-rubric.md` — Verified official Kaggle rules, deadlines (UTC + AEDT), and 100-point rubric
- `submission-pack.md` — Paste-ready ≤1,500-word Kaggle Writeup, ≤3-minute demo script, unit economics, and checklist

## Data & Ethics Compliance
- **Zero scraping** of live PetFinder.my website, app, or APIs.
- **No Kaggle Competition Data redistributed** in this repository.
- **Simulated sandbox payments** (FPX, DuitNow QR, Stripe Card) clearly labeled for judge testing with zero real charges.
