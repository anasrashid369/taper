# Taper

A training and nutrition coach for people who lift. You log your weight, food, sleep and workouts. Each day, Taper reviews them against your plan and suggests what to change, such as raising your calorie target when the scale has stalled or taking a deload week. It shows the evidence for each suggestion, and an undo.

> Portfolio project, work in progress. v0 was a single-file offline app (see `legacy/`). This is v1, a full-stack web app.

## What works

- **Plan review on Today.** Rules in `@taper/core` check your scale trend, intake, training and measurements, and suggest changes with the data behind them. Acting on a suggestion can be undone.
- **Workout logging** (`/train`). Sets, reps and weight for each day of the programme, with last time's numbers alongside. Finished workouts feed the strength markers and the plan review.
- **Food logging** (`/food`). Search 89 foods, including Urdu names such as *anda*, *dahi* and *chana*. Pick a USDA serving or type grams. You can also add your own food from its label. Values come from USDA FoodData Central (public domain); see [docs/food-data.md](docs/food-data.md).
- **Progress, Plan and Settings.** Weight trend, measurements, the eating plan with calendar reminders, and goal and target settings.
- **Demo.** "Try the demo" opens eight weeks of sample data without an account.

## Experimental, off by default

None of these runs in the public deployment. Everything happens in the browser: photos and video never leave the device. None has been tested on real phone use. Results and how each was tested are in [docs/camera-tests.md](docs/camera-tests.md).

- **Squat rep counter** (`CAMERA_COACH=on`). Counts full squats with MediaPipe Pose Landmarker and only fills in the reps for you to check. On 10 public test videos it found 43 of 43 reps with 1 false count ([docs/squat-counter-eval.md](docs/squat-counter-eval.md)).
- **Camera lab** (`/camera`, `CAMERA_COACH=on`):
  - **Which exercise is this?** It guesses squat, push-up, biceps curl, bent-over row or hip hinge from 2 seconds of movement, says "not sure" when unsure, and lets you correct it. On 8 people kept out of training it was right on 96% of windows, and on 98% of the ones it was sure about. The hip hinge is a weak guess. Trained on MV7-FIT and MyDeadlift (CC BY 4.0).
  - **Live form check.** Squat depth and forward lean, and hip hinge knee bend, each tuned and tested on held-out people from public body-point datasets. Both are **not ready**: the squat depth note misses about half of the shallow squats, and the hinge note warns on 40% of good reps. Four more rules (knees caving, push-up hip sag, curl elbow drift and swing, row torso rise) are labelled **"Experimental: accuracy not tested."**
  - **Posture photo, side view.** Shows the ear-to-shoulder angle from vertical, with no rating. Its accuracy is not tested.
- **Meal camera** (`MEAL_CAMERA=on`, on the food page). It guesses the dish from a photo with SigLIP 2 (Apache-2.0) and no training, and shows the top 3. You then pick the exact food and serving from the USDA table, which is the only source of calories. On 229 openly licensed photos of 21 dishes, the right dish was in the top 3 98.7% of the time, and first 85.2%. The first use downloads about 78 MB, and a photo takes 2 to 4 seconds on a desktop (the first photo after loading took 5 seconds); phone speed was not measured.

## Not built

- **Meal photo recognition by a trained model.** The planned training dataset failed its audit ([docs/meal-model-audit.md](docs/meal-model-audit.md)). The meal camera above uses a zero-shot model instead.

## Stack

Next.js 16 (App Router, Server Actions), React 19, Tailwind CSS 4, Drizzle ORM on Postgres (embedded PGlite locally), Better Auth (anonymous demo and email), Vitest and Playwright. The coaching rules live in `packages/core` as plain TypeScript with unit tests.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000, embedded database in apps/web/.data/
npm test               # unit tests
npm run build -w @taper/web && npm run test:e2e -w @taper/web   # browser tests, desktop and phone
```

To try the camera features locally:

```bash
npm run camera:setup -w @taper/web   # MediaPipe runtime and pose model (git-ignored)
npm run meal:setup -w @taper/web     # ONNX Runtime Web and the SigLIP 2 image model, about 78 MB (git-ignored)
# then add CAMERA_COACH=on and/or MEAL_CAMERA=on to apps/web/.env.local and restart
```

Credits: MediaPipe Pose Landmarker (Google, Apache-2.0); SigLIP 2 (Google, Apache-2.0; ONNX conversion by onnx-community); ONNX Runtime Web (Microsoft, MIT). The exercise model and form-check settings were derived from MV7-FIT (Prashanth et al., doi:10.17632/kgbb3yn47p.3), MyDeadlift (Conanta and Virginia, doi:10.17632/w5prmmxyt9.1) and zhiqiang dai's squat skeleton set (Zenodo 18859797), all CC BY 4.0. No dataset or model file is in this repo.

Deployment notes are in [docs/DEPLOY.md](docs/DEPLOY.md).
