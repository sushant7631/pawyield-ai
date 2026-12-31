# PawYield AI — YouTube demo video metadata

**Checked:** Monday 28 December 2026 (Sydney, AEDT); draft updated Thursday 31 December 2026 (Sydney, AEDT) after the official Kaggle weights went live
**Sources checked:**
- Competition overview: https://www.kaggle.com/competitions/petfinder-ai-fur-good/overview
- Official rules: https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules

**DRAFT ONLY.** Nothing has been uploaded to YouTube. Uploading needs Sushant's separate approval.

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

## Files to upload

| Item | File |
| --- | --- |
| Video | `/workspace/petfinder-media/narrated-demo/pawyield-narrated-demo-v3.mp4` (2:38.97, 1920×1080, 30 fps, H.264 + AAC) |
| Captions (English) | `/workspace/petfinder-media/narrated-demo/pawyield-narration-v3.srt` (same text as v2) |
| Thumbnail | `docs/youtube-thumbnail-1280x720.png` (1280×720) |

Upload the clean video and add the `.srt` as English subtitles in YouTube Studio. The burned-in copy `/workspace/petfinder-media/narrated-demo/pawyield-narrated-demo-v3-burned-in.mp4` is a preview.

v3 was re-recorded on 31 December 2026 against the live site with the official Kaggle weights. It shows the official-data banner and the Model 2 baseline-level note, and no longer shows the old synthetic-weights notice. The voice track is the same one used in v2, copied unchanged (see `/workspace/petfinder-media/narrated-demo/pawyield-narration-qa-v3.md`). The timing and chapters are the same as v2.

## Title

PawYield AI: Zero-Cost Shelter Fundraising Demo | PetFinder.my AI Fur Good

## Description

```
PawYield AI is a browser-only fundraising and micro-sponsorship planner for animal shelters, built for the PetFinder.my - AI Fur Good competition on Kaggle. Both machine learning models run in the browser, so inference costs $0.00 per 1,000 monthly users.

0:00 Overview and languages (English, Bahasa Melayu, 中文)
0:29 Model 1: long-stay risk and the reasons behind the score
0:44 Fresh inputs, input validation and Reset Demo
1:05 Sponsor a care milestone, Integrity Guard and digital certificate
1:32 Photo Appeal: photo checklist and photo upload
1:50 PawBoost rescue card and Sponsor Portfolio Optimizer
2:15 CSV action plan, ML validation and operating cost

Live demo: https://sushant7631.github.io/pawyield-ai/
Source code (MIT): https://github.com/sushant7631/pawyield-ai
Disclosures and limitations: https://github.com/sushant7631/pawyield-ai/blob/main/docs/disclosures.md
Kaggle Notebook: [PLACEHOLDER — link will be added after Sushant approves making the notebook public]

Model status: the demo uses weights trained and validated on the official Kaggle competition data, inside Kaggle.
- Model 1 (long-stay risk): 5-fold CV ROC-AUC 0.6627, Brier 0.2302, calibration error ECE 0.0180. A scikit-learn HistGBDT benchmark reached ROC-AUC 0.677 but is not used in the browser demo.
- Model 2 (photo appeal) is baseline-level: on the official data its best result was RMSE 20.56 vs 20.59 for simply guessing the average (R² 0.003). It is shown only as a photo checklist and is not used to rank or down-rank any animal.
Accuracy is modest, and people make the final decisions.

All shelter profiles and sample pets in the demo are fictional, and all payments, pledges and sponsorships are simulated sandbox examples. No real money moves, and no data is scraped from PetFinder.my.

AI and voice disclosure: the code, tests and documentation were developed with the help of AI coding tools and reviewed by me. The narration is my own recorded voice; no voice cloning, synthetic voice or altered wording was used.
```

## Tags

PawYield AI, PetFinder.my, AI Fur Good, Kaggle, animal shelter fundraising, pet adoption, micro-sponsorship, machine learning, browser ML, zero cost AI, Malaysia, animal welfare

## Upload checklist (for Sushant, after approval)

- [x] Narration recorded by Sushant, polished and synced (v2); v3 reuses the same voice track unchanged
- [x] Length 2:38.97, under 3:00
- [x] Captions checked against the audio (`pawyield-narration-qa-v2.md`)
- [x] Thumbnail ready
- [x] 1:30 caption "nothing is saved" confirmed by Sushant on 30 Dec 2026
- [x] Real Kaggle weights deployed and the walkthrough re-recorded as v3 (31 Dec 2026)
- [x] Description draft filled in with the real Kaggle metrics and disclosures
- [ ] Kaggle Notebook link added after Sushant approves making the notebook public
- [ ] Sushant reviews this draft
- [ ] Visibility set to **Unlisted**
