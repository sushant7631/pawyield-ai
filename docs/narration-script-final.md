# PawYield AI — final narration script (voiceover to be recorded by Sushant)

Target length: about 2:30–2:40. Hard limit: 3:00. The silent walkthrough `/workspace/petfinder-media/pawyield-demo-silent.mp4` is 2:40 and follows the same 15 shots and timings.
Pace: about 140 words per minute, with a short pause at each shot change.

> **Record only after the real Kaggle-trained weights are deployed.** Right now the yellow banner on the live site says: "Prototype notice: current model weights were trained on synthetic test data, not the official Kaggle datasets." The script below does not claim the models were trained on official data, but Tab 4 currently shows "Source: synthetic test data", so the final take should be recorded against the re-deployed app.

> **Voice:** Sushant records this himself in his own voice. Do not use text-to-speech, AI voice, or a cloned voice. The only existing recording of Sushant's voice on this computer is the Open Agentic "Dost Home Living" voice memo (`/workspace/oaw/sushant-voiceover.m4a`, 72 seconds), which describes a different project, so it cannot be reused here.

Lines marked **[weights]** describe screens whose numbers or banner text change after the Kaggle weights are swapped in. Check them against the screen before recording.

| Shot | Time | On screen | Say this |
| --- | --- | --- | --- |
| 1 | 0:00–0:08 | Tab 1, address bar shows the live URL, header and sandbox banner | Hi, I'm Sushant, a retail planner from Sydney. This is PawYield AI, a shelter fundraising planner that runs in the browser. |
| 2 | 0:08–0:20 | Language: English → Bahasa Melayu → 中文 → English | Shelters on PetFinder.my have a funding problem, not only an adoption problem. Older and injured pets can stay longer, while a generic donate button doesn't say which animal needs help. The labels switch between English, Bahasa Melayu and Chinese. |
| 3 | 0:20–0:32 | Kopi's risk, urgency tier, driver bars | Model 1 scores Kopi, an older injured mixed-breed dog with one photo. You see the long-stay risk, the urgency tier, the estimated care days and the reasons behind the score. |
| 4 | 0:32–0:45 | Age → 3, Number of Photos → 6 | Watch the browser. I change Kopi's age to three, then the photo count to six. The risk and the care gap update straight away, with no server call. |
| 5 | 0:45–0:55 | Age −5 shows "Enter a value from 0 to 240.", then Reset Demo | If I type an impossible age, the form rejects it on the spot. Reset Demo puts the example back. |
| 6 | 0:55–1:08 | Donor name "Demo Donor", Sponsor RM 45, sandbox accepted message | A donor can sponsor one care milestone, such as vaccination and deworming. This checkout is a sandbox, so no money moves. |
| 7 | 1:08–1:16 | Test Bot/Abuse Guard, blocked message | The Integrity Guard blocks a bot-style burst, so a flood of fake pledges doesn't get through. |
| 8 | 1:16–1:25 | Download Care Certificate (PNG), opened | The donor can download a digital care certificate. It's a file, not a posted item, so nothing is shipped. |
| 9 | 1:25–1:35 | Tab 2, Test Blurry Sample, ranked photo tips | In the photo tab, a blurry sample gets a short list of photo fixes, ranked, so a rescuer can see what to change. |
| 10 | 1:35–1:45 | Upload a photo, tick "Subject Focus", appeal score updates (49.9 → 52.7 on the current weights) **[weights]** | I can add my own photo. It stays in the browser. I tick the flags that apply, and the appeal score updates. |
| 11 | 1:45–1:55 | Pledge RM10 (Sandbox) & Download Card, card opened | A simulated ten-ringgit PawBoost pledge unlocks a shareable rescue card for the highest-priority pet. |
| 12 | 1:55–2:10 | Tab 3, budget 600 → 1000, allocation table | The portfolio optimizer splits a sponsor budget and caps each pet, so the money isn't piled onto one animal. I change the budget from six hundred ringgit to one thousand, and the allocation updates. |
| 13 | 2:10–2:20 | Download CSV, opened | The shelter action plan downloads as a CSV, with the milestone rows a shelter can actually use. |
| 14 | 2:20–2:32 | Tab 4, 5-fold CV and subgroup tables **[weights]** | The validation tab shows the cross-validation and the subgroup checks from the public notebook, including the honest error notes. |
| 15 | 2:32–2:40 | Operating cost calculator: ML inference cost $0.00, Net to Animals 95.2% | At one thousand monthly users, the inference cost is zero. Thanks for watching. |

Notes:
- Shot 14 says "from the public notebook". Only say this once the Kaggle notebook is public. If it is not public yet, say instead: "The validation tab shows the cross-validation and the subgroup checks, including the honest error notes."
- Do not read out any validation numbers unless they are the ones printed by the Kaggle notebook run and visible on screen.
- The 95.2% net-to-animals figure is a planning assumption shown by the calculator, not a measured result.

## Recording tips

1. Use a quiet room, with the phone or microphone about a hand's length from your mouth.
2. Leave about one second of silence before the first word and after "Thanks for watching". One take is best, but separate takes per shot are fine.
3. Aim to finish by about 2:38 so the voice ends before the 2:40 picture.
4. Save it as `.m4a` or `.wav` and send it back in this chat. It will then be merged with the re-recorded silent walkthrough:

```bash
bash scripts/mux_demo_video.sh /workspace/petfinder-media/pawyield-demo-silent.mp4 <your-voiceover.m4a> /workspace/petfinder-media/pawyield-demo-narrated.mp4
```

The burned-in captions in the silent walkthrough already follow this script. If you change any words, the captions must be updated to match.
