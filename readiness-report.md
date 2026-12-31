# PawYield AI — Readiness Report

> **Updated 1 January 2027:** The report below records the checks of 28 December 2026. Since then, official Kaggle weights were deployed, the v3 video was recorded, and the gallery images were refreshed. Use [docs/kaggle-writeup.md](docs/kaggle-writeup.md) for the current write-up. Remaining approval gates: save and make the Kaggle notebook public, upload the video to YouTube as Unlisted, and submit the Kaggle write-up.

PetFinder.my - AI Fur Good (Kaggle). Prepared Monday 28 December 2026 (AEDT).
Deadline: Monday 1 March 2027, 10:59 AM AEDT. Safe target: Sunday 28 February 2027, 6:00 PM AEDT.

**Overall: not ready to submit.** Everything that can be done locally for free is done. The entry still needs the Kaggle notebook run on the official data, publishing those weights, the YouTube upload and the final Kaggle submission.

Spend: $0. Nothing was uploaded, posted, pushed or submitted.

## Requirement checklist

| # | Official requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Registered Kaggle entrant who has accepted the rules | Sushant's account | Sushant said he is registered. No Kaggle CLI, `~/.kaggle` or Kaggle environment variables exist on this computer, so this could not be checked here. |
| 2 | Working digital fundraising system that judges can test on fresh inputs | PASS | https://sushant7631.github.io/pawyield-ai/ is live. All 9 app files return HTTP 200 and are byte-identical to the local `app/` (`/workspace/petfinder-readiness/evidence/live-assets.log`). |
| 3 | Works reliably on new inputs and handles edge cases | PASS | 29/29 tests pass locally (`/workspace/petfinder-readiness/evidence/tests-local.log`) and 29/29 with the browser checks run against the live site (`/workspace/petfinder-readiness/evidence/tests-live.log`). |
| 4 | Public GitHub repository for code outside the notebook | PASS | https://github.com/sushant7631/pawyield-ai returns HTTP 200. Remote `main` is 2bd3484 and `gh-pages` is 449f132. |
| 5 | Public Kaggle Notebook that runs end to end and contains the model behind the system | BLOCKED | `ml/kaggle_notebook.ipynb` is ready and passes a local run, but it has not been run or published on Kaggle. |
| 6 | Model in the app matches the notebook | BLOCKED | `app/model-weights.json` is still trained on synthetic test data. The app banner says so. |
| 7 | Purely digital fundraising | PASS | Certificates and rescue cards are PNG downloads. No physical goods. |
| 8 | No scraping of live PetFinder.my | PASS | No PetFinder.my URLs in `app/`, `ml/`, `scripts/` or `tests/`. Test 21 confirms the app makes no external requests. |
| 9 | No redistribution of Competition Data | PASS | No CSV, zip or parquet files are tracked. `.gitignore` excludes them (test 22). Sample pets are fictional. |
| 10 | No credentials in public artifacts | PASS | No API keys or private keys found in tracked files. |
| 11 | Open-source licence | PASS | MIT for code (`LICENSE`); CC BY 4.0 stated for documentation. |
| 12 | Kaggle Writeup of at most 1,500 words | PASS (draft) | `docs/kaggle-writeup.md`, 1142 words. Section 5 still holds synthetic numbers. |
| 13 | Writeup explains who pays and how money reaches shelters | PASS | Writeup section 3. |
| 14 | Writeup says which payment or sponsor hooks are simulated | PASS | Writeup section 3. All demo payments are sandbox. |
| 15 | Writeup explains how the model was validated in the notebook | BLOCKED | The method is described, but the real Kaggle validation numbers are missing. |
| 16 | Writeup gives hosting and inference cost per 1,000 users against expected funds raised | PASS | Writeup section 6: $0.00 inference, $0.00 static hosting, optional $0.50 ledger, RM1,330 expected under stated planning assumptions. Test 20 checks these figures. |
| 17 | Cover image | PASS | `docs/kaggle-cover-1280x720.png` |
| 18 | Product screenshots | PASS | `docs/demo-tab1-risk.png`, `demo-tab2-photo.png`, `demo-tab3-optimizer.png`, `demo-tab4-economics.png`, `demo-mobile.png` |
| 19 | Demo video of 3 minutes or less | PASS | `/workspace/petfinder-media/narrated-demo/pawyield-narrated-demo-v2.mp4`, 2:38.97, 1920×1080, 30 fps. Decodes cleanly; audio is byte-identical to the polished narration; embedded captions match the `.srt`. |
| 20 | Video hosted on YouTube | BLOCKED | Not uploaded. Title, description, chapters, tags and thumbnail are ready in `docs/youtube-metadata.md` and `docs/youtube-thumbnail-1280x720.png`. Planned visibility: Unlisted. |
| 21 | One Writeup submitted before the deadline | BLOCKED | Needs Sushant's approval and Kaggle account. |
| 22 | Live demo stays online through judging | PASS for now | Static GitHub Pages hosting. Keep it on through at least 30 April 2027. |

