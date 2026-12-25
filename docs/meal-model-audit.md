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

## Update, 26 December 2026: author's permission and image check

**Verdict unchanged: no-go.**

After the audit, the author was asked on Kaggle for permission. She replied that the images are original and that the app may use them, with credit optional, but that she can't add a licence to the dataset page for now. The dataset was then downloaded with a Kaggle account (1.98 GB, 14,732 files, the same as the file list) and kept outside the repo. The 8,151 originals were checked with a script: Pillow for format, size and EXIF, SHA-256 for exact copies, perceptual hash (distance ≤ 4) for near copies. Sample grids of 30 originals per class were also inspected by eye.

What the images show:

- **Most look like web images, not photos from one person.**
  - 3,870 originals have a short side under 300 px.
  - The most common sizes are 225×225 (484 files), 183×275 (328), 300×168 (285), 275×183 (272) and 259×194 (189). These match the thumbnail sizes image-search sites serve. 234 files are 50×50.
  - There are 1,398 different image sizes.
  - Formats: JPEG 8,074, PNG 62, WebP 14, MPO 1. Some PNGs are palette images with transparency, which cameras don't produce.
- **Camera details don't fit a single photographer.** Only 196 of the 8,151 originals record a camera make. They span at least 15 models across Apple, Canon, Nikon, Panasonic and Kodak, from about 2005 to about 2019, among them an iPhone 4, a Canon PowerShot SD500, a Kodak Z612 and a Panasonic GH5. 86 files name "Google" as the software, and others name Photoshop, Lightroom or Picasa.
- **Visible watermarks and other owners' marks.**
  - In the `nihari` sample, one image is captioned "NIHARI RECIPE - CHEF FAUZIA" with a KFoods logo.
  - Others carry a "HALAL" badge or Urdu advertising graphics.
  - In the `samosa` sample, one image is marked "© Josi Pansi 2012".
- **One class appears to come from another dataset.** All 60 `samosa` originals are named `image_N.jpg` and have a longest side of exactly 512 px. That fits the Food-101 format, whose images come from a third-party site. The match is not verified.
- **Duplicates.**
  - 245 groups of exact copies (520 files), 23 of them spanning two classes.
  - 1,142 near-duplicate pairs, 109 of them across classes, which suggests some wrong or double labels.
- 1 file could not be opened.

Why this keeps the verdict at no-go: the author can only give permission for photos she owns. The evidence above says many were collected from other sites, some of which are marked with their owner's name. Her permission doesn't cover those photos, and nothing in the files shows which ones are hers. A model trained on the set, and shipped in a public app, would rest on images we have no right to use.

What would still change the verdict: a dataset, from this author or anyone, where every image is the uploader's own or carries a licence such as CC BY, and where sources are recorded per image.

Not verified:
- whether any part of the set is the author's own photography
- the Food-101 match
- label accuracy beyond the sample grids
