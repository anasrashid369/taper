/*
 * What the meal camera can guess. A photo cannot tell whole from skimmed milk, or rice boiled with
 * or without oil, so the camera guesses a visual dish and the user then picks the exact food from
 * the sourced table (`foods`, ids in FOOD_TABLE) and the portion. Calories only ever come from the table.
 * `prompts` are the text the image model compares the photo with (embeddings are precomputed).
 */
export interface VisualDish {
  id: string;
  name: string;
  prompts: string[];
  foods: string[];
}

export const VISUAL_DISHES: readonly VisualDish[] = [
  { id: 'roti', name: 'Roti / chapati', prompts: ['roti', 'chapati, a round flat Indian bread'], foods: ['fdc-171844', 'fdc-174075'] },
  { id: 'naan', name: 'Naan', prompts: ['naan bread', 'naan, a leavened flatbread from a tandoor'], foods: ['fdc-2707613'] },
  { id: 'paratha', name: 'Paratha', prompts: ['paratha', 'paratha, a flaky layered pan-fried flatbread'], foods: ['fdc-2707715'] },
  { id: 'puri', name: 'Puri', prompts: ['puri', 'puri, a small puffed deep-fried bread'], foods: ['fdc-2707714'] },
  { id: 'bread', name: 'Bread', prompts: ['slices of bread', 'a loaf of sliced bread'], foods: ['fdc-2707598', 'fdc-2707709'] },
  { id: 'rice', name: 'Plain rice', prompts: ['a plate of plain white rice', 'boiled rice'], foods: ['fdc-2708408', 'fdc-2708404', 'fdc-2708414'] },
  { id: 'biryani', name: 'Biryani', prompts: ['biryani', 'biryani, a spiced rice dish with meat'], foods: ['fdc-2706538', 'fdc-2706490', 'fdc-2708985'] },
  { id: 'pilaf', name: 'Pilau / pilaf', prompts: ['pilaf', 'pulao rice'], foods: ['fdc-2709077'] },
  { id: 'dal', name: 'Dal', prompts: ['dal', 'dal, a lentil curry'], foods: ['fdc-2707427', 'fdc-2707431', 'fdc-172421'] },
  { id: 'chana', name: 'Chickpeas / chana', prompts: ['chana masala', 'a chickpea curry'], foods: ['fdc-2707415', 'fdc-2707416', 'fdc-2709632'] },
  { id: 'rajma', name: 'Kidney beans / rajma', prompts: ['rajma', 'a red kidney bean curry'], foods: ['fdc-2707380', 'fdc-2707381'] },
  { id: 'roast-chicken', name: 'Roast chicken', prompts: ['roast chicken', 'grilled chicken breast'], foods: ['fdc-2705956', 'fdc-2706030'] },
  { id: 'chicken-curry', name: 'Chicken curry', prompts: ['chicken curry', 'chicken karahi'], foods: ['fdc-2706437'] },
  { id: 'beef-curry', name: 'Meat curry', prompts: ['beef curry', 'mutton curry'], foods: ['fdc-2706388', 'fdc-2705908'] },
  { id: 'kebab', name: 'Kebab', prompts: ['chicken kebab skewers', 'seekh kebab'], foods: ['fdc-2706783'] },
  { id: 'keema', name: 'Mince / keema', prompts: ['keema, a minced meat curry', 'cooked minced meat'], foods: ['fdc-172544', 'fdc-171794'] },
  { id: 'egg-boiled', name: 'Boiled egg', prompts: ['boiled eggs', 'a hard-boiled egg cut in half'], foods: ['fdc-2707154', 'fdc-172183'] },
  { id: 'egg-fried', name: 'Fried egg', prompts: ['a fried egg', 'fried eggs sunny side up'], foods: ['fdc-2707158'] },
  { id: 'omelette', name: 'Omelette', prompts: ['an omelette', 'a folded omelette'], foods: ['fdc-172185'] },
  { id: 'fish', name: 'Cooked fish', prompts: ['a cooked fish fillet', 'baked salmon'], foods: ['fdc-175177', 'fdc-2706286'] },
  { id: 'fish-curry', name: 'Fish curry', prompts: ['fish curry'], foods: ['fdc-2706460'] },
  { id: 'tuna', name: 'Tuna', prompts: ['canned tuna', 'tuna flakes'], foods: ['fdc-171986'] },
  { id: 'milk', name: 'Milk', prompts: ['a glass of milk'], foods: ['fdc-2705385', 'fdc-2705386', 'fdc-2705387', 'fdc-171269'] },
  { id: 'yoghurt', name: 'Yoghurt', prompts: ['a bowl of plain yoghurt', 'dahi, plain yogurt'], foods: ['fdc-171284', 'fdc-170886', 'fdc-2705424', 'fdc-170903'] },
  { id: 'paneer', name: 'Paneer', prompts: ['paneer cubes', 'paneer, an Indian cheese'], foods: ['fdc-2705740'] },
  { id: 'palak-paneer', name: 'Palak paneer', prompts: ['palak paneer', 'spinach curry with paneer'], foods: ['fdc-2709631'] },
  { id: 'cheese', name: 'Cheese', prompts: ['slices of cheddar cheese'], foods: ['fdc-2705709'] },
  { id: 'potato', name: 'Potatoes', prompts: ['boiled potatoes'], foods: ['fdc-2709388', 'fdc-2709390'] },
  { id: 'spinach', name: 'Spinach', prompts: ['cooked spinach', 'saag'], foods: ['fdc-168463'] },
  { id: 'veg-curry', name: 'Vegetable curry', prompts: ['a mixed vegetable curry', 'aloo gobi'], foods: ['fdc-2710067'] },
  { id: 'okra', name: 'Okra / bhindi', prompts: ['bhindi, cooked okra'], foods: ['fdc-2709944'] },
  { id: 'salad', name: 'Salad vegetables', prompts: ['a salad of tomato, cucumber and onion', 'a green salad'], foods: ['fdc-2709719', 'fdc-2709784', 'fdc-2709795', 'fdc-2709789'] },
  { id: 'banana', name: 'Banana', prompts: ['a banana', 'bananas'], foods: ['fdc-2709224'] },
  { id: 'apple', name: 'Apple', prompts: ['an apple', 'apples'], foods: ['fdc-2709215'] },
  { id: 'orange', name: 'Orange', prompts: ['an orange, the fruit', 'oranges'], foods: ['fdc-2709171'] },
  { id: 'mango', name: 'Mango', prompts: ['a mango', 'sliced mango'], foods: ['fdc-2709242'] },
  { id: 'dates', name: 'Dates', prompts: ['dates, the dried fruit'], foods: ['fdc-171726', 'fdc-168191'] },
  { id: 'grapes', name: 'Grapes', prompts: ['grapes'], foods: ['fdc-2709237'] },
  { id: 'guava', name: 'Guava', prompts: ['a guava fruit'], foods: ['fdc-2709238'] },
  { id: 'watermelon', name: 'Watermelon', prompts: ['watermelon slices'], foods: ['fdc-2709270'] },
  { id: 'porridge', name: 'Oatmeal / porridge', prompts: ['a bowl of oatmeal porridge'], foods: ['fdc-2708383', 'fdc-2708381', 'fdc-2708489'] },
  { id: 'cornflakes', name: 'Corn flakes', prompts: ['a bowl of corn flakes cereal'], foods: ['fdc-2708453'] },
  { id: 'samosa', name: 'Samosa', prompts: ['samosas', 'a samosa, a fried triangular pastry'], foods: ['fdc-2708730'] },
  { id: 'pakora', name: 'Pakora', prompts: ['pakoras', 'pakora, deep-fried vegetable fritters'], foods: ['fdc-2710066'] },
  { id: 'nuts', name: 'Nuts', prompts: ['almonds', 'roasted peanuts'], foods: ['fdc-2707489', 'fdc-2707519'] },
  { id: 'peanut-butter', name: 'Peanut butter', prompts: ['a jar of peanut butter', 'peanut butter on toast'], foods: ['fdc-2707537'] },
  { id: 'chai', name: 'Tea with milk', prompts: ['a cup of chai, tea with milk'], foods: ['fdc-2710506'] },
  { id: 'black-tea', name: 'Black tea', prompts: ['a cup of black tea'], foods: ['fdc-2710488'] },
  { id: 'coffee', name: 'Black coffee', prompts: ['a cup of black coffee'], foods: ['fdc-2710375'] },
  { id: 'cola', name: 'Cola', prompts: ['a glass of cola', 'a can of cola'], foods: ['fdc-2710541', 'fdc-2710542'] },
  { id: 'orange-juice', name: 'Orange juice', prompts: ['a glass of orange juice'], foods: ['fdc-2709187'] },
];
