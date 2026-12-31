# PawYield AI — voiceover teleprompter (target 2:30, hard stop 3:00)

> **Superseded on 28 December 2026:** Sushant has already recorded the narration. See `docs/narration-script-final.md` for the recorded v2 version. This file is kept for reference only.

Matched to the 15-shot cue sheet in `submission-pack.md` section 2A. The cue sheet itself runs to 2:40. This teleprompter keeps the same 15 shots and the same actions, with spoken lines paced so a calm read lands at about **2:30**.

**Record only after the Kaggle-trained weights are in the app.** The yellow banner should say the weights were trained on the official Kaggle starter datasets. If the banner still says the weights were trained on synthetic test data, do not record this script.

Speak at about 140 words per minute, with a short pause at each shot change so the click lands before the next sentence. Do not add users, shelters, donations, or results that are not on screen. Payments in the demo are simulated sandbox pledges.

The read-through below is about 340 words. At 140 words per minute that is about 2 minutes 26 seconds of speech, plus brief pauses, for a finish near 2:30. If a take runs long, trim pauses rather than rushing the product claims. Stay under 3:00.

| Shot | Speak between | On screen | Say this |
| --- | --- | --- | --- |
| 1 | 0:00–0:08 | Tab 1, URL bar visible, header and sandbox banner | Hi, I'm Sushant, a retail planner from Sydney. This is PawYield AI, a shelter fundraising planner that runs in the browser. |
| 2 | 0:08–0:20 | Switch English → Bahasa Melayu → 中文 → English | Shelters on PetFinder.my have a funding problem, not only an adoption problem. Older and injured pets can stay longer, while a generic donate button does not say which animal needs help. The labels switch between English, Bahasa Melayu, and Chinese. |
| 3 | 0:20–0:32 | Kopi's risk, urgency tier, driver bars | Model 1 scores Kopi, an older injured mixed-breed dog with one photo. You see the long-stay risk, the urgency tier, the estimated care days, and the reasons behind the score. |
| 4 | 0:32–0:45 | Change Age to 3, then Number of Photos to 6 | Watch the browser. I change the age to three, then the photo count to six, and the risk and the care gap update straight away, with no server call. |
| 5 | 0:45–0:55 | Type Age −5, show the error, click Reset Demo | If I type an impossible age, the form rejects it on the spot. Reset Demo puts the example back. |
| 6 | 0:55–1:08 | Enter a donor name, click Sponsor RM 45 | A donor can sponsor one care milestone, such as vaccination and deworming. This checkout is a sandbox, so no money moves. |
| 7 | 1:08–1:16 | Click Test Bot/Abuse Guard | The Integrity Guard blocks a bot-style burst, so a flood of fake pledges does not get through. |
| 8 | 1:16–1:25 | Download Care Certificate (PNG) and open it | The donor can download a digital care certificate. It is a file, not a posted item, so nothing is saved. |
| 9 | 1:25–1:35 | Tab 2, Test Blurry Sample | In the photo tab, a blurry sample gets a short list of photo fixes, ranked, so a rescuer can see what to change. |
| 10 | 1:35–1:45 | Upload your own pet photo, tick the flags that apply | I can add my own photo. It stays in the browser. I tick the flags that apply, and the appeal score updates. |
| 11 | 1:45–1:55 | Pledge RM10 (Sandbox) & Download Card | A simulated ten-ringgit PawBoost pledge unlocks a shareable rescue card for the highest-priority pet. |
| 12 | 1:55–2:10 | Tab 3, change budget from 600 to 1000 | The portfolio optimizer splits a sponsor budget and caps each pet, so the money is not piled onto one animal. I change the budget from six hundred ringgit to one thousand, and the allocation updates. |
| 13 | 2:10–2:20 | Download CSV and open the file | The shelter action plan downloads as a CSV, with the milestone rows a shelter can actually use. |
| 14 | 2:20–2:32 | Tab 4, scroll the CV and subgroup tables | The validation tab shows the cross-validation and the subgroup checks from the public notebook, including the honest error notes. |
| 15 | 2:32–2:40 on the cue sheet; finish by 2:30 here | Point to the economics calculator, close on Net to Animals | At one thousand monthly users, the inference cost is zero. Thanks for watching. |

Shot 15 on the cue sheet is marked 2:32–2:40. Read it earlier, from about 2:21, so the whole voiceover finishes near 2:30.

## Read-through (teleprompter order)

1. Hi, I'm Sushant, a retail planner from Sydney. This is PawYield AI, a shelter fundraising planner that runs in the browser.
2. Shelters on PetFinder.my have a funding problem, not only an adoption problem. Older and injured pets can stay longer, while a generic donate button does not say which animal needs help. The labels switch between English, Bahasa Melayu, and Chinese.
3. Model 1 scores Kopi, an older injured mixed-breed dog with one photo. You see the long-stay risk, the urgency tier, the estimated care days, and the reasons behind the score.
4. Watch the browser. I change the age to three, then the photo count to six, and the risk and the care gap update straight away, with no server call.
5. If I type an impossible age, the form rejects it on the spot. Reset Demo puts the example back.
6. A donor can sponsor one care milestone, such as vaccination and deworming. This checkout is a sandbox, so no money moves.
7. The Integrity Guard blocks a bot-style burst, so a flood of fake pledges does not get through.
8. The donor can download a digital care certificate. It is a file, not a posted item, so nothing is saved.
9. In the photo tab, a blurry sample gets a short list of photo fixes, ranked, so a rescuer can see what to change.
10. I can add my own photo. It stays in the browser. I tick the flags that apply, and the appeal score updates.
11. A simulated ten-ringgit PawBoost pledge unlocks a shareable rescue card for the highest-priority pet.
12. The portfolio optimizer splits a sponsor budget and caps each pet, so the money is not piled onto one animal. I change the budget from six hundred ringgit to one thousand, and the allocation updates.
13. The shelter action plan downloads as a CSV, with the milestone rows a shelter can actually use.
14. The validation tab shows the cross-validation and the subgroup checks from the public notebook, including the honest error notes.
15. At one thousand monthly users, the inference cost is zero. Thanks for watching.

## After the voiceover

Merge your screen recording and your voice recording with:

```bash
bash scripts/mux_demo_video.sh path/to/screen-recording.mp4 path/to/voiceover.wav docs/pawyield-demo-voiceover.mp4
```

The script normalises the voice to −14 LUFS, keeps the full screen recording, and writes an MP4. It does not upload anything.
