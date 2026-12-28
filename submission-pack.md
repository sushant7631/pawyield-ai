# PawYield AI — Competition Submission Pack (PetFinder.my - AI Fur Good 2027)

- **Project Title:** PawYield AI — Zero-Cost Smart Fundraising & Micro-Sponsorship Engine for PetFinder.my
- **Target Tracks:** Main Track ($35,000 pool) + **Budget Deployment Award ($5,000)** (secondary fit: Community Engagement Award)
- **License:** MIT (code) / CC BY 4.0 (written documentation)
- **Deadline:** 28 February 2027, 11:59 PM UTC = **Monday 1 March 2027, 10:59 AM AEDT** (Safe target: **Sunday 28 February 2027, 6:00 PM AEDT**)
- **Live demo URL:** https://sushant7631.github.io/pawyield-ai/ (GitHub Pages, deployed 28 Dec 2026)
- **Public repo URL:** https://github.com/sushant7631/pawyield-ai (`main` + `gh-pages`)
- **Demo video URL:** [PLACEHOLDER — add the YouTube link after Sushant records the voiceover and approves the upload; planned visibility: Unlisted, see `docs/youtube-metadata.md`]
- **Public Kaggle Notebook URL:** [PLACEHOLDER — add after the notebook is run on the official data and made public]
- **Writeup Word Count:** about **1,109 words** including the new Links section (strictly under Kaggle's 1,500-word cap!)

---

## 1. Paste-Ready Kaggle Writeup Draft (about 1,109 / 1,500 words)

> **IMPORTANT BEFORE SUBMITTING:** Run `ml/kaggle_notebook.ipynb` on Kaggle with the official `petfinder-ai-fur-good` competition dataset attached, replace the local synthetic verification CV numbers in Section 5 below with the real Kaggle-data CV numbers printed by the notebook, and copy the updated `model-weights.json` into `app/model-weights.json` before deploying the live URL!

## PawYield AI: Zero-Cost Smart Fundraising & Micro-Sponsorship Engine for PetFinder.my

### 1. The Problem: Why Generic "Donate Now" Buttons Underfund Long-Stay Rescue Pets
Shelters and solo rescuers on PetFinder.my face an inventory-and-allocation problem familiar to retail planners: a small share of photogenic puppies and kittens get adopted quickly, while older, mixed-breed, multi-pet, or medically fragile animals remain in care for 30 to 100+ days. Those long-stay animals accumulate recurring food, vaccination, sterilization, and veterinary bills, yet a generic "Donate Now" button gives animal lovers no clarity on *which* animal urgently needs help, *what* RM15–RM80 actually buys, or *how* to improve an overlooked listing. Meanwhile, small shelters cannot afford GPU servers or paid LLM APIs that burn more cash than they raise.

**PawYield AI** is a purely digital, zero-server-cost fundraising system (standalone web app or embeddable PetFinder.my profile widget) that turns two classical ML models into concrete micro-sponsorships, photo coaching, and sponsor-pool optimization—running **100% in the user's browser at $0.00/month inference cost**.

---

### 2. Product Architecture & User Flows
1. **Pet Risk & Micro-Sponsor Planner (Model 1):** For any shelter pet profile (including fresh judge inputs), browser-side ML predicts `P(Long-Stay | AdoptionSpeed ≥ 3)` in under 2 milliseconds, shows transparent additive feature drivers, estimates remaining care days, and generates specific **Care Milestones** (e.g., *7 Days of Food — RM35*, *Vaccination & Deworming — RM45*, *Spay/Neuter Readiness — RM120*, *Urgent Vet Care — RM220*). Donors pick a tangible milestone and receive an instant client-side PNG **Digital Care Certificate** (100% digital, zero physical shipping). Full **English / Bahasa Melayu / 中文** switching serves Malaysia's multilingual donor base. The interface is keyboard-accessible, validates every input inline, and has a one-click demo reset.
2. **Photo Appeal & PawBoost Studio (Model 2):** Rescuers or pet owners upload any photo (never leaving the browser) or toggle the 12 PetFinder Pawpularity composition flags. A client-side HTML5 Canvas analyzer measures sharpness (Laplacian variance), brightness and center-edge contrast, estimates the Blur and Near flags, and leaves the other flags to the user. Model 2 then ranks **counterfactual photo fixes**. Pet owners can also unlock a shareable digital rescue card with a simulated RM10 pledge credited to the highest-priority pet in the portfolio.
3. **Sponsor Portfolio Optimizer (Local Brands & Vet Clinics):** Corporate or community sponsors enter a monthly matching budget (e.g., RM600–RM5,000) and a per-pet share cap (e.g., 40%). A constrained marginal-impact optimizer allocates matching funds to the highest-urgency uncovered care gaps, preventing sponsor pools from piling onto already-viral listings. Funding passes to the next urgent animal once a cap is reached, and any leftover is shown as unallocated. The full shelter action plan exports as CSV or JSON.

---

### 3. Who Pays, How Money Reaches Shelters, and Simulated Hooks
- **Payers:** (a) Individual animal lovers funding RM15–RM220 care milestones; (b) pet owners paying RM10 for PawBoost shareable digital cards; (c) local pet-food brands, vet clinics, and community groups funding monthly matching pools.
- **Payout Routing:** In production, verified PetFinder.my shelter/rescuer accounts connect directly via Malaysia **FPX / DuitNow QR / Stripe MY** split payouts so funds flow directly to verified shelter bank accounts with milestone caps (no unverified personal links).
- **Simulated Hooks in Demo:** All payment checkouts (FPX, DuitNow QR, Stripe Card) and shelter profiles in the live demo are clearly labeled **simulated sandbox hooks** so judges can test end-to-end flows with zero real charges and zero scraping of live PetFinder.my.

---

### 4. Practical Bot & Abuse Safeguards
Every pledge passes through **PawYield's Integrity Guard** before recording or certificate generation:
- **Verified-Shelter-Only Payout Lock:** Unverified shelter IDs are hard-blocked (risk +80).
- **Velocity & Duplicate Fingerprinting:** Blocks >3 pledges per 60 seconds and flags duplicate `(petId, milestoneId, amount)` bursts.
- **Behavioral & Honeypot Checks:** Hidden honeypot field (+90 risk) and sub-800ms scripted-submission timing trap (+45 risk).
- **Per-Pet Sponsor Cap:** Limits how much of a sponsor pool one profile can receive.
- **Limitation:** In this static prototype these checks run in the browser. A production deployment must enforce them on the server.

---

### 5. Data Science, 5-Fold Validation & Honest Error Analysis
Our Kaggle Notebook is built to train and export two compact ensembles on the official PetFinder.my starter datasets (`petfinder-adoption-prediction`, 14,993 rows; `petfinder-pawpularity-score`, 9,912 rows) with zero external scraping. The numbers below come from the local synthetic test data and must be replaced after the Kaggle run:

- **Model 1 — Long-Stay Risk (`AdoptionSpeed ≥ 3`):** 5-fold stratified CV comparing Dummy Majority, a 3-feature Age/Photo/Health Heuristic, L2-Regularized Logistic Regression (IRLS), and a depth-2 Compact GBDT (40 trees), blended 55/45. On the local synthetic schema-verification run:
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
- **Net Margin to Animals:** After estimated Malaysia payment gateway fees (~2% + RM1/tx ≈ RM62) and optional $0.50 ledger (~RM2.20), **~RM1,266 (95.2%)** reaches verified shelters. Even at 10× scale (10,000 MAU), infrastructure stays under $5/month while gross fundraising scales to ~RM13,300/month—built specifically for the **Budget Deployment Award**.


### 7. Links
- **Live demo (GitHub Pages):** https://sushant7631.github.io/pawyield-ai/
- **Public source code (GitHub, MIT):** https://github.com/sushant7631/pawyield-ai
- **Demo video (YouTube, ≤ 3 minutes):** [PLACEHOLDER — YouTube link]
- **Public Kaggle Notebook:** [PLACEHOLDER — notebook link]


---

## 2. YouTube Demo Video Script (Target: 2 min 40 sec — Strictly ≤ 3:00)

> **Why this matters:** Official rules state judges screen ALL entries on the demo video FIRST to shortlist the Top 100. Keep it crisp, show real live fresh inputs, zero fluff! Record only after the Kaggle-trained weights are deployed, because the script says Model 1 was trained on the official data.

| Time | Screen / Visual | Spoken Script |
| --- | --- | --- |
| **0:00–0:20** | Open PawYield AI live URL, point to the `$0.00 inference per 1,000 users` badge & language switcher (EN/BM/ZH) | "Hi, I'm Sushant, a retail planner from Sydney. Shelters on PetFinder.my don't just have an adoption problem—they have a funding allocation problem. Generic Donate buttons leave older and injured pets underfunded, and small shelters can't afford expensive AI APIs. Meet **PawYield AI**: a fundraising engine whose models run entirely in the browser." |
| **0:20–0:55** | Tab 1 (*Pet Risk & Micro-Sponsor*): Start on **Kopi** (66-month injured mixed dog, 1 photo), then change Age to 3 and Photos to 6 to show the live update; show the driver bars | "Model 1 is a Logistic + boosted-tree ensemble trained on PetFinder's 14,993 Adoption Prediction profiles, exported to a roughly 15 KB JSON file. Watch: when I change Kopi's age or photo count, the browser updates instantly at $0 cost—predicting Long-Stay Risk, explaining the drivers, and generating concrete care milestones." |
| **0:55–1:25** | Click **Sponsor RM 45** (FPX Sandbox) → show the accepted pledge → click **Test Bot/Abuse Guard** (shows blocked) → click **Download Care Certificate (PNG)** | "Donors sponsor a specific milestone via simulated FPX or DuitNow checkout and get an instant digital Care Certificate—no physical shipping. Our built-in Integrity Guard blocks bot bursts, honeypots, and unverified shelter IDs." |
| **1:25–1:55** | Tab 2 (*Photo Appeal & PawBoost*): Click **Test Blurry Sample**, then **Test Sharp Sample** (or upload a real photo); point to the ranked tips & click the RM10 PawBoost button | "In Tab 2, rescuers or pet owners drop in any photo—it never leaves the browser. Our Canvas analyzer estimates blur and framing, Model 2 ranks photo tips, and a simulated RM10 PawBoost pledge unlocks a shareable rescue card for the highest-priority pet." |
| **1:55–2:20** | Tab 3 (*Sponsor Portfolio Optimizer*): Show the RM600 budget & 40% cap, change the budget to 1000, then click **Download CSV** | "In Tab 3, local brands or vet clinics pledge a monthly matching pool. Our optimizer—inspired by retail inventory allocation—caps each pet's share so sponsor dollars reach overlooked seniors and medical cases, and the whole shelter action plan exports as CSV or JSON." |
| **2:20–2:40** | Tab 4 (*ML Validation & Economics*): Scroll the 5-fold CV tables, subgroup audit, and Operating Cost Calculator | "Everything is backed by our public Kaggle Notebook with 5-fold CV, calibration checks, and honest error analysis. At 1,000 monthly users, inference costs $0, and under our planning assumptions about 95% of raised funds reaches shelters. Thanks for watching!" |

### 2A. Shot-by-Shot Demo Recording Cue Sheet

**Before recording:** Kaggle-trained weights deployed (the yellow banner should say they were trained on the official Kaggle starter datasets) · browser at 1920×1080, 100% zoom, bookmarks bar hidden · notifications off · language English · click **Reset Demo** · have one pet photo you own ready.

| Shot | Time | Do this | Hold on | Reference |
| --- | --- | --- | --- | --- |
| 1 | 0:00–0:08 | Start on Tab 1 with the URL bar visible | Header and sandbox banner | `docs/demo-tab1-risk.png` |
| 2 | 0:08–0:20 | Switch language to Bahasa Melayu, then 中文, then back to English | Translated labels | — |
| 3 | 0:20–0:32 | Point to Kopi's risk, urgency tier and driver bars | Right-hand results card | `docs/demo-tab1-risk.png` |
| 4 | 0:32–0:45 | Change Age to 3, then Number of Photos to 6 | Risk and care gap updating | — |
| 5 | 0:45–0:55 | Type Age −5 to show the validation error, then click **Reset Demo** | Inline error message | — |
| 6 | 0:55–1:08 | Enter a donor name, click **Sponsor RM 45** | Green accepted message | — |
| 7 | 1:08–1:16 | Click **Test Bot/Abuse Guard** | Red blocked message | — |
| 8 | 1:16–1:25 | Click **Download Care Certificate (PNG)** and open it | Certificate image | — |
| 9 | 1:25–1:35 | Open Tab 2, click **Test Blurry Sample** | Ranked photo tips | `docs/demo-tab2-photo.png` |
| 10 | 1:35–1:45 | Click **Choose a photo** and upload your own pet photo; tick the flags that apply | Updated appeal score | — |
| 11 | 1:45–1:55 | Click **Pledge RM10 (Sandbox) & Download Card** | PawBoost confirmation | — |
| 12 | 1:55–2:10 | Open Tab 3, change budget from 600 to 1000 | Allocation table | `docs/demo-tab3-optimizer.png` |
| 13 | 2:10–2:20 | Click **Download CSV** and open the file | Milestone rows in the CSV | — |
| 14 | 2:20–2:32 | Open Tab 4, scroll the CV and subgroup tables | Highlighted blend rows | `docs/demo-tab4-economics.png` |
| 15 | 2:32–2:40 | Point to the economics calculator and close | Net to Animals figure | `docs/demo-tab4-economics.png` |

**Checks after recording:** total length ≤ 3:00 · no personal tabs, emails or notifications visible · audio clear · the spoken claims match the numbers on screen after retraining.

---

## 3. Unit Economics Summary (Per 1,000 Monthly Active Users)

| Line Item | Conservative Estimate (1,000 MAU) | Notes |
| --- | --- | --- |
| Browser ML Inference (Model 1 + Model 2) | **$0.00** | 14.6 KB `model-weights.json`, <2 ms/call in JS |
| Static Web Hosting (GitHub / Cloudflare Pages) | **$0.00** | Pure HTML/CSS/JS static bundle |
| Optional Serverless Pledge Ledger (Cloudflare D1/Worker) | **$0.50** (~RM2.20) | Free tier covers up to 100k req/day; $0.50 conservative buffer |
| Expected Micro-Sponsors (3.5% conversion) | **35 donors / mo** | Specific RM15–RM220 milestones + RM10 PawBoost cards |
| Gross Monthly Funds Raised (avg RM38 / $8.54) | **RM1,330 (~$299 USD)** | Plus optional RM500+ local sponsor matching pools |
| Est. Payment Gateway Fees (FPX/Stripe MY ~2% + RM1) | **RM62 (~$14 USD)** | Only incurred on completed donations |
| **Net Funds Reaching Verified Shelters** | **RM1,266 (~$285 USD) · 95.2%** | Scales linearly with near-zero infra growth |

---

## 4. Pre-Submission Checklist (Nothing Submitted Yet!)

- [x] Official Kaggle rules, deadline (28 Feb 2027 23:59 UTC = 1 Mar 2027 10:59 AM AEDT), and 100-point rubric verified.
- [x] End-to-end ML pipeline (`ml/train_and_export.py`) and Kaggle Notebook (`ml/kaggle_notebook.ipynb`) built and verified locally.
- [x] Kaggle run guide (`docs/kaggle-run-guide.md`), one-command weights refresh (`scripts/apply_kaggle_weights.mjs`), and publish script (`scripts/publish_github_pages.sh`, dry-run verified) prepared; notebook dry-run on PetFinder-shaped CSVs writes a `model-weights.json` that `app/inference.js` loads and scores.
- [x] Working 4-tab client-side web app (`app/`) built with fresh-input ML inference, photo Canvas analyzer, portfolio optimizer, bot/abuse guard, EN/BM/ZH switcher, and PNG certificate/card downloads.
- [x] All 29 automated tests passing (`node tests/run_tests.mjs`), including translation completeness, export/reset, adversarial inputs and headless Chrome desktop/mobile checks.
- [x] Local demo screenshots captured in `docs/` (re-capture after the Kaggle weights are swapped in).
- [x] ≤1,500-word Writeup drafted (1073 words) and ≤3-min demo script ready.
- [ ] **Sushant Action 1 (Kaggle Notebook Run):** Follow `docs/kaggle-run-guide.md`: upload `ml/kaggle_notebook.ipynb` to Kaggle, attach the official `petfinder-ai-fur-good` competition data, click **Run All**, confirm the metrics summary says OFFICIAL KAGGLE COMPETITION DATA, and download `/kaggle/working/model-weights.json`.
- [ ] **Sushant Action 2 (Update Weights & Writeup):** Run `node scripts/apply_kaggle_weights.mjs --dry-run ~/Downloads/model-weights.json`, then `node scripts/apply_kaggle_weights.mjs ~/Downloads/model-weights.json` (backs up the old weights, copies the new ones, runs tests, refreshes screenshots, rebuilds local `gh-pages`). Paste the printed Kaggle CV numbers into Section 5 of the Writeup, commit, and run `bash tests/build_gh_pages.sh` again so `gh-pages` includes the committed weights.
- [x] **Deploy Public Repo + Static Live Demo (done 28 Dec 2026):** `gh` is signed in as `sushant7631`, and the approved `bash scripts/publish_github_pages.sh --execute --confirm-push` created the public repo https://github.com/sushant7631/pawyield-ai, pushed `main` and `gh-pages`, and enabled GitHub Pages at https://sushant7631.github.io/pawyield-ai/ (HTTP 200 verified). No Kaggle CSVs are in the repo. After the real weights are committed, re-run the publish script. Keep the Pages site online through 30 April 2027+.
- [ ] **Sushant Action 4 (Media Gallery):** Use the refreshed `docs/` screenshots and the cover image `docs/kaggle-cover-1280x720.png`. A silent, captioned 2:40 walkthrough of the live site has been recorded with `node scripts/record_silent_demo` (saved outside the repo at `/workspace/petfinder-media/pawyield-demo-silent.mp4`); it is a rehearsal while the banner still says synthetic test data, so re-run it after the real weights are deployed. Sushant records the voiceover from `docs/narration-script-final.md`, then merge with `bash scripts/mux_demo_video.sh`. Upload to YouTube as **Unlisted** (Public is not required by the rules; see `docs/youtube-metadata.md`), only after Sushant approves.
- [ ] **Sushant Action 5 (Final Kaggle Writeup Submission):** Submit the Kaggle Writeup with attached Public Notebook, live demo URL, GitHub URL, and YouTube link before **Sunday 28 Feb 2027 (Sydney time)**.

---

## 5. Risks, Blockers & What Needs Sushant's Approval

### Current Blockers (Cannot Be Done Locally Without Sushant)
1. **Official Kaggle Competition Data Training:** The 3.52 GB `petfinder-ai-fur-good` dataset is hosted on Kaggle behind competition rule acceptance, so local verification used a clearly documented synthetic PetFinder-schema dataset. Running `ml/kaggle_notebook.ipynb` once on Kaggle produces the real weights, which then need to be copied into `app/model-weights.json`.
2. ~~**Public Hosting & GitHub Push**~~ — **Resolved 28 Dec 2026:** https://github.com/sushant7631/pawyield-ai is public and https://sushant7631.github.io/pawyield-ai/ is live. It still serves the synthetic-data weights until the Kaggle run is done.
3. **Final Kaggle Submission:** Needs Sushant's approval and Kaggle account.
4. **YouTube Walkthrough Video:** The silent captioned screen recording is prepared, but the narrated video still needs Sushant to record his own voiceover (`docs/narration-script-final.md`, about 2:30–2:40). His only existing recording is the Open Agentic “Dost Home Living” voice memo, which talks about a different project, so it cannot be reused. No synthetic or cloned voice will be used. Upload (Unlisted) needs Sushant's approval.

### Key Risks & Mitigations
- **Demo uptime through April 30, 2027+:** Static hosting on GitHub Pages or Cloudflare Pages eliminates server crashes, sleep modes, and surprise bills.
- **No-scraping & data-redistribution compliance:** Zero PetFinder.my live requests exist anywhere in the codebase, and `app/sample-pets.json` contains 100% fictional synthetic shelter records (no Kaggle CSV redistribution).
- **Model 2 (Pawpularity) low R²:** Handled honestly in both the UI and Writeup—used strictly for counterfactual photo coaching, never to down-rank animals.
- **Translations:** The Bahasa Melayu and Chinese text has not been reviewed by a native speaker.
