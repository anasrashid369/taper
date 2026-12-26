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
| MV7-FIT, Mendeley `kgbb3yn47p` v3, "Dataset Subject-wise.zip" | CC BY 4.0 | 3.1 GB | downloading |
| MyDeadlift, Mendeley `w5prmmxyt9` v1, 191 side-view videos plus the keypoints CSV | CC BY 4.0 | 127 MB | downloading |
| Non-standard Squat Posture Detection, Zenodo 18859797, three zips of body points | CC BY 4.0 | 42 MB | downloading |
| SigLIP 2 base (patch16, 224 px): Google's model as converted by onnx-community to ONNX | Apache-2.0, both repos | ~1.7 GB of the files | downloading |

## Features

| # | Branch | Status | Test result |
|---|---|---|---|
| 1 | `feat/posture-angle` | committed | Geometry unit tests 8/8. Hidden-by-default browser test 2/2. **Accuracy not tested**: no openly licensed side photos with measured head posture exist. The flag-on smoke check is done in step 7. |
| 2 | `feat/hinge-knees` | not started | |
| 3 | `feat/squat-form` | not started | |
| 4 | `feat/exercise-recognition` | not started | |
| 5 | `feat/meal-camera` | not started | |
| 6 | `feat/form-warnings` | not started | |
| 7 | `chore/camera-polish` | not started | |

## Notes and blockers

- **Posture (1):** `packages/core/src/coach/posture.ts` measures the ear-to-shoulder angle from vertical and reports it with no rating. It refuses photos that are front-on, unclear, or have the nose hidden (then the facing direction is unknown). The page is `/camera`. Unless `CAMERA_COACH=on`, the proxy answers 404 before anything renders, and the page also calls `notFound()`. Photos are read in the tab and never uploaded or stored. Fixes from the review: the 404 status, a face turned to the camera is refused (the sign would be noise), separate decode and model errors, no `capture` attribute (so phones can pick a photo), and measuring from the drawn canvas so rotation matches.
- **Bandwidth:** the connection gives about 1 MB/s in total. Mendeley crawled while Hugging Face was downloading, so the SigLIP text model download is paused. It resumes with `fetch.ps1`, using curl `-C -`. MV7-FIT is fetched as single clips: squat, push-up, curl and back (the bent-over row), all 3 views, about 1.7 GB. `scripts/zipgrab.py` on D: does this with range requests and resumes.

- commons.wikimedia.org is blocked on this network. Commons metadata is reachable through `api.wikimedia.org` and the en.wikipedia API.
