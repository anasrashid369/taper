# Camera feature tests

How each experimental camera feature was tested, on which data, and what came out. Every feature is off by default, including in the public deployment. None has been tested on real phone use.

Body points for video datasets come from `D:\taper-eval-data\scripts\extract_pose.py`, which runs MediaPipe's pose landmarker (the lite model, the same one the app uses) over each video. The evaluation scripts in `packages/core/scripts/` then run the app's own TypeScript checks on those points. Datasets stay outside the repo.

## Posture angle (side view)

- **What it is:** the angle between the ear-to-shoulder line and vertical, shown with no rating.
- **Tested:** geometry only, with unit tests on made-up poses (angle, sign, aspect ratio, refusals).
- **Smoke check on real frames (not accuracy; output in `D:	aper-eval-dataesults-posture-smoke.txt`):** the first second (5 frames) of each MV7-FIT good-form curl clip (CC BY 4.0), using the body points already extracted for exercise recognition. Front-on, 25 clips: refused on all 125 frames. Side-on, 24 clips: an angle on 67 of 120 frames; the rest were refused (not side-on 20, not upright 26, no person 7). Per-clip medians ran from -8 to 71 degrees, and one clip moved 43 degrees within the second. There is no true value to compare with, so this shows only that it runs and refuses sensibly on real input.
- **Fixed because of it:** some frames with the person bent over gave angles near 170 degrees. It now refuses a body that is not upright (shoulder above hip, torso within about 60 degrees of vertical, ear above shoulder).
- **Not tested:** accuracy and repeatability. No openly licensed side-view photos with measured head posture were found.

## Hip hinge: knees past toes (side view)

**Data.** MyDeadlift Dataset (Ivan Conanta, Gloria Virginia; Mendeley Data, doi:10.17632/w5prmmxyt9.1; CC BY 4.0).
- 191 one-rep deadlift videos from 7 people, filmed side-on with an iPhone 13.
- Labels: correct, knees beyond toes, rounded back.
- The dataset's own split by person was used: tuning on S01, S02, S03, S05 and S06, testing on S04 and S07.

**Method.**
- **Measure:** the knee angle (hip-knee-ankle), 10th percentile over the rep. A rep warns when it is below `minKneeDeg`.
- **Why the knee angle:** on the training people it separated the fault better than the knee's position against MediaPipe's toe point (ROC AUC 0.88 against 0.72; `scripts/inspect-hinge.ts`).
- **Reps:** found from the hip angle, starting either standing or at the bottom, because a deadlift starts with the bar on the floor. The clips hold one rep each, so the evaluation closes a rep still open at the end of a clip; the live screen only counts a rep once the lifter stands up.
- **Threshold:** 77°, chosen on the training people for the best balanced accuracy (86.6% on training).

**Result on the 2 held-out people** (`scripts/eval-hinge.ts --fixed 77`):

| Clips | Warned | No rep found |
|---|---|---|
| Knees past toes (should warn) | 20 of 20 | 0 |
| Correct (should not warn) | 8 of 20 | 1 |
| Rounded back (a different fault) | 0 of 20 | 0 |

**Verdict: not ready to ship.** It warns on 40% of good reps. It stays in the off-by-default camera lab, with this result shown next to it.

**Disclosure.** The held-out people were scored twice. The first version measured the knee against the toe point, at a threshold of 0.36 shin lengths. It warned on 10 of 20 faulty reps and on 4 of 20 good ones. After that run the measure was changed and retuned using the training people only, and the held-out people were then scored once more. The numbers above are from that second run. After code review, a change that did not affect behaviour was checked by rerunning the same setting; the numbers were identical.

**Limits:**
- 7 people, all men, one camera position.
- 2 test people means 40 test reps for this fault comparison.
- Single-rep clips, not continuous sets.
- The note shown to the user describes knee bend, which is what is measured. MediaPipe's toe point is not used.

## Squat: depth and forward lean

**Data.** "Dataset for: Non-standard Squat Posture Detection Method Using Human Skeleton" (zhiqiang dai; Zenodo record 18859797; CC BY 4.0). It holds MediaPipe's 33 body points per frame as CSV, not video.
- What the files contain: 193 correct squats from 17 people, 23 shallow squats from 4 people (p01 to p04), and 10 "good morning" squats (chest tipped far forward) from 1 person (p01). The record's description says 22 people; the files hold 17.
- The camera's image size is not published. The scripts estimate the width-to-height ratio per clip as the value that keeps the thigh and shin lengths most constant (median 2.33, 10th to 90th percentile 2.03 to 2.75). **Not verified.**
- The camera angle is not published. **Not verified.**

