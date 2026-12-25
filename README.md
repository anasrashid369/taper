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

- **Squat rep counter** (`CAMERA_COACH=on`). Counts full squats in the browser with MediaPipe Pose Landmarker, and only fills in the reps for you to check. No video leaves the device. On 10 public test videos it found 43 of 43 reps with 1 false count. **It has not been tested on real phone use.** See [docs/squat-counter-eval.md](docs/squat-counter-eval.md).

## Not built

- **Squat form warnings.** No suitably licensed test videos were found ([docs/LATER.md](docs/LATER.md)).
- **Meal photo recognition.** The planned training dataset failed its audit: its licence is unknown and its sources aren't stated ([docs/meal-model-audit.md](docs/meal-model-audit.md)).
- **Posture checks.**

## Stack

Next.js 16 (App Router, Server Actions), React 19, Tailwind CSS 4, Drizzle ORM on Postgres (embedded PGlite locally), Better Auth (anonymous demo and email), Vitest and Playwright. The coaching rules live in `packages/core` as plain TypeScript with unit tests.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000, embedded database in apps/web/.data/
npm test               # unit tests
npm run build -w @taper/web && npm run test:e2e -w @taper/web   # browser tests, desktop and phone
```

To try the camera counter locally:

```bash
npm run camera:setup -w @taper/web   # copies the MediaPipe runtime, downloads the model (git-ignored)
# then add CAMERA_COACH=on to apps/web/.env.local and restart
```

Deployment notes are in [docs/DEPLOY.md](docs/DEPLOY.md).
