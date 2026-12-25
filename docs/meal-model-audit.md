# Meal photo model: dataset audit (no-go)

Audited on 25 December 2026, before any training. The dataset is **SmartFoodAnalyzer-Dataset** (`alishba7800/smf-dataset`) on Kaggle. The facts below come from Kaggle's public API (`/api/v1/datasets/view`, `/metadata` and `/list` for this dataset), without signing in. The images themselves were not downloaded: Kaggle returned 404 to a download without an account.

## Verdict: no-go

Meal-model work has stopped here, as agreed: no notebook, no training, no in-app meal camera. The reasons:

1. **Licence unknown.** Kaggle's licence field for the dataset is "Unknown" (the metadata lists `"licenses": [{"name": "unknown"}]`). Without a licence there is no permission to train on these images, and none to ship a model made from them, even in a portfolio demo.
2. **No stated source.** The description is empty, and so is "user-specified sources". The only claim is the subtitle: "A multi-source image dataset of Pakistani cuisine for AI-based dietary assessmen" [sic]. So we cannot tell whether the photos were taken by the author or collected from websites, and so cannot judge whether the people in them, or the sites they came from, allow this use.
3. **No way to keep one source's images together.** The plan needed to split by source, so that near-identical photos from one place cannot land in both training and test. The files carry no source information, only class folders and numbered names.
4. **Fewer real images than the count suggests.** 14,732 files (2.1 GB) in 63 class folders:
   - 8,151 files are originals and 6,581 are augmented copies, named like `000002_aug1_3c61.jpg`. The augmented copies are distortions of other images in the set, so they are not independent photos.
   - Classes appear to have been padded to about 244 files. **35 of the 63 classes have fewer than 100 originals.** The median class has 66.
   - Two classes, `falooda` and `kulfi`, have **one image each**.
   - 763 augmented files are named after an original that is not in the set. An augmented copy could still sit beside its original under a different name, and only an image-similarity check can tell.

Problems 3 and 4 alone could be worked around: drop the augmented copies, merge or remove small classes, and remove near-duplicates by perceptual hash. Problems 1 and 2 cannot.

## What would change the verdict

- The author publishes a licence that allows training and sharing a model, such as CC BY 4.0, and states where the images came from. Then the plan resumes from the deduplication step.
- Or a different dataset with a clear licence and known sources. Choosing one is your decision. None was evaluated here.

Not verified: image quality, wrong labels, watermarks and exact duplicates. All need the images, which need a Kaggle account.
