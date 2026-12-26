# Camera features: progress log

Working notes for the camera build approved on 26 December 2026, kept so the work can resume without redoing anything. Newest entries go at the bottom of each section.

## Rules for this build

- Every camera feature is off by default and stays off in the public deployment. Images and video stay on the device.
- No schema, auth or coaching-rule changes, no paid APIs or accounts, and no SMF or REHAB26 data.
- Datasets and models live outside the repo, on D:. Nothing from them is committed except numbers derived from them (such as classifier weights), with credit.
- One branch and local commit per feature, stacked in order. Nothing is pushed or merged.
- Synthetic tests check the maths only. They are never reported as accuracy.

## Data and models (outside the repo)

| Item | Licence (checked on the source page) | Size | State |
|---|---|---|---|
| MV7-FIT, Mendeley `kgbb3yn47p` v3, "Dataset Subject-wise.zip" | CC BY 4.0 | 3.1 GB zip; only the squat, push-up, curl and back clips taken (588 clips, 1.7 GB) | clips downloaded; body points being extracted |
| MyDeadlift, Mendeley `w5prmmxyt9` v1, 191 side-view videos plus the keypoints CSV | CC BY 4.0 | 127 MB | done; body points extracted |
| Non-standard Squat Posture Detection, Zenodo 18859797, three zips of body points | CC BY 4.0 | 42 MB (174 MB unzipped) | done |
| SigLIP 2 base (patch16, 224 px): Google's model as converted by onnx-community to ONNX | Apache-2.0, both repos | ~1.7 GB of the files | vision models done; text model resuming |

## Features

| # | Branch | Status | Test result |
|---|---|---|---|
| 1 | `feat/posture-angle` | committed | Geometry unit tests 9/9. Hidden-by-default browser test 2/2. **Accuracy not tested**: no openly licensed side photos with measured head posture exist. The flag-on smoke check is done in step 7. |
| 2 | `feat/hinge-knees` | committed and reviewed, **not ready to ship** | 2 held-out people: warned on 20/20 faulty reps and 8/20 good reps. Unit tests 11/11. See `docs/camera-tests.md`, including the disclosure that the held-out people were scored twice. |
| 3 | `feat/squat-form` | committed and reviewed, **not ready to ship** | Held-out people: depth flagged 9/17 shallow and 6/121 good reps; lean flagged 10/10 "good morning" reps (1 person only, also all too shallow) and 0/144 good reps. Unit tests 12/12. Reviewed. Disclosed: a diagnostic saw all people before depth tuning. |
| 4 | `feat/exercise-recognition` | committed | 8 held-out people: 96.0% of 2 s windows right; "not sure" on 8.7%; 98.4% right when sure (second scoring after the review's frame-rate fix, disclosed). Hinge weak (one dataset). Not tested on real use or rest. Unit tests 8/8. Reviewed. |
| 5 | `feat/meal-camera` | committed, kept behind `MEAL_CAMERA` (off) | 229 open-licence photos, 21 dishes: top-1 85.2%, top-3 98.7% (4-bit model). Browser: 2.3–3.7 s per photo on a desktop, about 78 MB first download; phones not measured. E2E: flags off 2 tests × 2 devices pass; flags on 2 tests pass (desktop). Reviewed. |
| 6 | `feat/form-warnings` | committed, **accuracy not tested** | Four hand-set rules (knees caving from the front, push-up hip sag, curl elbow drift and swing, row torso rise), each labelled "Experimental: accuracy not tested". Unit tests 15/15 on made-up poses. Reviewed; fixes: curl drift measured against the torso, side-on reps shown as "Not checked", narrow stance not read, push-up judged only when level, row start from 3 resting frames. |
| 7 | `chore/camera-polish` | not started | |

## Notes and blockers

- **Posture (1):** `packages/core/src/coach/posture.ts` measures the ear-to-shoulder angle from vertical and reports it with no rating. It refuses photos that are front-on, unclear, or have the nose hidden (then the facing direction is unknown). The page is `/camera`. Unless `CAMERA_COACH=on`, the proxy answers 404 before anything renders, and the page also calls `notFound()`. Photos are read in the tab and never uploaded or stored. Fixes from the review: the 404 status, a face turned to the camera is refused (the sign would be noise), separate decode and model errors, no `capture` attribute (so phones can pick a photo), and measuring from the drawn canvas so rotation matches.
- **Hinge (2):** `coach/hinge.ts`, using the knee angle (10th percentile over a rep) below 77°. `coach/live-checks.ts` gives every live check one interface. The camera lab has a "Live form check" panel (`live-check.tsx`, a lazy chunk). Evaluation: `npx tsx packages/core/scripts/eval-hinge.ts D:\taper-eval-data\landmarks\mydeadlift --fixed 77`. Review fixes (3332eee): the camera is released on every exit path, the note now says "knee bend" (what is measured), and more tests were added. Not done, low priority: the overlay canvas ignores devicePixelRatio.
- **Squat (3):** `coach/squat-form.ts` wraps the existing counter (unchanged) and adds depth and lean notes; it is the "squat" entry in `live-checks.ts`. Evaluation: `npx tsx packages/core/scripts/eval-squat.ts D:\taper-eval-data\squat-landmarks\y`. The final run is in `D:\taper-eval-data\results-squat.txt`.
- **Meal camera (5):** `food/dish-match.ts` (imported as `@taper/core/dish-match` so its embeddings load only with the camera), `food/dish-embeddings.ts` (generated by `scripts/embed-dishes.py`; needs tokenizers < 1.0), `food/visual-dishes.ts`, `web/lib/siglip.ts`, `food/meal-camera.tsx`, `scripts/setup-meal-camera.mjs` (`npm run meal:setup -w apps/web`, with an optional local model path). Eval: `D:\taper-eval-data\scripts\eval_meal.py` (results in `D:\taper-eval-data\results-meal.txt`) and the browser bench `run_meal_bench.mjs` (results in `D:\taper-eval-data\results-meal-browser.txt`). Review fixes: a missing model is reported as "not set up", three food lists corrected (seekh kebab now offers mince; raw egg white and dry oats removed), focus moves to each step, the session is released after an error, licence notices are written next to the model and runtime.
- **Form warnings (6):** `coach/form-warnings.ts`, registered in `live-checks.ts` as `squat-front`, `pushup`, `curl` and `row`.
- **Bandwidth:** the connection gives about 1 MB/s in total. Mendeley crawled while Hugging Face was downloading, so the SigLIP text model download was paused until MV7 finished; it resumes with curl `-C -`. MV7-FIT is fetched as single clips: squat, push-up, curl and back (the bent-over row), all 3 views, about 1.7 GB. `scripts/zipgrab.py` on D: does this with range requests and resumes.

- commons.wikimedia.org is blocked on this network. Commons metadata is reachable through `api.wikimedia.org` and the en.wikipedia API.
