# Food data

The food search on `/food` uses a table of 89 foods built from **USDA FoodData Central**. Every calorie, protein, fat and carbohydrate value, and every serving weight, is copied by a script from the USDA download files. None is typed by hand.

## Source and licence

- U.S. Department of Agriculture, Agricultural Research Service. *FoodData Central*, 2019. fdc.nal.usda.gov.
- The FDC API guide says: "USDA FoodData Central data are in the public domain and they are not copyrighted. They are published under CC0 1.0 Universal (CC0 1.0)". It asks users to list FoodData Central as the source.
- Datasets used:
  - **SR Legacy**, April 2018 (`FoodData_Central_sr_legacy_food_csv_2018-04.zip`, sha256 `b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0`). Used for plain ingredients.
  - **FNDDS 2021-2023**, October 2024 release (`FoodData_Central_survey_food_csv_2024-10-31.zip`, sha256 `5ccc25ec2777a8982fbb61378a42f415316173eb11e48c9a8ba4cb19f5a4f29c`). Used for foods as eaten, including dishes such as biryani, dal and curries.

The downloads are not in the repo.

## How the table is made

1. `packages/core/scripts/food-selection.json` lists the chosen FDC ids. For each one it gives our display name, extra search words (including Urdu names such as *anda*, *dahi*, *chana*) and which USDA serving to offer first.
2. `node packages/core/scripts/build-food-table.mjs <sr-csv-dir> <fndds-csv-dir>` reads the CSVs and writes `packages/core/src/data/food-table.ts`. Each food keeps its FDC id, dataset and USDA description, and the app shows these under the food.
3. Values are per 100 g, as published. A serving is a USDA household measure, such as "1 piece = 68 g" or "1 cup = 196 g", or grams typed in. For each entry the server works out the nutrition again from the table, so the browser only sends the food, serving and amount.

To add a food: add its FDC id to the selection file, run the script, and run `npm test -w @taper/core`. The tests check every food has all four values, that the energy roughly matches 4/4/9 kcal per gram, and that each food has a default serving.

## Limits

- **Recipes vary.** FNDDS dishes are standard US survey recipes. Home-cooked curries, biryani and parathas vary a lot, mostly with the oil and ghee used, so the page calls them estimates.
- **Missing dishes.** Neither dataset has haleem, nihari, karahi, korma, chicken tikka, seekh kebab, kheer, halwa, lassi or raita. People can log these with **Add your own food**, using values from a label or recipe. These entries are marked "your values".
- **Paneer.** FNDDS "Cheese, paneer" (FDC 2705740) lists 22.46 g carbohydrate per 100 g, more than most paneer labels. It is kept as published, with a note in the app.
- **Protein powder.** SR Legacy "Beverages, Protein powder whey based" (FDC 173180) is generic. Brands differ, and the app says so.
- **Fat and carbs in your own foods** count as 0 when left blank. Only calories and protein are required.

## Not changed: the meal-plan food list

`packages/core/src/data/foods.ts` (`FOODS`) predates this table. It was carried over from the v0 app and has **no recorded source**: its values are not verified. The lean-bulk meal plan and the demo data use it. Replacing it with sourced values would change the meal plan's numbers, which counts as a coaching change, so it is left as it is and listed in `docs/LATER.md` for a decision.
