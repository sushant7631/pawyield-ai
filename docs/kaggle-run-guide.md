# PawYield AI — Kaggle Notebook Run Guide

> **Current submission notebook (1 January 2027):** For the competition submission, import **ml/pawyield_kaggle_v2.ipynb** into the existing private notebook at https://www.kaggle.com/code/sushant7631/notebook5a1c420728/edit. Attach the competition data, use CPU and Internet off, then Save & Run All while keeping the notebook private. The previous v2 run took about 11 minutes. Check that both datasets show official_kaggle, with 14,993 adoption rows and 9,912 Pawpularity rows. The last cell must print DEPLOYED v1 MODEL with ROC-AUC 0.6627. Keep the live app weights unchanged. Make the notebook public only after Sushant approves.
>
> The rest of this guide describes the original v1 training and weight-installation workflow. That installation has already been completed; the official weights are live.

This guide is for running the PawYield AI training notebook on Kaggle once, downloading the trained `model-weights.json`, and refreshing the web app with one command.

You do **not** need to write any code. Nothing here submits the competition entry.

**Time needed:** about 20–30 minutes, most of it waiting for Kaggle.

---

## Before you start

- A free Kaggle account, signed in.
- You have opened the competition page and clicked **Join Competition** / accepted the rules:
  https://www.kaggle.com/competitions/petfinder-ai-fur-good
  (Kaggle will not attach the data until the rules are accepted.)
- The file `ml/kaggle_notebook.ipynb` from this project, saved on your computer.

---

## Part A — Run the notebook on Kaggle

1. Go to https://www.kaggle.com/code and click **+ New Notebook**.
2. In the notebook editor, open the **File** menu and choose **Import Notebook** (sometimes shown as **Upload Notebook**).
3. Select `ml/kaggle_notebook.ipynb` from this project and confirm.
4. On the right-hand side, find **Input** and click **Add Input**.
5. Choose the **Competitions** tab, search for **PetFinder.my - AI Fur Good**, and add it.
   - You should then see a folder under `/kaggle/input/` in the Input panel.
6. Leave the accelerator on **None** (CPU). The notebook does not need a GPU.
   - Internet can stay **Off**.
7. Open the **Run** menu and click **Run All** (or **Save Version**, then **Save & Run All**).
8. Wait until every cell has finished. The full run usually takes a few minutes.

### What you should see near the end

The training cell prints the data it found, for example:

```
Adoption data:   official_kaggle:/kaggle/input/.../train.csv (14,993 rows)
Pawpularity data: official_kaggle:/kaggle/input/.../train.csv (9,912 rows)
Model 1 CV scheme: 5-fold rescuer-disjoint CV grouped by RescuerID (seed 42)
```

Then a block that starts with:

```
PAWYIELD AI — METRICS SUMMARY
Data: OFFICIAL KAGGLE COMPETITION DATA
```

**Check the word OFFICIAL.** If the summary says `SYNTHETIC LOCAL VERIFICATION DATA`, the competition data was not attached. Go back to step 4 and run again.

If the notebook stops with `Could not find: ...`, the data is not attached or the rules were not accepted. Attach it and click **Run All** again.

The notebook finds the starter files even if Kaggle uses a slightly different folder name. It looks for `/kaggle/input/petfinder-adoption-prediction/train/train.csv`, the `petfinder-ai-fur-good` folder, the `/kaggle/input/competitions/...` layout, and finally any CSV whose columns include `AdoptionSpeed` or `Pawpularity`.

---

## Part B — Download the trained weights

1. In the notebook, open the **Output** panel (right side, or the output tab of the saved version).
2. Find **`/kaggle/working/model-weights.json`** and download it.
3. Optional but useful: also download `metrics-summary.txt` and `validation-report.json` from the same output folder.
4. Remember where the download went, usually your **Downloads** folder.

Do **not** download or commit any competition CSV files. The repository must not contain Kaggle data.

---

## Part C — Put the weights into the app (one command)

Open a terminal in the project folder (`petfinder-2027`).

First, check the downloaded file without changing anything:

```bash
node scripts/apply_kaggle_weights.mjs --dry-run ~/Downloads/model-weights.json
```

