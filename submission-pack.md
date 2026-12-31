# PawYield AI — Competition Submission Pack (PetFinder.my - AI Fur Good 2027)

> **Updated 1 January 2027:** This is the earlier submission pack, kept for reference. Some statements and the write-up below are out of date. Use [docs/kaggle-writeup.md](docs/kaggle-writeup.md) as the current paste-ready Kaggle write-up, [docs/youtube-metadata.md](docs/youtube-metadata.md) for video metadata, and ml/pawyield_kaggle_v2.ipynb for Kaggle. The live site and v3 video use official Kaggle weights. The cover, thumbnail and screenshots were refreshed on 1 January 2027.

- **Project Title:** PawYield AI — Zero-Cost Smart Fundraising & Micro-Sponsorship Engine for PetFinder.my
- **Target Tracks:** Main Track ($35,000 pool) + **Budget Deployment Award ($5,000)** (secondary fit: Community Engagement Award)
- **License:** MIT (code) / CC BY 4.0 (written documentation)
- **Deadline:** 28 February 2027, 11:59 PM UTC = **Monday 1 March 2027, 10:59 AM AEDT** (Safe target: **Sunday 28 February 2027, 6:00 PM AEDT**)
- **Live demo URL:** https://sushant7631.github.io/pawyield-ai/ (GitHub Pages, deployed 28 Dec 2026)
- **Public repo URL:** https://github.com/sushant7631/pawyield-ai (`main` + `gh-pages`)
- **Demo video URL:** [PLACEHOLDER — add the YouTube link after Sushant approves the upload; planned visibility: Unlisted, see `docs/youtube-metadata.md`]
- **Demo video file:** `/workspace/petfinder-media/narrated-demo/pawyield-narrated-demo-v2.mp4` (2:38.97)
- **Public Kaggle Notebook URL:** [PLACEHOLDER — add after the notebook is run on the official data and made public]
- **Writeup Word Count:** **1142 words** (Kaggle cap: 1,500). A standalone copy is in `docs/kaggle-writeup.md`.
- **Readiness:** see `readiness-report.md`

---

## 1. Paste-Ready Kaggle Writeup Draft (1142 / 1,500 words)

> **IMPORTANT BEFORE SUBMITTING:** Run `ml/kaggle_notebook.ipynb` on Kaggle with the official `petfinder-ai-fur-good` competition dataset attached, replace the local synthetic verification CV numbers in Section 5 below with the real Kaggle-data CV numbers printed by the notebook, and install the new `model-weights.json` with `scripts/apply_kaggle_weights.mjs` before deploying the live URL!

## PawYield AI: Zero-Cost Smart Fundraising & Micro-Sponsorship Engine for PetFinder.my

### 1. The Problem: Why Generic "Donate Now" Buttons Underfund Long-Stay Rescue Pets
Shelters and solo rescuers on PetFinder.my face an inventory-and-allocation problem familiar to retail planners: a small share of photogenic puppies and kittens get adopted quickly, while older, mixed-breed, multi-pet, or medically fragile animals remain in care for 30 to 100+ days. Those long-stay animals accumulate recurring food, vaccination, sterilization, and veterinary bills, yet a generic "Donate Now" button gives animal lovers no clarity on *which* animal urgently needs help, *what* RM15–RM80 actually buys, or *how* to improve an overlooked listing. Meanwhile, small shelters cannot afford GPU servers or paid LLM APIs that burn more cash than they raise.

**PawYield AI** is a purely digital, zero-server-cost fundraising system (a standalone web app) that turns two classical ML models into concrete micro-sponsorships, photo coaching, and sponsor-pool optimization—running **100% in the user's browser at $0.00/month inference cost**.

---

