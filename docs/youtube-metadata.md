# PawYield AI — YouTube demo video metadata

**Checked:** Monday 28 December 2026 (Sydney, AEDT)
**Sources checked:**
- Competition overview: https://www.kaggle.com/competitions/petfinder-ai-fur-good/overview
- Official rules: https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules

Nothing has been uploaded to YouTube. Uploading needs Sushant's approval.

## What the official rules say about the demo video

| Question | What the official pages say |
| --- | --- |
| Is a demo video required? | **Yes.** Required Attachments: "Media Gallery - Include a cover image, product screenshots, and a YouTube walkthrough video of 3 minutes or less." Eligibility item 4: "Be submitted as a Kaggle Writeup (up to 1,500 words) before the deadline, including a demo video of 3 minutes or less and an estimate of hosting and inference costs per 1,000 users versus expected funds raised." |
| Length | **3 minutes or less.** Rubric, Writeup & Demo Video (10%): "paired with a straightforward demo video of 3 minutes or less. Flashy video editing earns no extra points." |
| Hosting | **YouTube.** "a YouTube walkthrough video of 3 minutes or less." |
| Visibility (Public vs Unlisted) | **Not stated.** Neither the overview nor the rules say the video must be Public. The word "public" is used for the Kaggle Notebook ("Attach a public Kaggle Notebook…") and the GitHub repository ("your public GitHub repository if system code lives outside the Kaggle Notebook"), not for the video. |
| Format / resolution | **Not stated**, apart from hosting on YouTube. |
| Voiceover, AI voice, narration | **Not stated.** No rule requires or bans a voiceover, and none mentions AI or synthetic voices. |
| Captions / subtitles | **Not stated.** |
| Disclosure (AI use, synthetic data, simulated payments) | **No video-specific disclosure rule is stated.** The Writeup must explain "which payment or sponsor hooks are simulated". The overview says models may use "external or synthetic data, or any mix of these, as long as your submission clearly shows how the data is used and how results are produced." |
| Reusing a recording made for another competition | **Not stated.** |
| Why the video matters | Judging Process: "Reviewers first screen all eligible entries on their demo videos, judging how clearly each one shows a working system, to shortlist the Top 100 for technical checks." |

## Visibility decision: **Unlisted**

Public is **not** mandatory for eligibility or winning under the official rules, so the video should be uploaded as **Unlisted**. Anyone with the link, including the judges, can watch an Unlisted video, and it can be attached to the Kaggle Writeup. Switch to Public only if the organizers later say Public is required.

## Title

PawYield AI: Zero-Cost Shelter Fundraising Demo | PetFinder.my AI Fur Good

## Description

```
PawYield AI is a zero-cost, browser-only fundraising and micro-sponsorship planner built for the PetFinder.my - AI Fur Good competition on Kaggle.

In this walkthrough:
0:00 PawYield AI overview and language switcher (English, Bahasa Melayu, 中文)
0:20 Model 1: long-stay risk for Kopi, with urgency tier, care days and score drivers
0:32 Live fresh inputs: change age and photo count, and the risk updates in the browser
0:45 Input validation and Reset Demo
0:55 Sponsor a care milestone (simulated FPX sandbox checkout)
1:08 Integrity Guard blocks a bot-style pledge burst
1:16 Download a digital care certificate
1:25 Photo Appeal & PawBoost: blurry sample, photo upload, composition flags
1:45 Simulated RM10 PawBoost pledge and shareable rescue card
1:55 Sponsor Portfolio Optimizer and CSV action plan export
2:20 ML validation: 5-fold cross-validation, subgroup audit and operating-cost calculator

Live demo: https://sushant7631.github.io/pawyield-ai/
Source code (MIT): https://github.com/sushant7631/pawyield-ai
Public Kaggle Notebook: [PLACEHOLDER — add the public notebook link after the Kaggle run]

Notes: All shelter profiles and payments in the demo are simulated sandbox examples. No data is scraped from PetFinder.my.
Model validation status: [PLACEHOLDER — after the Kaggle run, state that the models were trained and validated on the official Kaggle starter datasets, and quote only the metrics printed by the notebook. Until then the app uses weights from a documented synthetic test dataset.]
Measured Kaggle metrics: [PLACEHOLDER — Model 1 ROC-AUC / Brier / ECE] · [PLACEHOLDER — Model 2 RMSE / MAE / R²]
```

## Tags

PawYield AI, PetFinder.my, AI Fur Good, Kaggle, animal shelter fundraising, pet adoption, micro-sponsorship, machine learning, browser ML, zero cost AI, Malaysia, animal welfare

## Upload checklist (for Sushant, after approval)

- [ ] Real Kaggle weights deployed, and the silent walkthrough re-recorded with `node scripts/record_silent_demo`
- [ ] Voiceover recorded by Sushant from `docs/narration-script-final.md` and merged with `bash scripts/mux_demo_video.sh`
- [ ] Final length ≤ 3:00, captions checked against the audio
- [ ] Visibility set to **Unlisted**
- [ ] Description placeholders replaced with the notebook link and the real Kaggle metrics
