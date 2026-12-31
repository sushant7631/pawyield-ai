## PawYield AI: Zero-Cost Smart Fundraising & Micro-Sponsorship Engine for PetFinder.my

### 1. The Problem
Older or medically fragile shelter animals can take longer to find homes while food and veterinary costs continue. A generic "Donate Now" button gives donors little guidance on which animal needs help or what a small donation covers. Small shelters and individual rescuers also need tools that cost almost nothing to run.

**PawYield AI** is a purely digital fundraising web app, built by a retail planner, that turns classical machine learning into micro-sponsorships, photo coaching and sponsor-budget plans. It runs entirely in the browser.

### 2. Product and User Flows
1. **Pet Risk & Micro-Sponsor Planner (Model 1):** Judges can enter any pet profile. The browser estimates the probability that it will remain unadopted for an extended period (AdoptionSpeed ≥ 3), shows the logistic component's feature drivers, and suggests **Care Milestones**, such as food (from RM15), vaccination and deworming (RM45 per pet), spay/neuter readiness (RM80–RM120 per pet) and urgent vet care (RM220). Donors can download a digital PNG **Care Certificate**. The keyboard-accessible interface supports English, Bahasa Melayu and 中文, validates inputs and has a one-click demo reset.
2. **Photo Appeal & PawBoost Studio (Model 2):** Users upload a photo, which stays in the browser, or select the 12 Pawpularity composition flags. A simple image analyzer estimates blur and closeness. The tab is disclosed as a baseline-level photo checklist. A simulated RM10 pledge unlocks a shareable digital rescue card.
3. **Sponsor Portfolio Optimizer:** A sponsor enters a monthly budget and a per-pet cap (for example, 40%). PawYield allocates the budget to urgent uncovered care gaps, within those caps, reports any unallocated amount and exports the shelter action plan as CSV or JSON.

### 3. Who Pays, How Money Reaches Shelters, and Simulated Hooks
- **Payers:** (a) individual animal lovers funding a specific care milestone; (b) pet owners pledging RM10 to unlock a PawBoost rescue card, credited to the highest-priority pet; (c) local pet brands, vet clinics and community groups funding monthly matching pools.
- **Proposed money flow:** In a future production version, donors and sponsors would pay through Malaysia's FPX or DuitNow QR, or Stripe, and a payment provider would send the funds to verified shelter and rescuer accounts, after payment processing fees. PetFinder.my could host the site or embed the component. This payment routing and any PetFinder.my integration are **not live**.
- **Simulated hooks:** Every payment checkout (FPX, DuitNow QR and Card), the PawBoost pledge, and all sponsor matching pools in the demo are **simulated**. No real money is charged or transferred, and no payment provider is connected.

### 4. Data Use
Both models were trained only on the official competition starter datasets, inside Kaggle on a CPU with Internet off: Adoption Prediction (14,993 listings) and Pawpularity (9,912 photo records). Only aggregate metrics and fitted model weights are published; no competition CSVs or photos are redistributed.

The live demo's pet and shelter profiles, including their existing funding amounts, are **synthetic examples**. They were not used to train the official models and are not the source of the results below. Synthetic data is also used for automated tests and for notebook runs outside Kaggle. No live PetFinder.my data was scraped.

### 5. Bot and Abuse Safeguards
The demo blocks pledges to unverified shelters, scores bursts of pledges, duplicate pledges, a hidden honeypot field and submissions made in under 800 ms, and blocks a pledge at a risk score of 50 or more. Sponsor caps limit concentration on one pet. These checks currently run in the browser; production would need server-side enforcement and shelter verification.

### 6. Validation and Error Analysis
The submitted notebook contains both the **v2 experiments** and, in its final section, the original **v1 training code that produced the live demo weights**. On Kaggle it runs top to bottom on CPU without Internet.

Model 1 validation uses 5-fold cross-validation grouped by RescuerID, so no rescuer appears in both training and validation. Scaling is fitted on each training fold. Model 2 uses 5-fold shuffled row cross-validation.

