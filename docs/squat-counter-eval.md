# Squat rep counter: evaluation on public videos

Experimental, off by default (`CAMERA_COACH=on` to enable). **Not tested on real phone use.** These numbers come from 12 public videos, analysed frame by frame on a laptop. They say nothing about how the counter does when a lifter films themselves with a phone.

## Method

- **Counter:** `packages/core/src/coach/squat-counter.ts` with its default settings. The depth threshold (hip within 0.27 thigh lengths of knee height) comes from the v0 app and was fixed before any video was run.
- **Pose model:** MediaPipe Pose Landmarker lite (float16), `@mediapipe/tasks-vision` 1.5.0, run in Chrome on CPU.
- **Sampling:** each video sampled at 15 frames a second by seeking, so every run gives the same result.
- **Split:** decided before any counter existed.
  - 2 development videos, used to check and tune. No setting needed changing.
  - 10 test videos, run once with the frozen settings.
- **Labels:** made by hand from frame sheets before the counter was written.
  - "Expected" counts only complete top-to-bottom-to-top reps to full depth, with hips, knees and ankles in view.

## Results on the 10 test videos (lite model, the one the app uses)

| Video | View | Expected | Counted | Notes |
|---|---|---|---|---|
| Barbell back squat demonstration | angled front | 4 | 4 | |
| Double kettlebell racked squat (up view) | low front; ankles out of frame after 55 s | 6 | 7 | 1 false rep at 56 s, while the camera was moved to the ground. The 6 reps with ankles hidden were correctly not counted |
| Double overhead kettlebell waiters squat | front | 1 | 1 | Kettlebell put-down seen as shallow, not counted |
| Kettlebell goblet squat | angled front, person small | 2 | 2 | |
| Kettlebell racked squats (side view) | side, backlit silhouette | 6 | 6 | Pick-up and put-down seen as shallow, not counted |
| Half squat (CDC) | front, 320×240, camera cuts | 0 | 0 | 8 half squats, none full; 4 seen as shallow |
| Overhead kettlebell squat (single arm) | front | 16 | 16 | Depth labels uncertain from the front; one rep at 0.26, just inside the 0.27 threshold |
| Squat exercise demonstration | angled from behind | 2 | 2 | |
| Squat and frontal raise | side | 6 | 6 | |
| Squats (Wikipedia) | mostly close-ups | 0 | 0 | "Can't see you" for 53 of 54 s |

**Totals:**
- 43 expected reps: 43 found, 0 missed, 1 false.
- Exact count on 9 of 10 videos.
- Detection time on the laptop (2017 dual-core i5, CPU, while seeking): median 36–67 ms per frame.
- Not measured on any phone.

**Comparison run, full model (not used by the app):**
- 43 found, 0 missed, 3 false. It counted a kettlebell put-down and two half squats at 0.26.
- Median 56–86 ms per frame.
- The two half squats show the depth threshold sits close to front-view half squats.

**Limitations:**
- 9 of the 12 videos show the same demonstrator.
- Labels are one person's reading of 2–4 fps frame sheets.
- Ground-truth depth is uncertain for front views.
- 12 videos is a small sample.

## Sources (downloaded for analysis only, not redistributed)

All from Wikimedia Commons:

- *Barbell back squat exercise demonstration.webm*, Your Move, CC BY-SA 4.0
- *Squat - exercise demonstration video.webm*, FitnessScape, CC BY 3.0
- *Muscle Strengthening at Home - Half squat.webm*, Centers for Disease Control and Prevention, public domain
- *Squats Wikipedia.webm*, CRiles23, CC BY-SA 3.0
- Taco Fleur / Cavemantraining, CC BY-SA 4.0:
  - *Kettlebell Goblet Squat.webm*
  - *Kettlebell Racked Squats (side view).webm*
  - *Kettlebell racked squat.webm* (dev)
  - *Double Kettlebell Racked Squat (up view).webm*
  - *Overhead Kettlebell Squat.webm* (dev)
  - *Double Overhead Kettlebell Waiters Squat.webm*
  - *Oerhead Kettlebell Squat (single arm).webm*
  - *Squat and Frontal Raise.webm*