**Method** (`packages/core/src/coach/squat-form.ts`, `scripts/eval-squat.ts`):
- **Reps** come from the app's existing squat counter, unchanged.
- **Depth note:** the hip's height above the knee at the bottom of the rep, in thigh lengths. Above `maxBottom` (0.07) the rep gets a "hips may have stayed a little above your knees" note. The counter counts a rep from a looser 0.27 (from the v0 app, unchanged), so a counted rep can still get the note. Tuned for the best balanced accuracy on p01, p02 and p05 to p10 (100% on those people).
- **Forward-lean note** (side view only): the torso's angle from vertical minus the shin's, at its largest during the rep. Above `maxLeanDeg` (33°) the rep gets a "chest tipped forward" note. Set as the 95th percentile of the correct squats of p05 to p10, because the only person with the fault (p01) had to be kept for testing.

**Results on people kept out of each setting's tuning** (flags are counted among the reps found):

| Check | Clips | Rep found | Flagged |
|---|---|---|---|
| Depth: correct squats, 9 people (should not flag) | 123 | 121 | 6 |
| Depth: shallow squats, p03 and p04 (should flag) | 17 | 17 | 9 |
| Lean: correct squats, 11 people (should not flag) | 146 | 144 | 0 |
| Lean: "good morning" squats, p01 only (should flag) | 10 | 10 | 10 |
| Lean: shallow squats (a different fault, should not flag) | 23 | 23 | 0 |

All 10 "good morning" clips were also flagged as not reaching parallel, so for that one person the lean result cannot be separated from depth.

**Verdict: not ready to ship.**
- The depth note misses about half the shallow squats (9 of 17), and those come from only 2 people.
- The lean note caught every "good morning" rep, but they all come from one person. That cannot show it works for others.
- Both stay in the off-by-default camera lab, with these results shown next to them.

**Disclosure.** Before the depth setting was tuned, the evaluation was run once with a placeholder of 0.05, and its test numbers were printed. They were the same as the final numbers above. The tuned value (0.07) was then chosen from the tuning people only and the test was rerun. Also, before tuning, a diagnostic script (`scripts/inspect-squat.ts`) printed the spread of bottom depth per label over all people, test people included. Seeing that summary may have influenced the tuning range.

**Limits:**
- Body points only: MediaPipe's own errors on the original video are already baked in and cannot be checked.
- The image ratio is estimated, as described above.
- The lean uses the single largest frame of each rep, so one bad body-point frame could trigger it. The clean dataset cannot show how often this happens live.
- The dataset's "shallow" label may not mean the same as "hip not below the knee", which is what the note measures.
- Not tested on real phone use.

## Exercise recognition (squat, push-up, curl, row; hinge weak)

**Data** (both CC BY 4.0; only body points were used, and no video or dataset is in the repo):
- MV7-FIT (Duddela Sai Prashanth et al., Mendeley Data, doi:10.17632/kgbb3yn47p.3). Squat, push-up, biceps curl and "back" (bent-over row) clips, good and bad form, front, side and diagonal views, from 25 people. The one clip named `bicep_good_side` was read as a curl.
- MyDeadlift (above) for the hinge: 191 side-view clips from 7 people.

