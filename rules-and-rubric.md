# PetFinder.my - AI Fur Good (Kaggle 2027) — Verified Official Rules & Rubric

**Verified on:** Sunday, 27 December 2026; re-checked Monday, 28 December 2026 (Australia/Sydney, AEDT UTC+11)  
**Official Competition URL:** https://www.kaggle.com/competitions/petfinder-ai-fur-good  
**Official Rules URL:** https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules  
**Official Data URL:** https://www.kaggle.com/competitions/petfinder-ai-fur-good/data  

---

## 1. Verified Timeline (Converted to Australia/Sydney AEDT, UTC+11)

| Milestone | Official UTC Time | Sydney Time (AEDT, UTC+11) |
| --- | --- | --- |
| Competition Start | 15 December 2026 | 15 December 2026 (already open; pre-building permitted) |
| Entry & Team Merger Deadline | Not listed on the official Overview timeline (checked 28 Dec 2026). A 21 February 2027 date was reported on secondary trackers; treat it as unconfirmed | Monday 22 February 2027, 10:59 AM AEDT, if that date applies |
| **Final Submission Deadline** | **28 February 2027, 11:59 PM UTC** | **Monday 1 March 2027, 10:59 AM AEDT** |
| **Recommended Safe Submit Target** | — | **Sunday 28 February 2027, 6:00 PM AEDT** |
| Anticipated Winners Announcement | 30 April 2027 (subject to submission volume) | 30 April 2027 (Sydney time, AEST UTC+10) |

> **Important:** Live demo links must stay online **throughout judging** (at least through 30 April 2027 and any extended judging period).

---

## 2. Prize Pool & Tracks ($50,000 USD Total)

Teams are eligible for **both a Main Track award and a Category Award**.

- **Main Track ($35,000):**
  - 1st Place: $20,000
  - 2nd Place: $10,000
  - 3rd Place: $5,000
- **Category Awards ($15,000):**
  - **Budget Deployment Award ($5,000):** Highest-scoring overall digital fundraising system with near-zero inference and hosting cost (classical ML, browser ONNX/WebGPU, or static hosting) that PetFinder.my, shelters, or individual rescuers can run affordably without sacrificing overall quality. *(Primary target for PawYield AI)*
  - **Community Engagement Award ($5,000):** Best data-backed system turning verified community engagement, everyday actions, or creator content into funding, including bot or abuse filtering.
  - **Premium Feature Award ($5,000):** Best digital tool or premium feature that pet owners willingly pay or donate a few dollars to use.

---

## 3. Eligibility & Hard Disqualification Rules

1. **Account & Age:** Registered Kaggle account, 18+ (or age of majority), not in sanctioned jurisdictions. Max team size: 5. One Writeup submission per team (can be unsubmitted, edited, and resubmitted until deadline; unsubmitted drafts are not judged).
2. **Working Digital Fundraising System Required:** Must be a standalone website/mobile app OR an add-on component/plugin/service that integrates into PetFinder.my, testable by judges on **fresh inputs**.
3. **Real ML / Data Science Required:** Must attach a **public Kaggle Notebook** under `Project Files` that runs end-to-end and contains the data analysis or model behind the system. Apps with no ML/DS behind them are ineligible.
4. **Purely Digital Fundraising Only:** No physical merchandise, warehousing, or delivery logistics.
5. **STRICT NO-SCRAPING RULE:** Never scrape, crawl, or send automated requests to the live PetFinder.my website, app, or production endpoints, and never copy live listing data. Violation = **disqualification**.
6. **Competition Data Security (Rules Section 4b):** Do **not** redistribute Kaggle Competition Data files in public GitHub repos. Read Kaggle starter CSVs inside Kaggle Notebooks from `/kaggle/input/` only; use clearly documented synthetic data for standalone public repos/demos.
7. **Winners' Open-Source License (Rules Section 5a):** Winning submissions and source code (both ML and web/app code) must be licensed under an OSI-approved open-source license (**MIT** or **Apache 2.0** for code; **CC BY 4.0** for written documentation) without restricting commercial or nonprofit use.
8. **No Secrets in Public Artifacts:** Attached notebooks and writeups become public after the deadline. Never include API keys, passwords, or credentials.

