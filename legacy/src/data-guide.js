/* Guide content. Blocks: p (paragraph), ul (bullets), table {h:[], r:[[]]} */
const GUIDE = [
  { id: 'how', title: 'How the plan works', blocks: [
    { t: 'p', x: 'You are 184 cm and 59 kg (BMI about 17.4), so the plan is a lean bulk: eat about 2,800 kcal a day, lift four days a week, and gain slowly enough that most of the new weight is muscle.' },
    { t: 'table', h: ['Phase', 'Months', 'Weight', 'Training'], r: [
      ['1. Beginner', '0-6', '59 to 64-65 kg', 'Upper/lower, 4 days'],
      ['2. Intermediate', '6-18', '65 to 70-71 kg', 'Upper/lower, more sets'],
      ['3. Advanced and cut', '18-36', '70-71 to 74-78 kg', '5-day split, then a cut']] },
    { t: 'p', x: 'Move from Phase 1 to Phase 2 when you cannot add reps or weight on your main lifts for three weeks in a row, even though you eat and sleep well. Rough strength markers at that point are a bench press of 55-60 kg for 5 reps, a squat of 80 kg for 5, and 6-8 strict pull-ups. They are guides, not deadlines. The Progress tab tracks them for you.' },
    { t: 'p', x: 'The timeline assumes you are a natural beginner who trains and eats consistently. Genetics can move it by a few months either way.' }
  ] },
  { id: 'cal', title: 'Calories and protein', blocks: [
    { t: 'p', x: 'Start at about 2,800 kcal a day, roughly 300 kcal above your estimated maintenance of 2,500 kcal. A small surplus adds less fat, but the scale moves more slowly. The maintenance figure is an estimate, so trust your weekly weight average over it.' },
    { t: 'table', h: ['Nutrient', 'Daily target', 'Notes'], r: [
      ['Calories', 'About 2,800 kcal', 'Adjust every 3 weeks'],
      ['Protein', '120-150 g', 'About 2 g per kg; raise as you gain'],
      ['Fat', '55-80 g', 'At most 20 g per meal'],
      ['Carbohydrate', '380-440 g', 'Rice, roti, oats, bananas, milk']] },
    { t: 'ul', x: [
      'Gaining less than 0.15 kg a week for 3 weeks in months 0-6: add 150-200 kcal a day.',
      'Gaining more than 0.3 kg a week after month 2: remove about 150 kcal, because the extra is probably fat.',
      'Every 5 kg you gain: add about 150-200 kcal, because a heavier body burns more.',
      'If your waist grows faster than your chest and arms, cut 200 kcal.',
      'Healthy gain: 0.15-0.25 kg a week in months 0-6, 0.1-0.15 in months 6-18, 0.05-0.1 after that.'] }
  ] },
  { id: 'eat', title: 'Eating more without feeling full', blocks: [
    { t: 'p', x: 'The biggest fix is to eat on a schedule and drink part of your calories, so you are not relying on appetite.' },
    { t: 'ul', x: [
      'Eat six times a day: three meals and three snacks, about every three hours, with phone alarms. Eat even when you are not hungry, and keep each meal moderate.',
      'Drink calories. A shake of 400 ml low-fat milk, 2 bananas and 40 g oats is about 565 kcal and 22 g protein, with only 9 g of fat. A tablespoon of honey (+60 kcal) or a scoop of whey (+120 kcal, 24 g protein) adds more.',
      'Sip water with meals and drink most of it between meals.',
      'Eat the dense foods first (rice, roti, chicken, eggs) and leave salad and raw vegetables for the end, because fibre fills you quickly.',
      'Choose low-volume, high-calorie foods: white rice, bread, potatoes, dates, bananas, honey, juice and milk.',
      'Add to meals you already eat: an extra roti, a banana with breakfast, a glass of milk at night or 6 dates before training add 150-300 kcal each.',
      'Have a carbohydrate snack 1-2 hours before training and a full meal within 2 hours after.',
      'Track your food for the first two weeks and weigh your rice and chicken until you can judge portions by eye.',
      'Expect the first two to three weeks to feel like a chore. Appetite usually rises once you start lifting.'] }
  ] },
  { id: 'gb', title: 'Eating with no gallbladder', blocks: [
    { t: 'p', x: 'Not having a gallbladder does not stop you building muscle; it only changes how you handle fat. Bile now drips into your intestine steadily instead of being released in a burst, so a large greasy meal can cause bloating, cramps or loose stools. Many people adapt fully over time.' },
    { t: 'ul', x: [
      'Keep fat moderate and spread out: 55-80 g a day and no more than about 20 g in one meal. The Food tab warns you when a meal goes over.',
      'Choose lighter fats: eggs (2 whole plus whites), small amounts of peanut butter or nuts, and 1 tsp of oil per cooked dish.',
      'Limit the usual triggers: deep-fried food, fatty red meat, cream, butter and large amounts of ghee.',
      'Choose lean protein: chicken breast, fish, egg whites, daal, low-fat yoghurt and low-fat milk. If whey bloats you, try whey isolate.',
      'Add new foods one at a time and avoid anything that upsets your stomach for a few weeks before trying it again.',
      'Oats, bananas and rice tend to firm up loose stools.'] },
    { t: 'p', x: 'This is general guidance, not medical advice. If you have loose stools or pain that keeps returning after meals, tell your doctor: bile-related diarrhoea is common after gallbladder removal and can be treated. A dietitian can also check whether you need blood tests for vitamin D or B12.' }
  ] },
  { id: 'lift', title: 'Warm-up, effort and progression', blocks: [
    { t: 'ul', x: [
      'Warm up for 5 minutes on a bike or walking, then do 1-2 light sets of your first exercise.',
      'Stop each set 1-3 reps before you cannot do another rep with good form. On big lifts stay 1-2 reps short. In Phase 2 only the last set of curls, lateral raises and flys goes to 0-1 reps from failure.',
      'Rest 2-3 minutes after big lifts and 60-90 seconds after small ones. The rest timer in the Train tab does this for you.',
      'Progressive overload: when you reach the top of the rep range on every set, add weight next time. 2.5 kg for upper-body lifts and 5 kg for squat and Romanian deadlift. The app shows you the suggested weight.',
      'Spend the first two weeks on light weights and technique.',
      'Take an easy deload week every 6-8 weeks in Phase 2 and 3: same exercises, about 40% fewer sets and slightly lighter weights.',
      'Keep cardio to two easy 20-minute walks a week.'] }
  ] },
  { id: 'sore', title: 'Soreness versus cramps', blocks: [
    { t: 'p', x: 'Almost every beginner is sore in the first weeks. That is not the same as cramping, and the two have different fixes.' },
    { t: 'table', h: ['', 'Soreness (normal)', 'Cramp'], r: [
      ['Feels like', 'Dull, tender ache across the muscle', 'Sudden, sharp, hard knot that you cannot control'],
      ['When', '12-72 hours after training', 'During or after a workout, or at night'],
      ['Lasts', '2-4 days, fading', 'Seconds to a few minutes'],
      ['What helps', 'Walk, light movement, protein, sleep. Train again when it eases.', 'Stop, gently stretch the muscle, massage it, sip water']] },
    { t: 'ul', x: [
      'Prevent soreness from getting out of hand by starting light for two weeks and adding sets slowly.',
      'Prevent cramps by drinking through the day, eating before training, warming up properly, and sleeping well. Add a little salt to your food and keep bananas and milk in your diet.',
      'Loose stools after a heavy meal (which can happen without a gallbladder) cost you water and salts, which makes cramps more likely. Keep fat moderate and drink enough.',
      'See a doctor for sharp joint pain, a pop followed by swelling, swelling or pain in one calf, very dark urine after a hard workout, or cramps that keep returning despite good hydration.'] }
  ] },
  { id: 'look', title: 'Building the look you want', blocks: [
    { t: 'table', h: ['Goal', 'What builds it', 'Hard sets/week (Phase 2+)'], r: [
      ['Wide V-taper', 'Pull-ups, lat pulldown, lateral raise', '12-16 lats, 10-14 side delts'],
      ['Fuller upper chest', 'Incline and flat press, flys', '10-16'],
      ['Thick back', 'Barbell or cable row, Romanian deadlift, face pull', '12-16'],
      ['Bigger arms', 'Incline, EZ-bar and hammer curls, pushdowns', '8-12 biceps, 8-12 triceps'],
      ['Visible lower abs', 'Low body fat plus hanging leg raise, cable crunch', '6-10']] },
    { t: 'ul', x: [
      'Abs show mainly through low body fat, around 10-12%. Ab exercises make them thicker, but you cannot burn fat from one spot.',
      'Do not skip legs. Thin legs under a big upper body look out of proportion.',
      'Stand and sit tall. Shoulders back and a straight upper back make your chest and shoulders look wider straight away.',
      'No exercise makes muscle grow very fast. Instagram exercises are variations that load another part of the same muscle. Use them as swaps, not extra sets. The Plan tab lists the good swaps for every exercise.'] }
  ] },
  { id: 'neck', title: 'Neck, jawline and face', blocks: [
    { t: 'p', x: 'A thicker neck is a real, trainable change: it makes your shoulders look wider and your head look better balanced. Train it twice a week for 5-8 minutes at the end of both upper-body days.' },
    { t: 'ul', x: [
      'Start with only your head weight for 2-3 weeks, then add 1-2.5 kg or a band, in small steps.',
      'Move slowly (about 2 seconds up and 2 seconds down) through a pain-free range, and stop 2-3 reps before failure.',
      'No neck bridges and no heavy weights.',
      'Stop and see a doctor for tingling, numbness, dizziness, or sharp or radiating pain. See a doctor before starting if you have a history of neck or spine problems.',
      'Expect a visibly thicker neck in 6-12 months. Measure it monthly just below the Adam\'s apple.'] },
    { t: 'p', x: 'Your jawline and face look sharper mainly through lower facial fat, a thicker neck, good posture and grooming. By your age the facial bones are almost fully grown and exercises do not reshape them.' },
    { t: 'table', h: ['Change', 'What to do'], r: [
      ['Less facial fat', 'The jaw shows most at 10-13% body fat. The face can look rounder while gaining; that is normal.'],
      ['Thicker neck and traps', 'The neck routine from month 1.'],
      ['Head posture', 'Chin tucks daily (10 reps, hold 5 seconds), plus rows and face pulls.'],
      ['Less puffiness', 'Sleep 7-9 hours, drink water, go easy on salty food late at night.'],
      ['Skin', 'Gentle cleanser, moisturiser and sunscreen daily. See a dermatologist for acne.'],
      ['Hair and beard', 'A haircut for your face shape and a neat beard line along the jaw. A good barber helps most.'],
      ['Teeth and bite', 'An orthodontist can change your smile and lower face.']] },
    { t: 'p', x: 'What has no good evidence: face exercises, jaw trainers and mewing do not change bone or fat in adults (mewing is harmless, but do not expect a new jawline). Chewing hard gum for hours can cause jaw pain and headaches, so skip it. Fat cannot be burned from the face alone. Exercises and taping cannot change the shape or alignment of your nose. Only surgery changes that, and a qualified plastic surgeon or ENT specialist can tell you what is realistic. If breathing through your nose is hard, an ENT check is worthwhile.' },
    { t: 'p', x: 'Online before-and-after photos often differ in lighting, angle, flexing and filters. Compare yourself with your own monthly photos, taken the same way each time.' }
  ] },
  { id: 'sleep', title: 'Sleep, recovery and measuring', blocks: [
    { t: 'ul', x: [
      'Sleep 7-9 hours at a regular time. Muscle grows while you rest.',
      'Drink 2.5-3 litres of water a day, mostly between meals.',
      'Weigh yourself every morning after the toilet and before eating. Judge by the weekly average.',
      'Take front, side and back photos on day 1, then once a month in the same light and pose.',
      'Measure waist (at the navel), chest, upper arm, shoulders and neck every 4 weeks.',
      'Log every set so you can see progress even when the scale does not move.'] }
  ] },
  { id: 'supp', title: 'Supplements (optional)', blocks: [
    { t: 'ul', x: [
      'Whey protein helps you reach your protein target easily. Use isolate if regular whey bloats you.',
      'Creatine monohydrate, 3-5 g a day, is well studied and safe for healthy adults.',
      'Skip steroids, SARMs, fat burners and "testosterone boosters". They are risky and you do not need them for this goal.'] }
  ] },
  { id: 'mistakes', title: 'Common mistakes', blocks: [
    { t: 'ul', x: [
      'Training hard but eating 2,000-2,300 kcal a day.',
      'Changing the programme every two weeks instead of sticking with one for 8-12 weeks.',
      'Lifting too heavy with bad form to impress others.',
      'Skipping legs, or doing only chest and biceps.',
      'Sleeping 5-6 hours and wondering why progress is slow.',
      'A dirty bulk of fast food and sweets, which adds fat and upsets a stomach without a gallbladder.',
      'Comparing yourself to influencers, many of whom use steroids.',
      'Doing lots of cardio, which burns the surplus you are trying to build.'] }
  ] },
  { id: 'doctor', title: 'When to see a doctor', blocks: [
    { t: 'ul', x: [
      'Severe pain in the upper right abdomen, fever, or yellowing of the skin or eyes: seek care urgently.',
      'Repeated diarrhoea, bloating or pain after meals for more than a few weeks.',
      'You still cannot gain weight after 6-8 weeks, even after adding 200-300 kcal a day. Ask for basic blood tests (thyroid, vitamin D, B12, blood sugar).',
      'Chest pain, fainting or unusual breathlessness during training.'] },
    { t: 'p', x: 'A basic check-up before you start in January is a sensible idea, and it gives you baseline blood results. This is general guidance, not medical advice.' }
  ] },
  { id: 'gloss', title: 'Glossary', blocks: [
    { t: 'table', h: ['Term', 'Meaning'], r: [
      ['Rep', 'One full lift of the weight, up and down.'],
      ['Set', 'A group of reps without a rest, such as 10 reps.'],
      ['3 x 8-10', '3 sets of 8 to 10 reps each.'],
      ['Working set', 'A set that is hard enough to count, not a warm-up.'],
      ['Failure', 'The point where you cannot do another rep with good form.'],
      ['Progressive overload', 'Doing a little more over time: more weight or more reps.'],
      ['Deload', 'An easy week with fewer sets to let your body recover.'],
      ['Surplus', 'Eating more calories than you burn, so you can gain weight.'],
      ['e1RM', 'Estimated one-rep max, calculated from a set of reps with a given weight.'],
      ['Compound lift', 'A lift that works many muscles (squat, bench, row).'],
      ['Isolation lift', 'A lift that works one muscle (curl, lateral raise).']] }
  ] }
];