### 2. Product Architecture & User Flows
1. **Pet Risk & Micro-Sponsor Planner (Model 1):** For any shelter pet profile (including fresh judge inputs), browser-side ML predicts `P(Long-Stay | AdoptionSpeed ≥ 3)` in under 2 milliseconds, shows the additive feature drivers from its logistic component, estimates remaining care days, and generates specific **Care Milestones** (e.g., *7 Days of Food — from RM15*, *Vaccination & Deworming — RM45*, *Spay/Neuter Readiness — RM80–RM120*, *Urgent Vet Care — RM220*). Donors pick a tangible milestone and receive an instant client-side PNG **Digital Care Certificate** (100% digital, zero physical shipping). Full **English / Bahasa Melayu / 中文** switching serves Malaysia's multilingual donor base. The interface is keyboard-accessible, validates every input inline, and has a one-click demo reset.
2. **Photo Appeal & PawBoost Studio (Model 2):** Rescuers or pet owners upload any photo (never leaving the browser) or toggle the 12 PetFinder Pawpularity composition flags. A client-side HTML5 Canvas analyzer measures sharpness (Laplacian variance), brightness and center-edge contrast, estimates the Blur and Near flags, and leaves the other flags to the user. Model 2 then ranks **counterfactual photo fixes**. Pet owners can also unlock a shareable digital rescue card with a simulated RM10 pledge credited to the highest-priority pet in the portfolio.
3. **Sponsor Portfolio Optimizer (Local Brands & Vet Clinics):** Corporate or community sponsors enter a monthly matching budget (e.g., RM600–RM5,000) and a per-pet share cap (e.g., 40%). A constrained marginal-impact optimizer allocates matching funds to the highest-urgency uncovered care gaps, preventing sponsor pools from piling onto already-viral listings. Funding passes to the next urgent animal once a cap is reached, and any leftover is shown as unallocated. The full shelter action plan exports as CSV or JSON.

---

### 3. Who Pays, How Money Reaches Shelters, and Simulated Hooks
- **Payers:** (a) Individual animal lovers funding care milestones (from RM15; RM27–RM280 across the demo profiles); (b) pet owners paying RM10 for PawBoost shareable digital cards; (c) local pet-food brands, vet clinics, and community groups funding monthly matching pools.
- **Payout Routing:** In production, verified PetFinder.my shelter/rescuer accounts connect directly via Malaysia **FPX / DuitNow QR / Stripe MY** split payouts so funds flow directly to verified shelter bank accounts with milestone caps (no unverified personal links).
- **Simulated Hooks in Demo:** All payment checkouts (FPX, DuitNow QR, Card) and shelter profiles in the live demo are clearly labeled **simulated sandbox hooks** so judges can test end-to-end flows with zero real charges and zero scraping of live PetFinder.my.

---

### 4. Practical Bot & Abuse Safeguards
Every pledge passes through **PawYield's Integrity Guard** before recording or certificate generation:
- **Verified-Shelter-Only Payout Lock:** Unverified shelter IDs are hard-blocked (risk +80).
- **Velocity & Duplicate Fingerprinting:** Blocks a fourth pledge within 60 seconds (+55) and flags duplicate `(petId, milestoneId, amount)` pledges (+40). Pledges scoring 50 or more are blocked.
- **Behavioral & Honeypot Checks:** Hidden honeypot field (+90 risk) and sub-800ms scripted-submission timing trap (+45 risk).
- **Per-Pet Sponsor Cap:** Limits how much of a sponsor pool one profile can receive.
- **Limitation:** In this static prototype these checks run in the browser. A production deployment must enforce them on the server.

---

### 5. Data Science, 5-Fold Validation & Honest Error Analysis
Our Kaggle Notebook is built to train and export two compact ensembles on the official PetFinder.my starter datasets (`petfinder-adoption-prediction`, 14,993 rows; `petfinder-pawpularity-score`, 9,912 rows) with zero external scraping. The numbers below come from the local synthetic test data and must be replaced after the Kaggle run:

- **Model 1 — Long-Stay Risk (`AdoptionSpeed ≥ 3`):** 5-fold CV (rescuer-disjoint folds grouped by `RescuerID` on the Kaggle data; stratified row folds on the synthetic data, which has no `RescuerID`) comparing Dummy Majority, a 3-feature Age/Photo/Health Heuristic, L2-Regularized Logistic Regression (IRLS), and a depth-2 Compact GBDT (40 trees), blended 55/45. On the local synthetic schema-verification run:
  - Dummy Majority: ROC-AUC `0.5000`, Brier `0.2425`, Top-10% Lift `1.01x`
  - Heuristic Baseline: ROC-AUC `0.6150`, Brier `0.2562`, Calibration ECE `0.1540` (poorly calibrated)
  - **PawYield Blend (55% LR + 45% GBDT):** ROC-AUC `0.6616`, Brier `0.2241`, Calibration ECE `0.0197`, Top-10% Lift `1.40x`
- **Model 2 — Photo Appeal (`Pawpularity 1–100`):** 5-fold CV comparing Dummy Mean (RMSE `18.75`) vs 60% Ridge + 40% Compact GBDT (RMSE `18.07`, MAE `14.47`, R² `0.072`).
- **Honest Limitations & Fairness Audit:** Subgroup checks cover dogs vs cats, young vs 24+ months, medical-need and zero-photo profiles. On the synthetic run, predicted mean risk is a few points below the actual rate for medical-need and zero-photo pets. Care costs and expected care days are planning assumptions, not model outputs. Model 2's modest R² shows that binary composition flags alone cannot capture full visual appeal, so PawYield AI uses Model 2 **strictly for actionable photo coaching**, never to hide or down-rank any animal.
- **Exact Parity:** Both trained models export to a single **~15 KB `model-weights.json`**, verified by automated tests to match Python predictions.