---

## 4. Required Deliverables

1. **Kaggle Writeup (≤ 1,500 words):** Must explain who pays, how money reaches PetFinder.my/shelters/rescuers, which payment/sponsor hooks are simulated, how the model was validated in the Notebook, and estimated monthly hosting + inference cost per 1,000 active users vs expected funds raised.
2. **Media Gallery:** Cover image, product screenshots, and a **YouTube walkthrough video of ≤ 3 minutes**. No visibility is specified, so Unlisted is planned. *(Note: Judges screen all eligible entries on the demo video FIRST to shortlist the Top 100 for technical checks!)*
3. **Public Kaggle Notebook:** Reproducible end-to-end ML/DS notebook attached under `Project Files`.
4. **Public Project Link:** Live working URL kept online through judging + public GitHub repository URL for app code outside the notebook.

---

## 5. Official 100-Point Scoring Rubric

Each category is graded **0–4** and scaled to its weight (`grade / 4 × weight`).

| Category | Weight | What Judges Look For | PawYield AI Strategy |
| --- | --- | --- | --- |
| **Data Science & Modeling** | **30%** | Real ML solving a core product problem; sound 5-fold CV, sensible baselines, honest error/subgroup analysis. | Two classical ensembles (Logistic+GBDT for Long-Stay Risk; Ridge+GBDT for Photo Appeal), 5-fold CV vs Dummy & Heuristic baselines, calibration ECE, subgroup fairness audit, transparent additive drivers. |
| **Impact & Viability** | **30%** | Realistic path from user activity to funding, compelling reason to pay, practical bot/abuse safeguards. | Specific Care Milestones (from RM15) (replacing generic "Donate"), digital certificates, constrained Sponsor Portfolio Optimizer (prevents viral over-funding), multi-signal Pledge Integrity Guard + verified-shelter-only routing. |
| **Functionality & UX** | **20%** | Works reliably on fresh inputs, intuitive UX, clean connection to Notebook model, handles edge cases. | 4-tab static web app with live fresh-input scoring (<2 ms), client-side photo Canvas analyzer, EN/BM/ZH Malaysia language switcher, downloadable PNG certificates & appeal cards, 29 passing automated tests. |
| **Operating Cost & Margin** | **10%** | Affordable hosting & inference per 1,000 MAU vs funds raised; classical/client-side inference scores highest. | **~15 KB** exported JSON weights running 100% in browser = **$0.00/1,000 MAU inference** + **$0/mo static hosting** (GitHub/Cloudflare Pages) → >95% net funds to shelters. |
| **Writeup & Demo Video** | **10%** | Clear problem, method, costs, validation, limitations + straightforward ≤3-min demo video. | 1142-word Writeup + narrated 2:39 live-input walkthrough for YouTube. |

**Judging Panel (from official Overview):** Andy Koh (Founder & CEO, PetFinder.my), Martyna Plomecka (Research Scientist, Google DeepMind), Kelvin Cheah (GM, SPCA Selangor), TP Lim (Jane Goodall's Roots & Shoots Malaysia), Benjamin Minixhofer (PetFinder.my AI Task Force).

## 6. Re-check on 28 December 2026

The Overview, Rules and Data pages were fetched again. The deadline, required attachments, eligibility conditions, rubric weights and prizes are unchanged. The Data page confirms that the starter datasets are optional, that external or documented synthetic data may be used, and that live payment processing is not required. Competition Data is for non-commercial use and must not be redistributed. Entry is free ("NO PURCHASE REQUIRED TO ENTER OR WIN").
