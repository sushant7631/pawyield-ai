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

## Files to upload

| Item | File |
| --- | --- |
| Video | `/workspace/petfinder-media/narrated-demo/pawyield-narrated-demo-v2.mp4` (2:38.97, 1920×1080, 30 fps, H.264 + AAC) |
| Captions (English) | `/workspace/petfinder-media/narrated-demo/pawyield-narration-v2.srt` (copy in `docs/pawyield-demo-captions.srt`) |
| Thumbnail | `docs/youtube-thumbnail-1280x720.png` (1280×720) |

Upload the clean video and add the `.srt` as English subtitles in YouTube Studio. The burned-in copy `/workspace/petfinder-media/narrated-demo/pawyield-narrated-demo-v2-burned-in.mp4` is a preview.

This version still shows the synthetic-data banner. After the Kaggle weights are live, run `python3 scripts/rerecord_narrated_demo.py` and upload `/workspace/petfinder-media/narrated-demo-refresh/pawyield-narrated-demo.mp4` instead. The timing and chapters stay the same.

## Title

PawYield AI: Zero-Cost Shelter Fundraising Demo | PetFinder.my AI Fur Good

## Description

```
PawYield AI is a browser-only fundraising and micro-sponsorship planner for animal shelters, built for the PetFinder.my - AI Fur Good competition on Kaggle. Both machine learning models run in the browser, so inference costs $0.00 per 1,000 monthly users.

0:00 Overview and languages (English, Bahasa Melayu, 中文)
0:29 Model 1: long-stay risk and the reasons behind the score
0:44 Fresh inputs, input validation and Reset Demo
1:05 Sponsor a care milestone, Integrity Guard and digital certificate
1:32 Photo Appeal: ranked photo fixes and photo upload
1:50 PawBoost rescue card and Sponsor Portfolio Optimizer
2:15 CSV action plan, ML validation and operating cost

Live demo: https://sushant7631.github.io/pawyield-ai/
Source code (MIT): https://github.com/sushant7631/pawyield-ai
Public Kaggle Notebook: [PLACEHOLDER — add the public notebook link after the Kaggle run]

All shelter profiles are fictional and all payments are simulated sandbox examples. No data is scraped from PetFinder.my.
Model status: [PLACEHOLDER — replace after the Kaggle run with: "The models were trained and validated on the official Kaggle starter datasets." and the metrics printed by the notebook. The current version uses weights trained on documented synthetic test data.]
```

## Tags

PawYield AI, PetFinder.my, AI Fur Good, Kaggle, animal shelter fundraising, pet adoption, micro-sponsorship, machine learning, browser ML, zero cost AI, Malaysia, animal welfare

## Upload checklist (for Sushant, after approval)

- [x] Narration recorded by Sushant, polished and synced (v2)
- [x] Length 2:38.97, under 3:00
- [x] Captions checked against the audio (`pawyield-narration-qa-v2.md`)
- [x] Thumbnail ready
- [ ] Confirm the 1:30 caption "nothing is saved" (the script said "shipped")
- [ ] Real Kaggle weights deployed and the walkthrough re-recorded with `python3 scripts/rerecord_narrated_demo.py`
- [ ] Description placeholders replaced with the notebook link and the real Kaggle metrics
- [ ] Visibility set to **Unlisted**