**Live demo models (v1).** Model 1 is a blend of 55% logistic regression and 45% compact gradient-boosted trees.

| Model 1 (v1) | ROC-AUC |
| --- | --- |
| Dummy baseline | 0.4822 |
| Age/photo/health heuristic | 0.6112 |
| Logistic regression | 0.6541 |
| Compact gradient-boosted trees | 0.6590 |
| **Live demo blend** | **0.6627** |
| scikit-learn HistGBDT benchmark | 0.6764 |

The live blend has Brier score 0.2302, calibration error ECE 0.0180 and top-decile lift 1.493×. Its accuracy is **modest**: it is only a prioritization aid for shelter staff. Across six overlapping subgroups, listings with no photo (341) had the weakest ranking (ROC-AUC 0.5844) and were under-predicted (67.2% predicted vs 72.4% actual). Historical adoption data may reflect breed, age and other biases.

The live Model 2 (60% ridge regression, 40% compact boosted trees) uses the 12 photo flags. Its RMSE is **20.5932** (R² −0.0002), versus **20.5943** for predicting the average.

**v2 check on official Kaggle data.** Run privately on 31 December 2026 (CPU, Internet off, about 11 minutes), v2 tested a different Model 1 feature set.

| Model 1 (v2) | ROC-AUC |
| --- | --- |
| Dummy baseline | 0.4946 |
| Logistic regression | 0.6576 |
| 55% logistic / 45% boosted trees | 0.661 |
| Tuned compact blend | 0.6686 |
| scikit-learn HistGBDT benchmark | **0.677** |

HistGBDT was the best v2 model (Brier 0.2265, ECE 0.0123). It is a benchmark only and has **not been exported to the browser**; the live demo keeps the v1 weights.

For v2 Model 2, the mean baseline RMSE was 20.5943 and the flag-only blend was 20.592. Adding simple CPU image features, extracted for all 9,912 images, gave RMSE **20.5572** (R² **0.0033**) with ridge regression and 20.6108 with HistGBDT. This is not a meaningful improvement, so Model 2 remains at baseline level (baseline_level_not_used_for_ranking) and is **never used to rank, hide or down-rank animals**. A pretrained image model on a GPU is a possible future step that was not taken.

Care costs and estimated care days are planning assumptions, not model predictions. Staff make the final decisions; PawYield must not be used for welfare, intake or euthanasia decisions.

### 7. Operating Cost and Expected Funds (per 1,000 Monthly Active Users)
- **Hosting and inference:** The demo costs **$0.00** on GitHub Pages, with $0.00 inference cost because both models run in the browser. No paid API or LLM is used. For production, we allow an estimated **$0.50** for a small server-side pledge ledger, where checks would be enforced.
- **Expected funds (planning assumption, not measured):** 3.5% conversion means 35 donors × RM38 average ≈ **RM1,330 (about US$299)** per month. Sponsor matching funds and extra PawBoost pledges are not included.
- **Net estimate:** Payment fees of about 2% + RM1 per transaction total roughly RM62. After fees and the ledger, about **RM1,266 (95.2%)** would remain for shelters.
- **Lower scenario:** At 1% conversion, 10 donors × RM38 = RM380. Fees would be about RM17.60, leaving about RM360 after the ledger estimate.

There has been no shelter pilot or real-money trial yet. A first pilot should measure conversion and donation amounts before relying on these estimates.

### 8. Links
- **Live demo:** https://sushant7631.github.io/pawyield-ai/
- **Source code (MIT):** https://github.com/sushant7631/pawyield-ai
- **Demo video (YouTube, 2:39):** [PLACEHOLDER — YouTube link]
- **Public Kaggle Notebook:** [PLACEHOLDER — notebook link]
- **Aggregate results:** [v2 report](https://github.com/sushant7631/pawyield-ai/blob/main/ml/validation-report-v2.json); [disclosures and limitations](https://github.com/sushant7631/pawyield-ai/blob/main/docs/disclosures.md)

Code is MIT-licensed; written documentation is CC BY 4.0. AI coding tools assisted with development and documentation.
