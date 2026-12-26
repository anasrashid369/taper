# Camera feature tests

How each experimental camera feature was tested, on which data, and what came out. Every feature is off by default, including in the public deployment. None has been tested on real phone use.

Body points for video datasets come from `D:\taper-eval-data\scripts\extract_pose.py`, which runs MediaPipe's pose landmarker (the lite model, the same one the app uses) over each video. The evaluation scripts in `packages/core/scripts/` then run the app's own TypeScript checks on those points. Datasets stay outside the repo.

## Posture angle (side view)

- **What it is:** the angle between the ear-to-shoulder line and vertical, shown with no rating.
- **Tested:** geometry only, with unit tests on made-up poses (angle, sign, aspect ratio, refusals).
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