---

### 6. Operating Cost & Margin (Per 1,000 Monthly Active Users)
- **ML Inference Cost:** **$0.00 / 1,000 MAU** (100% browser-side JS inference, <2 ms/prediction, zero GPU, zero LLM API calls).
- **Hosting Cost:** **$0.00 / month** on static hosting (GitHub Pages / Cloudflare Pages), plus an optional **$0.50 / 1,000 MAU** for a lightweight serverless pledge ledger in production.
- **Expected Funds Raised (Planning Assumption):** At **3.5% conversion** (35 micro-sponsors / 1,000 MAU) × **RM38 (~USD $8.54)** average milestone = **RM1,330 (~USD $299)/month** per 1,000 MAU.
- **Net Margin to Animals:** After estimated Malaysia payment gateway fees (~2% + RM1/tx ≈ RM62) and optional $0.50 ledger (~RM2.20), **~RM1,266 (95.2%)** reaches verified shelters. Even at 10× scale (10,000 MAU), infrastructure stays at about $5/month while gross fundraising scales to ~RM13,300/month—built specifically for the **Budget Deployment Award**.


### 7. Links
- **Live demo (GitHub Pages):** https://sushant7631.github.io/pawyield-ai/
- **Public source code (GitHub, MIT):** https://github.com/sushant7631/pawyield-ai
- **Demo video (YouTube, 2:39):** [PLACEHOLDER — YouTube link]
- **Public Kaggle Notebook:** [PLACEHOLDER — notebook link]

---

## 2. YouTube Demo Video (2:38.97, limit 3:00)

> **Why this matters:** Judges screen all eligible entries on the demo video first to shortlist the Top 100 for technical checks.

Sushant recorded the narration in his own voice on 28 December 2026. The v2 video has the polished audio, the walkthrough retimed to it, and 37 caption cues.

| File | What it is |
| --- | --- |
| `/workspace/petfinder-media/narrated-demo/pawyield-narrated-demo-v2.mp4` | Upload candidate, selectable English captions |
| `/workspace/petfinder-media/narrated-demo/pawyield-narrated-demo-v2-burned-in.mp4` | Preview with burned-in captions |
| `/workspace/petfinder-media/narrated-demo/pawyield-narration-v2.srt` / `.vtt` | Captions (copy in `docs/pawyield-demo-captions.srt`) |
| `/workspace/petfinder-media/narrated-demo/pawyield-narration-polished.m4a` | Polished narration audio |
| `/workspace/petfinder-media/narrated-demo/pawyield-narration-qa-v2.md` | Sync and caption QA |
| `docs/youtube-thumbnail-1280x720.png` | YouTube thumbnail |
| `docs/youtube-metadata.md` | Title, description, chapters, tags, visibility |

