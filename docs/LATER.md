# Later

Known gaps, deliberately not built yet. Newest first.

## Workouts

- **Exercise swaps.** Let a lifter swap an exercise for one of its listed alternatives on the day (for example goblet squat to barbell squat). Phase 1 plans the goblet squat, so the "Squat 80 kg for 5" marker cannot be reached by logging until this exists.
- **Delete a whole workout.** Today you can only clear its sets.
- **Two first saves at once.** Two tabs saving the first set of the same day at the same moment could start two workouts. Unlikely; fix with a unique index on (user, date, day) when the schema next changes.

## Camera rep counter (experimental, off by default)

- **Real phone use.** Accuracy is only measured on public videos (see the step 2 report). It has not been tested on phones or on lifters filming themselves.
- **More lifts.** Only the goblet squat and barbell squat are wired up.

## Camera form warnings (not built)

- **Knees caving in (front view).** Skipped in step 3 for lack of test videos we may use. A warning needs labelled clips of both the fault and good form from several people. Free sources (Wikimedia Commons, the CC BY 4.0 MV7-FIT set on Mendeley Data) have good-form squats but no labelled knees-caving reps. The one dataset that has them, REHAB26-ViewAngles (Zenodo record 23018128, physiotherapist-labelled), is licensed "for academic or non-profit organizations and for non-commercial research use only", which a personal portfolio project does not clearly meet, so it was not used. Revisit if a suitably licensed labelled set appears.