If the path is different, replace `~/Downloads/model-weights.json` with the real location.

A good dry run ends with:

```
Non-synthetic check: OK (trained on official Kaggle competition data)
...
Dry run complete: the file is valid. Nothing was changed.
```

If it says the file was **not** trained on the official Kaggle data, do not continue. Re-run the notebook with the data attached.

Then apply it for real:

```bash
node scripts/apply_kaggle_weights.mjs ~/Downloads/model-weights.json
```

This one command:

1. Checks the file structure, numbers, and that the web app can score with it.
2. Backs up the current `app/model-weights.json` into `backups/`.
3. Copies the new file to `app/model-weights.json`.
4. Runs `node tests/run_tests.mjs`.
5. Starts the local app and refreshes the screenshots, Kaggle cover and YouTube thumbnail in `docs/`.
6. Rebuilds the local `gh-pages` branch.
7. Prints the CV metrics to paste into `submission-pack.md`.

If the tests fail, the script puts the previous weights back automatically.

---

## Part D — Update the writeup numbers

Quickest way: run `node scripts/fill_writeup_metrics.mjs ~/Downloads/model-weights.json`. It writes `docs/kaggle-writeup-final.md` with Section 5 filled from the trained weights and checks the 1,500-word limit. Read it through, add the YouTube and notebook links, and copy it into `submission-pack.md`.

Before that, look at notebook sections 4 to 6. If a single model clearly beats the blend, say so in the writeup or adjust the blend before publishing.

By hand:

1. Open `submission-pack.md` (and keep `docs/kaggle-writeup.md` the same).
2. Find **Section 1, part 5: "Data Science, 5-Fold Validation & Honest Error Analysis"**.
3. Replace the lines that say the numbers come from local synthetic test data with the metrics printed by the script (or from `metrics-summary.txt`).
4. Use only the numbers printed from the official Kaggle run. Do not reuse the synthetic numbers.
5. Also update the sentence that says the numbers must be replaced after the Kaggle run, once the real numbers are in.

Then save the new weights in git and refresh the local Pages branch, because `gh-pages` is built from the committed `app/` folder:

```bash
git add app/model-weights.json docs submission-pack.md
git commit -m "Use Kaggle-trained PawYield AI weights"
bash tests/build_gh_pages.sh
```

---

## Part E — Publishing updates (only after you approve)

Already done on 28 Dec 2026: the public repo https://github.com/sushant7631/pawyield-ai and the live demo https://sushant7631.github.io/pawyield-ai/ are published. Use the commands below to publish updates, for example after the real Kaggle weights are committed.

Publishing needs a GitHub login on this computer:

```bash
gh auth login
bash scripts/publish_github_pages.sh --dry-run
bash scripts/publish_github_pages.sh --execute --confirm-push
```

The last command creates the public repo `sushant7631/pawyield-ai` if it does not exist, pushes `main` and `gh-pages`, turns on GitHub Pages, and prints:

https://sushant7631.github.io/pawyield-ai/

It does not submit anything to Kaggle.

---

## Part F — Refresh the demo video (one command)

After the new weights are live on GitHub Pages:

```bash
python3 scripts/rerecord_narrated_demo.py
```

This takes about 5 minutes. It records the walkthrough again and reuses your existing narration, timing and captions. The new video is `/workspace/petfinder-media/narrated-demo-refresh/pawyield-narrated-demo.mp4`, and `qa.md` in the same folder lists the checks. Nothing is uploaded.

---

## Quick checklist

- [ ] Competition rules accepted on Kaggle
- [ ] Notebook imported and competition data attached
- [ ] Run All finished with no errors
- [ ] Metrics summary says **OFFICIAL KAGGLE COMPETITION DATA**
- [ ] Downloaded `/kaggle/working/model-weights.json`
- [ ] Dry run of `apply_kaggle_weights.mjs` passed
- [ ] Real apply finished, tests passed, screenshots refreshed
- [ ] `submission-pack.md` updated with the printed Kaggle metrics
- [ ] Changes committed locally, then `bash tests/build_gh_pages.sh`
- [ ] New weights published to GitHub Pages (after approval)
- [ ] Demo video refreshed with `python3 scripts/rerecord_narrated_demo.py`