## Rubric fit

| Category | Weight | Where it stands |
| --- | --- | --- |
| Data Science & Modeling | 30% | Pipeline has baselines, 5-fold CV, calibration and subgroup checks. Needs the real Kaggle run. |
| Impact & Viability | 30% | Care milestones, PawBoost card, sponsor pool and Integrity Guard are built. Fundraising figures are planning assumptions. |
| Functionality & User Experience | 20% | 29/29 tests pass on the local and live app. |
| Operating Cost & Margin | 10% | Browser-only inference, about 0.01 ms per prediction measured locally, $0 hosting. |
| Writeup & Demo Video | 10% | Writeup and 2:39 narrated video are ready, pending real metrics and upload. |

## Checks run

- **Rules:** Overview, Rules and Data pages re-fetched on 28 Dec 2026. No changes to the deadline, requirements or rubric. `rules-and-rubric.md` updated.
- **Kaggle access:** none found (no `kaggle` command, no `~/.kaggle` or `~/.config/kaggle`, no Kaggle environment variables).
- **Notebook syntax and dry run:** all 4 code cells parse and run. The synthetic run reproduces the app's current metrics (Model 1 ROC-AUC 0.6616, Model 2 RMSE 18.07). `/workspace/petfinder-readiness/evidence/nb-synth.log`
- **Notebook on CSV input:** a second run read synthetic CSVs laid out like the Kaggle competition folder, with a `RescuerID` column and missing descriptions. It used rescuer-disjoint folds and ran the scikit-learn benchmark. `/workspace/petfinder-readiness/evidence/nb-csv.log`. With no data attached, it stops with the expected "Could not find" error.
- **Weights refresh:** in a scratch copy, `scripts/apply_kaggle_weights.mjs` refused synthetic weights, passed the dry run, applied new weights with 29/29 tests, refreshed screenshots, cover and thumbnail, and restored the old weights when tests failed. `/workspace/petfinder-readiness/evidence/apply-*.log`
- **Re-record script:** replaying the original walkthrough through `scripts/rerecord_narrated_demo.py` reproduces the v2 picture frame for frame (4,769 frames). A full rehearsal recording passed every check, and the language switches and photo-count change landed on the same frames as v2. `/workspace/petfinder-readiness/evidence/replay-qa.md`, `/workspace/petfinder-readiness/evidence/rehearsal-qa.md`, `/workspace/petfinder-readiness/evidence/shift-test-qa.md`

The CSV and rehearsal runs used synthetic data in a scratch folder. Their logs say "official_kaggle" only because the notebook labels any CSV input that way. Those files were deleted and none of those numbers are used anywhere.

## Fixes made

- The notebook's scikit-learn benchmark now uses the same cross-validation folds as the PawYield models.
- A local training run no longer writes `metrics-summary.txt` into `app/`.
- `apply_kaggle_weights.mjs` requires the subgroup analysis the app displays, and refreshes the cover and thumbnail.
- The walkthrough recorder picks the vaccination milestone by ID, chooses a photo flag that changes the score before clicking, and reports an empty photo-fix list.
- `tests/run_tests.mjs` accepts `APP_URL` so the browser checks can run against the live site.
- The writeup now matches the app's milestone amounts, payment labels, guard thresholds and CV method.

## Blocked steps

1. **Run the notebook on Kaggle.** Needs Sushant's Kaggle login. Follow `docs/kaggle-run-guide.md` Part A and B: import `ml/kaggle_notebook.ipynb`, attach the competition data, leave the accelerator on None, Run All, and download `/kaggle/working/model-weights.json`. Make the notebook public.
2. **Install and publish the real weights.** Run `node scripts/apply_kaggle_weights.mjs ~/Downloads/model-weights.json`, paste the printed metrics into the writeup, commit, run `bash tests/build_gh_pages.sh`, and approve `bash scripts/publish_github_pages.sh --execute --confirm-push`.
3. **Refresh the video.** After step 2 is live, run `python3 scripts/rerecord_narrated_demo.py`.
4. **Confirm the 1:30 caption.** It says "nothing is saved"; the script said "nothing is shipped". Left unchanged.
5. **Upload to YouTube.** Needs Sushant's approval. Use Unlisted.
6. **Submit the Kaggle Writeup.** Needs Sushant's approval and Kaggle account.

## Local changes

All changes from this pass are uncommitted in `/workspace/petfinder-2027`.
