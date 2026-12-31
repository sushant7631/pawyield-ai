# PawYield AI — final narration (recorded by Sushant)

**Status (28 December 2026):** Sushant recorded this narration in his own voice. It has been polished and synced to the walkthrough as the v2 video. No text-to-speech, AI voice or cloned voice is used.

- Video: `/workspace/petfinder-media/narrated-demo/pawyield-narrated-demo-v2.mp4` (2:38.97, 1920×1080, 30 fps, selectable English captions)
- Burned-in preview: `/workspace/petfinder-media/narrated-demo/pawyield-narrated-demo-v2-burned-in.mp4`
- Audio: `/workspace/petfinder-media/narrated-demo/pawyield-narration-polished.m4a`
- Captions: `docs/pawyield-demo-captions.srt` (same as `/workspace/petfinder-media/narrated-demo/pawyield-narration-v2.srt`)
- QA: `/workspace/petfinder-media/narrated-demo/pawyield-narration-qa-v2.md`

> The current video still shows the banner "Prototype notice: current model weights were trained on synthetic test data, not the official Kaggle datasets." The narration quotes no model numbers, so the same audio can be reused after the Kaggle weights are deployed.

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

## Open item

- Scene 8, about 1:30: the caption says "nothing is saved", where the script said "nothing is shipped". Sushant confirmed "saved" on 30 Dec 2026, so keep it.

## After the Kaggle weights are live

Re-record the picture and re-apply this same timing, audio and captions with one command:

```bash
python3 scripts/rerecord_narrated_demo.py
```

Output goes to `/workspace/petfinder-media/narrated-demo-refresh/`. Check `qa.md` there and watch the video once. Nothing is uploaded.
