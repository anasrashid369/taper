# Later

Known gaps, deliberately not built yet. Newest first.

## Meal photo logging: a trained model (not built)

A zero-shot meal camera (SigLIP 2, no training) now exists behind `MEAL_CAMERA=on`, off by default; see `docs/camera-tests.md`. Its follow-ups are under "Camera lab" below. This section is about training a dish model, which is still a no-go.

**Status: no-go, moved here on 26 December 2026.** The bar for proposing training was at least 10 dishes with about 100 usable images each, from several uploaders, under licences that allow commercial use. That bar was a minimum for a demo, not proof of accuracy. Only 7 dishes clearly meet it.

- **SMF (Kaggle)** was rejected: most of its images were collected from the web. See `docs/meal-model-audit.md`.
- **Open Images v7** has labels for most of these dishes, but very few human-verified images. Biryani has 1 and samosa 6; chapati has the most, with 22.
- **Wikimedia Commons** is the only source with volume. It was counted from file metadata only: no images were downloaded. Licences are CC BY, CC BY-SA, CC0 or public domain, and Commons does not allow non-commercial licences. "Usable" is an estimate: the count, times the share of 30 random small previews that clearly show the dish. With 30 previews per dish, each estimate could be off by roughly ±15 percentage points.

| Dish | Commons files (photos ≥ 224 px) | Uploaders | Clearly the dish, of 30 | Estimated usable |
|---|---|---|---|---|
| Biryani | 764+ | 442 | ~18 | ~450 |
| Pakora (many fritter types) | 541 | 295 | ~20 | ~360 |
| Samosa | 439 | 254 | ~23 | ~340 |
| Pani puri (from the "Puri" category) | 638 | 398 | ~15 | ~320 |
| Roti / chapati (mixed with paratha and roti canai) | 1,058+ | 568 | ~7 plain roti | ~250, needs relabelling |
| Jalebi | 291 | 186 | ~19 | ~185 |
| Gulab jamun | 244 | 185 | ~21 | ~170 |
| Dal (category sweeps in many other dishes) | 889+ | 534 | ~6 | ~180, very noisy |
| Paratha (mostly Kerala parotta and roti canai) | 604 | 322 | ~8 | ~160 |
| Naan (often a side in meal photos) | 403 | 216 | ~9 as the main subject | ~120–240 |
| Kheer | 210 | 141 | ~14 | ~100 |
| Lassi | 188 | 124 | ~14 | ~90 |
| Raita | 211 | 150 | ~10 | ~70 |
| Chicken tikka (mostly tikka masala) | 114 | 75 | ~10 | ~40 |
| Chana masala (mostly Trinidad "doubles") | 112 | 68 | ~9 | ~35 |

Fewer than 100 photos in total, not spot-checked:

| Dish | Photos |
|---|---|
| Butter chicken | 97 |
| Saag | 98 |
| Korma | 93 |
| Seekh kebab | 85 |
| Haleem | 77 |
| Falooda | 76 |
| Gajar halwa | 76 |
| Aloo gobi | 57 |
| Masala chai | 48 |
| Palak paneer | 45 |
| Nihari | 34 |
| Chicken karahi | 23 |
| Chapli kebab | 5 |

The "+" marks a lower bound: the search returned its maximum even after splitting by image width.

Why it is still a no-go:
- **Not enough dishes.** Only 7 dishes clear the bar, so meeting 10 would rest on 4 borderline, noisy estimates.
- **The main meals are missing.** Nihari, karahi, haleem, korma and tikka all fail. A camera that knows biryani, snacks, breads and sweets would miss most of a Pakistani lunch or dinner.
- **Uploaders are not photographers.** Flickr imports and duplicates between Commons and Open Images were not removed. Every image would need its credit recorded, and the effect of CC BY-SA on a trained model has not been checked.

What would change it:
- **Curate the borderline dishes.** A manual pass over the previews of the borderline dishes, about 4,000 small images, would give firm counts. It needs approval, because it downloads previews.
- **Or find another source:** a newer dataset with a clear licence, or photos donated under CC BY.
## Food

- **Meal-plan food values are unsourced.** `packages/core/src/data/foods.ts`, used by the lean-bulk meal plan and the demo, came from the v0 app with no source. Swapping in sourced USDA values (see `docs/food-data.md`) would change the plan's numbers, a coaching change, so it needs a decision first.
- **Missing dishes.** Haleem, nihari, karahi, korma, tikka, seekh kebab, kheer, halwa, lassi and raita are not in USDA data. They can only be logged as your own food for now. A sourced Pakistani composition table with an open licence was not found.
- **Log for another day.** Food can only be logged for today.
- **Undo for Remove.** Removing an entry is immediate. Add it again to bring it back.

## Workouts

- **Exercise swaps.** Let a lifter swap an exercise for one of its listed alternatives on the day (for example goblet squat to barbell squat). Phase 1 plans the goblet squat, so the "Squat 80 kg for 5" marker cannot be reached by logging until this exists.
- **Delete a whole workout.** Today you can only clear its sets.
- **Two first saves at once.** Two tabs saving the first set of the same day at the same moment could start two workouts. Unlikely; fix with a unique index on (user, date, day) when the schema next changes.

## Camera lab (experimental, off by default)

Everything here sits behind `CAMERA_COACH=on` or `MEAL_CAMERA=on` and is off in the public deployment. Results are in `docs/camera-tests.md`.

- **Real phone use.** Every number was measured on public videos and photos on a desktop. Nothing has been tested on phones or on lifters filming themselves.
- **Form warnings have no accuracy test.** Knees caving, push-up hip sag, curl elbow drift and torso swing, and row torso rise are simple rules with hand-picked limits. A rough check against MV7-FIT clips would at least show how often they fire on good form. A labelled set of faults under a licence we may use was not found; REHAB26-ViewAngles (Zenodo 23018128) is non-commercial research only, so it was not used.
- **Exercise recognition has no "resting" class.** Standing still or walking between sets is forced into one of the five labels, and only the "not sure" threshold catches it. The hinge label is weak: its data comes from a different dataset and camera, so the model may be learning the setting.
- **One-arm lifts.** Push-up, curl and row checks pick the clearer side afresh each frame, so a one-arm curl or row can switch arms mid-set. They should lock onto one side.
- **Overlay sharpness.** The pose overlay ignores the screen's pixel density, so it looks soft on high-density screens.
- **Meal camera speed and coverage.** It takes 2 to 4 seconds per photo on a desktop with one thread. Four threads were faster (1.4 to 1.8 s) but need cross-origin isolation headers (COOP/COEP), which are not set. Phone speed and the 78 MB first download on mobile data were not measured. Only 21 of its 51 dishes were tested.
- **More lifts for the rep counter.** Only the goblet squat and barbell squat are wired up.