**Method** (`coach/exercise-features.ts`, `scripts/export-exercise-features.ts`, `scripts/train-exercise.py`):
- **Features:** each 2-second window, sampled at 5 per second (MV7-FIT's body points exist only at that rate, so every source and the live camera use it) and stepped every 0.5 s, becomes 45 numbers. They are the mean, spread, minimum, maximum and range of 9 body signals: elbow, knee, hip and shoulder angles, torso tilt, wrist height against shoulder and hip, hip height, and body length across the image.
- **Model:** logistic regression with balanced class weights, written into the app as `coach/exercise-model.ts` (4 KB, no data inside).
- **Split by person, fixed before training:** every 4th MV7 person (004, 008, 012, 016, 020, 024) and MyDeadlift S04 and S07 are test people. The other people choose the regularisation and the "not sure" threshold by 5-fold cross-validation, grouped by person and stratified by class. The threshold (0.78) is the lowest at which cross-validated accuracy on confident windows reached 95%.
- **In the app:** the probabilities of the last 3 windows are averaged before the guess is shown.

**Result on the 8 held-out people** (single windows, before the app's 3-window averaging): 6,809 windows.

| Class | Windows | Right (any confidence) | "Not sure" | Right when sure |
|---|---|---|---|---|
| Curl | 1,843 | 1,728 | 140 | 1,629 of 1,703 |
| Hinge | 273 | 256 | 25 | 243 of 248 |
| Push-up | 1,195 | 1,190 | 23 | 1,172 of 1,172 |
| Row | 1,748 | 1,710 | 238 | 1,506 of 1,510 |
| Squat | 1,750 | 1,652 | 169 | 1,562 of 1,581 |

- **Overall:** 96.0% right (balanced 95.9%). "Not sure" on 8.7% of windows; 98.4% right when sure.
- **By view, when sure:** front 99.7%, side 96.4%, diagonal 99.2%.
- **By person, when sure:** 93.6% to 100%.
- **Commonest mix-ups:** squat taken for curl (58 windows) and curl for squat (47).
- **Not tested:** the app averages the last 3 windows before applying the "not sure" threshold, and that averaged behaviour was not measured.

**Verdict: works on these datasets; real use is not tested.** It stays in the off-by-default camera lab. The user can correct a guess, and the correction is shown on screen only.

**Limits and disclosures:**
- **Overlapping windows:** neighbouring windows overlap, so 8,075 windows are not 8,075 independent tests. There are 8 test people.
- **No rest or other movement in the data:** the clips hold only the exercises. Between sets, or for any other exercise, the model will still guess one of the five. "Not sure" catches some of this, but that is not tested.
- **The hinge may be recognised by its dataset:** all hinge clips come from one dataset with one camera, side-on. The model may partly be telling MyDeadlift from MV7-FIT rather than recognising a hinge. It is labelled as a weak guess in the app.
- **Frame rate, and a second scoring of the test people:** MV7 clips are 15 frames a second and were read at every 3rd frame, so 5 a second. MyDeadlift was read at 30 a second. The first version sampled windows at 10 a second, so MV7 windows repeated frames while hinge windows and the live camera did not. That gave the model a way to tell the datasets apart. The code review caught it. Everything now samples at 5 a second, and the model was retrained and the held-out people scored again. The first run gave 96.3% right, 8.4% not sure and 98.4% right when sure (`D:\taper-eval-data\results-exercise-v1-10hz.txt`). The numbers above are from the second run.
- **One empty file:** one MyDeadlift clip (GB_S01_R01, a training person) gave an empty body-point file, because the video was opened while it was still being written. It is missing from the hinge tuning above and from this training. The same fault hit one MV7 clip, which was extracted again.
- **Fold fix:** the first training attempt failed before any test result was printed. With only 5 hinge people, one fold left no hinge person to train on. The folds were changed to be stratified by class, and the run was repeated.

## Meal camera (zero-shot, no training)

**What it does:**
- A photo is shrunk to 224 × 224 in the browser.
- The SigLIP 2 base image model (google/siglip2-base-patch16-224, Apache-2.0; the 4-bit ONNX conversion by onnx-community, also Apache-2.0) turns it into 768 numbers.
- The app compares those with precomputed text embeddings of 51 dishes and shows the closest 3.
- The user picks a dish, then the exact food from the sourced USDA table, then the serving. Calories come only from the table. If none of the 3 is right, the user searches instead.

**Test photos:**
- 229 photos from Wikimedia Commons in 21 dishes, from 164 uploaders, every one under an open licence. Most are CC BY-SA 4.0 (126); the rest are CC BY 2.0/2.5/3.0/4.0, CC BY-SA 2.0/3.0, CC0, public domain and GFDL 1.2.
- Title, author, licence and uploader are recorded for each in `D:\taper-eval-data\meal-test\candidates\candidates.csv`. The photos stay on D: and are not in the repo.
- Every photo was checked by eye (`labels.csv`): the dish had to be clearly the main subject, and when unsure the photo was left out. A subagent did the labelling; one sheet (banana) was rechecked by hand and agreed.
- Candidate photos were gathered for 22 dishes. Porridge had none usable, so 21 dishes were tested and 30 of the 51 have no test photos.

**Results** (`D:\taper-eval-data\scripts\eval_meal.py`; ranked among all 51 dishes):

| Model file | Size | Top-1 | Top-3 | Speed (one desktop CPU thread, Python, measured while another job used the CPU) |
|---|---|---|---|---|
| 4-bit (`vision_model_q4.onnx`), **used** | 63 MB | 85.2% | 98.7% | 1.5 s |
| 8-bit (`vision_model_quantized.onnx`) | 95 MB | 51.1% | 71.2% | 1.2 s |
| Full precision (`vision_model.onnx`) | 372 MB | 84.7% | 99.6% | 1.5 s |

Per dish, 4-bit model (right in top 1 / in top 3, out of n):

| Dish | n | Top-1 | Top-3 | Most often mistaken for |
|---|---|---|---|---|
| Banana | 6 | 6 | 6 | |
| Biryani | 17 | 11 | 17 | pilaf (6) |
| Chai | 9 | 5 | 7 | black tea (2) |
| Chana | 14 | 13 | 14 | nuts (1) |
| Dal | 16 | 16 | 16 | |
| Boiled egg | 7 | 7 | 7 | |
| Fried egg | 11 | 11 | 11 | |
| Grapes | 3 | 3 | 3 | |
| Guava | 7 | 4 | 7 | watermelon (2) |
| Kebab | 13 | 12 | 13 | pakora (1) |
| Milk | 13 | 12 | 13 | yoghurt (1) |
| Naan | 14 | 9 | 14 | roti (3) |
| Omelette | 9 | 8 | 9 | salad (1) |
| Orange juice | 5 | 5 | 5 | |
| Pakora | 14 | 14 | 14 | |
| Palak paneer | 10 | 5 | 10 | spinach (4) |
| Paratha | 18 | 14 | 18 | roti (4) |
| Rajma | 6 | 6 | 6 | |
| Roti | 15 | 13 | 15 | paratha (2) |
| Samosa | 10 | 9 | 9 | puri (1) |
| Watermelon | 12 | 12 | 12 | |

**In the browser** (headless Chromium, ONNX Runtime Web 1.31.1, wasm, the same code path as the app; `D:\taper-eval-data\scripts\run_meal_bench.mjs`; output saved in `D:\taper-eval-data\results-meal-browser.txt`):
- On 20 of the test photos the browser's top 1 matched Python's on 19, and its top 3 in the same order on 14. Both got 17 of 20 right.
- **Speed on a desktop:** loading the runtime and model from the local server took 1.9 to 2.4 s. Each photo took 2.3 to 3.7 s (median) on one thread, varying between runs with what else the machine was doing. 4 threads gave 1.4 to 1.8 s, but that needs cross-origin isolation headers, which the app does not set.
- **Download on first use:** about 78 MB (63 MB model plus 15 MB runtime), cached by the browser after that.

**Verdict: kept, off by default.** 2 to 4 seconds per photo on a desktop is usable for logging one meal. The 78 MB first download is large, and phone speed was not measured. The flag stays off in the public deployment. The end-to-end test with the flag on checks that the photo step sends no request.

**Limits:**
- 21 of the 51 dishes tested, some with very few photos (grapes 3, orange juice 5).
- Commons photos may be in the model's own training data, which is web-scale; that would flatter these results. **Not verified.**
- Commons photos are often well lit and posed, unlike quick phone shots of a plate.
- The browser shrinks photos slightly differently from Python, which accounts for the small rank differences above. The app also turns photos upright from their EXIF orientation and draws transparent PNGs on black; the Python evaluation did neither.
- No photo of a mixed plate with several dishes was tested as such.

## Simple form warnings: EXPERIMENTAL, ACCURACY NOT TESTED

`coach/form-warnings.ts` adds four rules to the live form check. Their limits are round numbers picked by hand. None was tuned or measured on any data, and the screen says "Experimental: accuracy not tested" next to each one.

| Check | View | Rule (per rep) |
|---|---|---|
| Squat from the front: knees caving | facing the camera | Knee gap below 0.75 × ankle gap (10th percentile during the rep). Not read when the feet are closer than half the hip width. A rep with fewer than 3 readable frames is shown as "Not checked". |
| Push-up: hips sagging | side-on | Hip more than 0.25 torso lengths below the shoulder-to-ankle line (90th percentile). Only judged when that line is within 45° of level. |
| Biceps curl: elbow drift | side-on | Upper arm more than 35° away from the torso (90th percentile) |
| Biceps curl: body swing | side-on | Range of the torso's tilt, forward and back counted as opposite directions, above 15° (90th minus 10th percentile) |
| Bent-over row: torso rising | side-on | Torso more than 20° closer to upright than at the start of the rep (the median of the last 3 resting frames) |

- **Tested:** unit tests on made-up poses only. They check that each rule does what its code says.
- **Not tested:** accuracy on any real video.
- **Known limit:** the arm (left or right) is picked afresh each frame, so one-arm curls or rows can switch arms mid-rep.
- **A source for a later test:** MV7-FIT has good- and bad-form clips of the push-up, curl and row. Its "bad" label does not say which fault, so it could only give a rough check.