| Scene | Time | On screen | Caption (v2) |
| --- | --- | --- | --- |
| 1 | 0:00.0–0:10.5 | Tab 1, address bar shows the live URL, header, cost badge and sandbox banner | Hi, I'm Sushant, a retail planner from Sydney. This is PawYield AI, a shelter fundraising planner in the browser. |
| 2 | 0:10.5–0:29.9 | Language switches English → Bahasa Melayu → 中文 → English | Shelters on PetFinder.my face a funding problem, not just adoption. Older, injured pets stay longer, but donate buttons don't show which animal needs help. Labels switch: English, Bahasa Melayu, Chinese. |
| 3 | 0:29.9–0:44.1 | Kopi's long-stay risk, urgency tier, care days and driver bars | Model 1 scores Kopi, an older injured mixed-breed dog with one photo. You see the long-stay risk, the urgency tier, the estimated care days and the reasons behind the score. |
| 4 | 0:44.1–0:56.5 | Age → 3, Number of Photos → 6, results update | Watch the browser. I change Kopi's age to three, then the photo count to six. The risk and the care gap update straight away, with no server call. |
| 5 | 0:56.5–1:05.3 | Age −5 shows "Enter a value from 0 to 240.", then Reset Demo | If I type an impossible age, the form rejects it on the spot. Reset Demo puts the example back. |
| 6 | 1:05.3–1:15.3 | Donor name "Demo Donor", Sponsor RM 45 (Vaccination & Deworming Pack), sandbox accepted | A donor can sponsor one care milestone, such as vaccination and deworming. The checkout is a sandbox, so no money moves. |
| 7 | 1:15.3–1:23.5 | Test Bot/Abuse Guard, blocked message | The Integrity Guard blocks a bot-style burst, so a flood of fake pledges doesn't get through. |
| 8 | 1:23.5–1:32.4 | Download Care Certificate (PNG), opened | The donor can download a digital care certificate. It's a file, not a posted item, so nothing is saved. |
| 9 | 1:32.4–1:41.5 | Tab 2, Test Blurry Sample, ranked photo fixes | In the photo tab, a blurry sample gets a short list of photo fixes, ranked, so a rescuer can see what to change. |
| 10 | 1:41.5–1:50.1 | Upload a photo, tick a composition flag, appeal score updates | I can add my own photo. It stays in the browser. I tick the flags that apply, and the appeal score updates. |
| 11 | 1:50.1–1:59.3 | Pledge RM10 (Sandbox) & Download Card, card opened | A simulated ten-ringgit PawBoost pledge unlocks a shareable rescue card for the highest-priority pet. |
| 12 | 1:59.3–2:15.4 | Tab 3, budget 600 → 1000, allocation table | The portfolio optimizer splits a sponsor budget and caps each pet, so the money isn't piled onto one animal. I change the budget from 600 ringgit to 1,000, and the allocation updates. |
| 13 | 2:15.4–2:23.5 | Download CSV, opened | The shelter action plan downloads as a CSV, with the milestone rows a shelter can actually use. |
| 14 | 2:23.5–2:31.4 | Tab 4, 5-fold CV and subgroup tables | The validation tab shows the cross-validation and the subgroup checks, including the honest error notes. |
| 15 | 2:31.4–2:39.0 | Operating cost calculator: 1,000 monthly users, ML inference cost $0.00 | At 1,000 monthly users, the inference cost is zero. Thanks for watching. |

### 2A. Refreshing the video after the Kaggle weights

The current video shows the synthetic-data banner. The narration quotes no model numbers, so it is reused. Once the Kaggle weights are live on GitHub Pages, run:

```bash
python3 scripts/rerecord_narrated_demo.py
```

This records a new walkthrough with `scripts/record_silent_demo` (the original 160 s cue sheet), re-applies the v2 timing from `scripts/v2-edit-plan.json`, adds the same audio and captions, and writes `qa.md` in `/workspace/petfinder-media/narrated-demo-refresh/`.

**Checks after re-recording:** `qa.md` shows all checks passed · the banner says the weights were trained on the official Kaggle starter datasets · the blurry photo sample lists ranked fixes · the appeal score changes when the flag is ticked · length ≤ 3:00.

---

## 3. Unit Economics Summary (Per 1,000 Monthly Active Users)

| Line Item | Conservative Estimate (1,000 MAU) | Notes |
| --- | --- | --- |
| Browser ML Inference (Model 1 + Model 2) | **$0.00** | 14.6 KB `model-weights.json`, <2 ms/call in JS |
| Static Web Hosting (GitHub / Cloudflare Pages) | **$0.00** | Pure HTML/CSS/JS static bundle |
| Optional Serverless Pledge Ledger (Cloudflare D1/Worker) | **$0.50** (~RM2.20) | Free tier covers up to 100k req/day; $0.50 conservative buffer |
| Expected Micro-Sponsors (3.5% conversion) | **35 donors / mo** | Care milestones + RM10 PawBoost cards (planning assumption) |
| Gross Monthly Funds Raised (avg RM38 / $8.54) | **RM1,330 (~$299 USD)** | Plus optional RM500+ local sponsor matching pools |
| Est. Payment Gateway Fees (FPX/Stripe MY ~2% + RM1) | **RM62 (~$14 USD)** | Only incurred on completed donations |
| **Net Funds Reaching Verified Shelters** | **RM1,266 (~$285 USD) · 95.2%** | Scales linearly with near-zero infra growth |

---

## 4. Media Gallery

| Item | File |
| --- | --- |
| Cover image | `docs/kaggle-cover-1280x720.png` |
| Screenshot: Pet Risk & Micro-Sponsor | `docs/demo-tab1-risk.png` |
| Screenshot: Photo Appeal & PawBoost | `docs/demo-tab2-photo.png` |
| Screenshot: Sponsor Portfolio Optimizer | `docs/demo-tab3-optimizer.png` |
| Screenshot: ML Validation & Economics | `docs/demo-tab4-economics.png` |
| Screenshot: mobile | `docs/demo-mobile.png` |
| YouTube walkthrough | [PLACEHOLDER — YouTube link] |

