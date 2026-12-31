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
The v1 Kaggle Notebook trains and exports both models on the competition starter datasets (Adoption Prediction, 14,993 rows; Pawpularity, 9,912 rows). Its results are shown first below. Model 1 validation: 5-fold rescuer-disjoint CV grouped by RescuerID (seed 42). Model 2 validation: 5-fold shuffled row CV (seed 43). The notebook also shows 95% bootstrap intervals, calibration and lift charts, and a scikit-learn benchmark on the same folds.

**Model 1 — Long-Stay Risk (`AdoptionSpeed ≥ 3`)**, 55% logistic regression + 45% compact GBDT:

| Model | ROC-AUC | Brier | ECE | Top-10% lift |
| --- | --- | --- | --- | --- |
| Dummy majority | 0.482 | 0.250 | 0.018 | 0.97x |
| Age/photo/health heuristic | 0.611 | 0.249 | 0.085 | 1.21x |
| Logistic regression | 0.654 | 0.232 | 0.018 | 1.46x |
| Compact GBDT | 0.659 | 0.231 | 0.028 | 1.49x |
| **PawYield blend** | 0.663 | 0.230 | 0.018 | 1.49x |

Against the heuristic, ROC-AUC moves from 0.611 to 0.663; the blend and Compact GBDT alone scored about the same. Ordinal QWK on AdoptionSpeed 0–4 is 0.310.

**Model 2 — Photo Appeal (`Pawpularity 1–100`)**, 60% ridge + 40% compact GBDT:

| Model | RMSE | MAE | R² |
| --- | --- | --- | --- |
| Mean baseline | 20.59 | 15.43 | 0.000 |
| Ridge | 20.60 | 15.43 | -0.001 |
| Compact GBDT | 20.59 | 15.42 | 0.000 |
| **PawYield blend** | 20.59 | 15.42 | 0.000 |


- **Error and fairness audit:** 6 subgroups were checked. The largest calibration gap is listings with no photo (predicted 67.2%, actual 72.4%). The weakest ranking is listings with no photo (ROC-AUC 0.584).
- **Limitations & Disclosures:** Care costs and expected care days are planning assumptions, not model outputs. Model 1's ROC-AUC (0.6627; `scikit-learn` HistGBDT benchmark 0.6764) is modest and intended only for fundraising prioritization with humans in the loop. **Model 2 does not beat the mean baseline** (RMSE 20.5932 vs dummy 20.5943, R² −0.0002) using binary flags alone; it is disclosed as a baseline-level composition checklist only and is never used to rank or down-rank any animal. Full AI, data, bias, and verification disclosures: [`docs/disclosures.md`](docs/disclosures.md).
- **Exact parity:** Both models export to one 15 KB `model-weights.json`, and automated tests confirm the browser matches Python.

**v2 check on official Kaggle data.** The v2 notebook was run privately on 31 December 2026 (CPU, Internet off, about 11 minutes, $0, no saved version), using the same 14,993 adoption rows and 9,912 Pawpularity rows.
- **Model 1 (5-fold rescuer-disjoint ROC-AUC):** dummy 0.4946; logistic regression 0.6576; blend 0.661; tuned compact blend 0.6686; HistGBDT **0.677** (Brier 0.2265, ECE 0.0123). HistGBDT is a benchmark only and is **not exported to the browser**. The browser demo stays on the v1 official weights (ROC-AUC **0.6627**).
- **Model 2 (RMSE):** average baseline 20.5943; blend 20.592; simple CPU image features plus photo tags with ridge **20.5572** (R² 0.0033); the same features with HistGBDT 20.6108. Image features were extracted for 9,912/9,912 images.
- **Photo model conclusion:** Even lightweight CPU image features did not meaningfully beat the average baseline. The automatic check returned beats_baseline=False (baseline_level_not_used_for_ranking), so the photo model stays **baseline-level and is not used for ranking**. A pretrained image model on a GPU is a possible future step that was not taken, to stay zero-cost. Aggregate results: [v2 report](../ml/validation-report-v2.json); [screenshot](evidence/kaggle-v2-output.png).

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
