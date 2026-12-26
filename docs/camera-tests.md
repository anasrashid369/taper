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