The screenshots and cover currently show the synthetic-data banner. `scripts/apply_kaggle_weights.mjs` refreshes all of them automatically.

---

## 5. Pre-Submission Checklist (Nothing Submitted Yet!)

- [x] Official Kaggle rules, deadline (28 Feb 2027 23:59 UTC = 1 Mar 2027 10:59 AM AEDT), and 100-point rubric re-checked on 28 Dec 2026.
- [x] End-to-end ML pipeline (`ml/train_and_export.py`) and Kaggle Notebook (`ml/kaggle_notebook.ipynb`) built and verified locally on synthetic data.
- [x] Kaggle run guide (`docs/kaggle-run-guide.md`), one-command weights refresh (`scripts/apply_kaggle_weights.mjs`), and publish script (`scripts/publish_github_pages.sh`) prepared.
- [x] Working 4-tab client-side web app (`app/`) with fresh-input ML inference, photo Canvas analyzer, portfolio optimizer, bot/abuse guard, EN/BM/ZH switcher, and PNG certificate/card downloads.
- [x] All 29 automated tests passing (`node tests/run_tests.mjs`), with the browser checks also run against the live site.
- [x] Public repo and live demo published (28 Dec 2026). Keep the Pages site online through 30 April 2027+.
- [x] ≤1,500-word Writeup drafted (1142 words).
- [x] Narrated demo video ready (2:38.97), with captions, thumbnail and metadata.
- [x] Cover image and screenshots ready.
- [ ] **Sushant Action 1 (Kaggle Notebook Run):** Follow `docs/kaggle-run-guide.md`: upload `ml/kaggle_notebook.ipynb` to Kaggle, attach the official `petfinder-ai-fur-good` competition data, click **Run All**, confirm the metrics summary says OFFICIAL KAGGLE COMPETITION DATA, and download `/kaggle/working/model-weights.json`.
- [ ] **Sushant Action 2 (Update Weights & Writeup):** Run `node scripts/apply_kaggle_weights.mjs --dry-run ~/Downloads/model-weights.json`, then `node scripts/apply_kaggle_weights.mjs ~/Downloads/model-weights.json`. Paste the printed Kaggle CV numbers into Section 5 of the Writeup, commit, and run `bash tests/build_gh_pages.sh`.
- [ ] **Sushant Action 3 (Publish the new weights):** Approve and run `bash scripts/publish_github_pages.sh --execute --confirm-push`.
- [ ] **Sushant Action 4 (Video):** Run `python3 scripts/rerecord_narrated_demo.py`, watch the result, confirm the 1:30 caption, then approve the YouTube upload as **Unlisted**.
- [ ] **Sushant Action 5 (Final Kaggle Writeup Submission):** Submit the Kaggle Writeup with the attached Public Notebook, live demo URL, GitHub URL, media gallery and YouTube link before **Sunday 28 Feb 2027 (Sydney time)**.

---

## 6. Risks, Blockers & What Needs Sushant's Approval

### Current Blockers (Cannot Be Done Locally Without Sushant)
1. **Official Kaggle Competition Data Training:** The 3.52 GB `petfinder-ai-fur-good` dataset is hosted on Kaggle behind competition rule acceptance, and no Kaggle access is available on this computer. Local verification used a clearly documented synthetic PetFinder-schema dataset.
2. **Publishing the new weights:** Pushing to GitHub needs Sushant's approval.
3. **YouTube upload:** Needs Sushant's approval. The 1:30 caption "nothing is saved" (script: "shipped") is awaiting his confirmation.
4. **Final Kaggle Submission:** Needs Sushant's approval and Kaggle account.

### Key Risks & Mitigations
- **Demo uptime through April 30, 2027+:** Static hosting on GitHub Pages avoids server sleep modes and surprise bills.
- **No-scraping & data-redistribution compliance:** The app makes no external requests, and `app/sample-pets.json` contains only fictional synthetic shelter records (no Kaggle CSV redistribution).
- **Model 2 (Pawpularity) low R²:** Handled honestly in both the UI and Writeup—used strictly for counterfactual photo coaching, never to down-rank animals.
- **Real-data behaviour:** With real weights, the blurry sample may list fewer photo fixes and the urgency tiers may shift. The re-recording script flags an empty fix list or an unchanged appeal score.
- **Translations:** The Bahasa Melayu and Chinese text has not been reviewed by a native speaker.
