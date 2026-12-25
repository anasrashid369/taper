# Later

Known gaps, deliberately not built yet. Newest first.

## Today

- **Second tap can hide the next suggestion.** On the phone layout, a second tap on "Raise target" while it saves sometimes lands on the next suggestion's "Not now" (the e2e test `quick taps › a second tap on the same spot` failed 1 run in 6 on 25 Dec 2026). The tap guard in `today/review.tsx` should block it; it does not always.

## Workouts

- **Exercise swaps.** Let a lifter swap an exercise for one of its listed alternatives on the day (for example goblet squat to barbell squat). Phase 1 plans the goblet squat, so the "Squat 80 kg for 5" marker cannot be reached by logging until this exists.
- **Delete a whole workout.** Today you can only clear its sets.
- **Two first saves at once.** Two tabs saving the first set of the same day at the same moment could start two workouts. Unlikely; fix with a unique index on (user, date, day) when the schema next changes.

## Camera rep counter (experimental, off by default)

- **Real phone use.** Accuracy is only measured on public videos (see the step 2 report). It has not been tested on phones or on lifters filming themselves.
- **More lifts.** Only the goblet squat and barbell squat are wired up.
