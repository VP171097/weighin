// Meal and workout plans for each pace, from the family meal plan doc.
// Food rules for everyone: no seafood, no brinjal, no curd (or raita, chaas, lassi, kadhi);
// no non-veg or eggs on Tuesday and Saturday; chicken and egg curries at dinner only.
import type { Diet, PlanKey } from './model'
export type { Diet, Place } from './model'

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
export type Day = (typeof DAYS)[number]
export const VEG_DAYS: Day[] = ['Tue', 'Sat']
export const todayDay = (): Day => DAYS[(new Date().getDay() + 6) % 7]
export const isNonVeg = (s: string) => /chicken|keema|omelette|\beggs?\b|\begg-white/i.test(s)

export interface Meal { slot: string; time: string; dish: string }

const ROUTINE = {
  wake: 'Warm water (lemon or soaked methi) + 5 soaked almonds + 2 walnut halves',
  fruit: '1 fruit: apple, guava, papaya, orange, pear or a small banana',
  bed: 'Optional: warm toned milk with haldi, no sugar',
}

type Menu = Record<Day, [string, string, string, string]> // breakfast, lunch, snack, dinner

const BALANCED: Menu = {
  Mon: ['Vegetable oats upma + boiled eggs', 'Roti + moong dal + lauki sabzi + salad', 'Roasted chana + green tea', 'Home-style chicken curry (less oil) + roti + sautéed veggies'],
  Tue: ['2 moong dal chilla + mint chutney', 'Roti + rajma + cucumber-onion salad', 'Sprouts chaat (lemon, onion, tomato)', 'Paneer bhurji + sautéed capsicum-beans + roti'],
  Wed: ['Vegetable omelette + 1 multigrain toast', 'Roti + arhar dal + mixed veg (no brinjal) + salad', 'Roasted makhana + tea', 'Chicken tikka (tandoori or air-fried) + big salad + clear veg soup'],
  Thu: ['Vegetable daliya (savoury)', 'Rice + chole + salad', 'Roasted chana or 1 fruit', 'Chicken soup + stir-fried veggies + roti'],
  Fri: ['Besan chilla stuffed with paneer and veggies', 'Roti + mixed dal + bhindi sabzi + salad', 'Sprouts chaat + green tea', 'Egg curry + roti + salad'],
  Sat: ['3 idli + sambar (no brinjal) + coconut chutney (1 tbsp)', 'Roti + kala chana curry + salad', 'Roasted makhana + green tea', 'Paneer tikka + vegetable soup + sautéed veggies'],
  Sun: ['1 gobhi or paneer paratha (little ghee) + boiled eggs', 'Matar paneer + rice + salad (relaxed meal)', 'Fruit chaat or roasted chana', 'Grilled chicken + sautéed veggies + clear soup'],
}

const STRICT: Menu = {
  Mon: ['Omelette (1 whole egg + 2 whites) with veggies + 1 multigrain toast', '2 roti + moong dal + lauki sabzi + salad', '30 g roasted chana + green tea', 'Chicken curry (150 g) + big salad + sautéed veggies'],
  Tue: ['2 moong dal chilla stuffed with paneer', '2 roti + rajma (small bowl) + salad', 'Sprouts chaat', 'Paneer bhurji (100 g) + sautéed capsicum-beans'],
  Wed: ['Small bowl oats upma + 2 boiled eggs', '2 roti + arhar dal + mixed veg + salad', 'Roasted makhana + green tea', 'Chicken tikka (150 g) + salad + clear soup'],
  Thu: ['Vegetable daliya + 1 glass toned milk', '2 roti + chole (small bowl) + salad', '1 fruit', 'Chicken soup with shredded chicken + stir-fried veggies'],
  Fri: ['Besan chilla stuffed with paneer', '2 roti + mixed dal + bhindi + salad', 'Sprouts chaat', 'Egg curry (3 eggs) + sautéed veggies'],
  Sat: ['3 idli + sambar (no brinjal)', '2 roti + kala chana + salad', 'Roasted makhana', 'Paneer tikka (100 g) + vegetable soup'],
  Sun: ['Vegetable poha (small) + 2 boiled eggs', '1 cup rice + dal + sabzi + salad', '1 fruit', 'Grilled chicken (150 g) + sautéed veggies + soup'],
}

/* ---------- diet modes ---------- */
export const DIETS: { id: Diet; label: string; hint: string }[] = [
  { id: 'both', label: 'Both', hint: 'Veg on Tue & Sat' },
  { id: 'veg', label: 'Veg', hint: 'No meat, no eggs' },
  { id: 'nonveg', label: 'Non-veg', hint: 'Mixed, any day' },
]
type Patch = Partial<Record<Day, Partial<Record<0 | 1 | 2 | 3, string>>>>
const PATCHES: Record<'balanced' | 'strict', Record<'veg' | 'nonveg', Patch>> = {
  balanced: {
    veg: {
      Mon: { 0: 'Vegetable oats upma + roasted peanuts (1 tbsp)', 3: 'Soya chunks curry + roti + sautéed veggies' },
      Wed: { 0: 'Vegetable poha with peanuts and peas', 3: 'Paneer or tofu stir-fry + big salad + clear veg soup' },
      Thu: { 3: 'Thick mixed dal soup + stir-fried veggies + roti' },
      Fri: { 3: 'Matar mushroom curry + roti + salad' },
      Sun: { 0: '1 gobhi or paneer paratha (little ghee) + sprouts salad', 3: 'Palak paneer + sautéed veggies + clear soup' },
    },
    nonveg: {
      Tue: { 0: 'Egg bhurji (2 eggs) + 1 multigrain toast', 3: 'Chicken keema with peas + roti + salad' },
      Wed: { 1: 'Roti + egg curry + salad' },
      Thu: { 0: 'Vegetable daliya (savoury) + boiled eggs' },
      Sat: { 0: '3 idli + sambar (no brinjal) + boiled eggs', 3: 'Grilled chicken + vegetable soup + sautéed veggies' },
      Sun: { 1: 'Chicken curry + rice + salad (relaxed meal)', 3: 'Paneer tikka + sautéed veggies + clear soup' },
    },
  },
  strict: {
    veg: {
      Mon: { 0: 'Paneer bhurji (75 g) with veggies + 1 multigrain toast', 3: 'Soya chunks curry (40 g dry) + big salad + sautéed veggies' },
      Wed: { 0: 'Small bowl oats upma + roasted chana (20 g)', 3: 'Tofu tikka (150 g) + salad + clear soup' },
      Thu: { 3: 'Thick moong dal soup + paneer cubes (50 g) + stir-fried veggies' },
      Fri: { 3: 'Matar mushroom (small bowl) + sautéed veggies + sprouts salad' },
      Sun: { 0: 'Vegetable poha (small) + sprouts salad', 3: 'Grilled paneer (100 g) + sautéed veggies + soup' },
    },
    nonveg: {
      Tue: { 0: 'Omelette (1 whole egg + 3 whites) + 1 multigrain toast', 3: 'Chicken keema (150 g) with peas + sautéed veggies' },
      Thu: { 0: 'Vegetable daliya + 2 boiled eggs' },
      Sat: { 0: '3 idli + sambar (no brinjal) + 2 boiled egg whites', 3: 'Grilled chicken (150 g) + vegetable soup' },
      Sun: { 1: '1 cup rice + chicken curry (100 g) + salad' },
    },
  },
}
export function menuFor(pace: PlanKey, diet: Diet): Menu {
  const base = pace === 'strict' ? STRICT : BALANCED
  if (diet === 'both') return base
  const patch = PATCHES[pace === 'strict' ? 'strict' : 'balanced'][diet], out = { ...base }
  for (const d of DAYS) { const p = patch[d]; if (p) { const row = [...out[d]] as Menu[Day]; for (const [i, v] of Object.entries(p)) row[+i as 0] = v as string; out[d] = row } }
  return out
}
/** "Both" with some days flipped: a veg day takes the non-veg menu's row for that day, and a non-veg day the veg row. */
export function effectiveMenu(pace: PlanKey, diet: Diet, swaps: readonly string[] = []): Menu {
  const base = menuFor(pace, diet)
  if (diet !== 'both' || !swaps.length) return base
  const veg = menuFor(pace, 'veg'), nonveg = menuFor(pace, 'nonveg'), out = { ...base }
  for (const d of DAYS) if (swaps.includes(d)) out[d] = base[d].some(isNonVeg) ? veg[d] : nonveg[d]
  return out
}

export const NEVER_FOR: Record<Diet, string[]> = {
  both: ['Seafood: fish, prawns, crab, any seafood', 'Brinjal (baingan), including in sambar or mixed sabzi', 'Curd and anything made from it: raita, chaas, lassi, kadhi, hung curd, shrikhand', 'Non-veg and eggs on Tuesday and Saturday', 'Chicken and egg curries at dinner only; eggs at breakfast on Mon, Wed and Sun'],
  veg: ['Seafood, chicken, eggs and all other non-veg', 'Brinjal (baingan), including in sambar or mixed sabzi', 'Curd and anything made from it: raita, chaas, lassi, kadhi, hung curd, shrikhand', 'Get protein from paneer, soya, tofu, dal, chana and sprouts at every meal'],
  nonveg: ['Seafood: fish, prawns, crab, any seafood', 'Brinjal (baingan), including in sambar or mixed sabzi', 'Curd and anything made from it: raita, chaas, lassi, kadhi, hung curd, shrikhand', 'Chicken and eggs allowed any day; keep chicken to 1 serving a day and cook it grilled, tandoori or in a light curry'],
}
export function portionsFor(p: PacePlan, diet: Diet): [string, string][] {
  if (diet !== 'veg') return p.portions
  const soya = p === MEAL_PLANS.gentle ? ['25 g dry', '100 g'] : ['35–40 g dry', '150 g']
  return p.portions.flatMap(([k, v]): [string, string][] => /^Chicken/.test(k) ? [['Soya chunks', soya[0]], ['Tofu', soya[1]]] : /^Eggs/.test(k) ? [] : [[k, v]])
}

export interface PacePlan {
  pace: string; deficit: string; example: string; protein: string; water: string
  menu: Menu; dinnerBy: string; portions: [string, string][]; rules: string[]
}

export const MEAL_PLANS: Record<PlanKey, PacePlan> = {
  gentle: {
    pace: '~0.35 kg a week', deficit: 'about 400 kcal a day below maintenance', example: 'Add sex, height and birth year in Settings for your own number',
    protein: '75–85 g a day', water: '2.5–3 L a day', menu: BALANCED, dinnerBy: '8:00 pm',
    portions: [['Roti (medium, no ghee)', '1–1.5 per meal'], ['Cooked rice', '¾ cup'], ['Dal / rajma / chole', '1 bowl (150 ml)'], ['Chicken (boneless, cooked)', '100 g'], ['Eggs', '1–2'], ['Paneer', '75 g'], ['Sabzi', '1 bowl'], ['Salad', 'unlimited'], ['Oil + ghee', '3–4 tsp for the whole day']],
    rules: ['Never go below 1,300 kcal a day', 'Tea or coffee: max 2 cups, no sugar or ½ tsp', 'One relaxed meal a week (Sunday lunch), normal portion', 'Swap namkeen and biscuits for roasted chana, makhana or sprouts'],
  },
  standard: {
    pace: '~0.55 kg a week', deficit: 'about 600 kcal a day below maintenance', example: 'Add sex, height and birth year in Settings for your own number',
    protein: '110–120 g a day', water: '3.5 L a day', menu: BALANCED, dinnerBy: '8:00 pm',
    portions: [['Roti (medium, no ghee)', '2 per meal'], ['Cooked rice', '1 cup'], ['Dal / rajma / chole', '1 bowl (200 ml)'], ['Chicken (boneless, cooked)', '150 g'], ['Eggs', '2–3'], ['Paneer', '100 g'], ['Sabzi', '1.5 bowls'], ['Salad', 'unlimited'], ['Oil + ghee', '3–4 tsp for the whole day']],
    rules: ['Tea or coffee: max 2 cups, no sugar or ½ tsp', 'Fill half the plate with salad and sabzi first', 'One relaxed meal a week (Sunday lunch), normal portion', 'No maida, fried snacks or cold drinks'],
  },
  strict: {
    pace: '~0.75 kg a week', deficit: 'about 800 kcal a day below maintenance', example: 'Add sex, height and birth year in Settings for your own number',
    protein: '120–130 g a day', water: '3.5 L a day', menu: STRICT, dinnerBy: '7:30 pm',
    portions: [['Roti (medium, no ghee)', '2 at lunch, none at dinner (max 4 a day)'], ['Cooked rice', 'Sunday lunch only, 1 cup'], ['Dal / rajma / chole', '1 small bowl'], ['Chicken (boneless, cooked)', '150 g'], ['Eggs', '3 (breakfast: 1 whole + 2 whites)'], ['Paneer', '100 g'], ['Sabzi', '2 bowls'], ['Salad', 'unlimited'], ['Oil + ghee', '3 tsp for the whole day']],
    rules: ['Zero sugar: none in tea, no mithai, biscuits or juice', 'Dinner is protein + vegetables only, finished by 7:30 pm', 'No paratha, poori, bread or maida', 'No relaxed meal for the first 8 weeks', 'Never go below 1,600 kcal a day; if dizzy or weak, switch to Standard'],
  },
}

export function dayMeals(p: PacePlan, d: Day, menu: Menu = p.menu): Meal[] {
  const [b, l, s, dn] = menu[d]
  return [
    { slot: 'On waking', time: '6:30 am', dish: ROUTINE.wake },
    { slot: 'Breakfast', time: '8–9 am', dish: b },
    { slot: 'Mid-morning', time: '11 am', dish: p === MEAL_PLANS.strict ? '1 fruit (skip on Thursday)' : ROUTINE.fruit },
    { slot: 'Lunch', time: '1–2 pm', dish: l },
    { slot: 'Evening snack', time: '5 pm', dish: s },
    { slot: 'Dinner', time: `by ${p.dinnerBy}`, dish: dn },
    { slot: 'Bedtime', time: '', dish: ROUTINE.bed },
  ]
}

export const NEVER = ['Seafood: fish, prawns, crab, any seafood', 'Brinjal (baingan), including in sambar or mixed sabzi', 'Curd and anything made from it: raita, chaas, lassi, kadhi, hung curd, shrikhand', 'Non-veg and eggs on Tuesday and Saturday', 'Chicken and egg curries at dinner only; eggs at breakfast on Mon, Wed and Sun']
export const SWAPS = [
  ['Breakfast', 'Poha with peanuts and peas, vegetable dosa, sprouts sandwich on multigrain bread'],
  ['Veg protein', 'Soya chunks curry, palak paneer, matar paneer, chana dal, tofu bhurji'],
  ['Non-veg (dinner)', 'Egg bhurji, chicken keema with peas, grilled chicken salad, egg-white omelette'],
  ['Sabzi', 'Lauki, tori, tinda, bhindi, beans, gobhi, cabbage, palak, methi, mushroom, capsicum'],
]

/* ---------- workouts ---------- */
export interface WorkoutPlan {
  who: string; steps: string; strengthPerWeek: string
  phases: [string, string][]; week: Record<Day, string>
  circuits: { name: string; note: string; moves: string[] }[]
}

const STRENGTH_A = ['Bodyweight squats × 15', 'Push-ups × 10 (knees down if needed)', 'Reverse lunges × 10 each leg', 'Glute bridges × 15', 'Plank 30–45 sec']
const STRENGTH_B = ['Step-ups on stairs × 12 each leg', 'Backpack rows (bag of books) × 12', 'Wall sit 30–45 sec', 'Mountain climbers × 20', 'Superman hold × 10']

export const WORKOUTS: Record<PlanKey, WorkoutPlan> = {
  gentle: {
    who: 'Knee-friendly, low impact', steps: '5,000 → 9,000 steps a day', strengthPerWeek: '3 short sessions a week',
    phases: [['Weeks 1–4', '20–30 min comfortable walk (can split morning + evening), ~5,000 steps'], ['Weeks 5–12', '35–40 min, ~7,000 steps; walk a little faster for the middle 10 min'], ['Week 13 on', '40–50 min, 8,000–9,000 steps; add 5 min slow stair climbing if knees are fine']],
    week: { Mon: 'Walk + strength (15–20 min)', Tue: 'Walk + 10 min stretching', Wed: 'Walk + strength (15–20 min)', Thu: 'Walk + 10 min stretching', Fri: 'Walk + strength (15–20 min)', Sat: 'Long walk (45 min), together if you can', Sun: 'Rest, or easy 20 min walk + stretching' },
    circuits: [{ name: 'Strength', note: '2 rounds, rest as needed; 3 rounds after week 4. No jumping or deep squats.', moves: ['Chair sit-to-stand × 10', 'Wall push-ups × 10', 'Standing calf raises holding a chair × 12', 'Side leg raises holding a chair × 10 each leg', 'Glute bridges on a mat × 10', 'Seated knee extensions × 10 each leg'] }],
  },
  standard: {
    who: 'Brisk walking + bodyweight strength', steps: '7,000 → 12,000 steps a day', strengthPerWeek: '3 sessions a week',
    phases: [['Weeks 1–4', '35–45 min brisk walk, ~7,000–8,000 steps'], ['Weeks 5–12', '45–60 min, ~10,000 steps; intervals: 2 min fast + 1 min normal × 6'], ['Week 13 on', '60 min, 10,000–12,000 steps; add 10 min stairs or light jogging intervals if knees are fine']],
    week: { Mon: 'Walk + Strength A (25–30 min)', Tue: 'Walk with intervals', Wed: 'Walk + Strength B (25–30 min)', Thu: 'Walk with intervals', Fri: 'Walk + Strength A (25–30 min)', Sat: 'Long walk, 60+ min', Sun: 'Rest, or easy 30 min walk + stretching' },
    circuits: [{ name: 'Strength A', note: '3 rounds, 45 sec rest between rounds', moves: STRENGTH_A }, { name: 'Strength B', note: '3 rounds; each month add 2–3 reps or a 4th round', moves: STRENGTH_B }],
  },
  strict: {
    who: 'More steps + 4 strength sessions', steps: '12,000+ steps a day', strengthPerWeek: '4 sessions a week',
    phases: [['Weeks 1–4', '45–60 min brisk walk, ~10,000 steps'], ['Weeks 5–12', '60 min, 12,000 steps; intervals: 2 min fast + 1 min normal × 8'], ['Week 13 on', '60–75 min, 12,000+ steps; add 10–15 min stairs or jogging intervals if knees are fine']],
    week: { Mon: 'Walk + Strength A (30 min)', Tue: 'Walk with intervals', Wed: 'Walk + Strength B (30 min)', Thu: 'Walk with intervals', Fri: 'Walk + Strength A (30 min)', Sat: 'Long walk 60+ min + Strength B', Sun: 'Rest, or easy 30 min walk + stretching' },
    circuits: [{ name: 'Strength A', note: '3–4 rounds, 45 sec rest between rounds', moves: STRENGTH_A }, { name: 'Strength B', note: '3–4 rounds; each month add 2–3 reps', moves: STRENGTH_B }],
  },
}

/* ---------- gym versions of each pace ---------- */
export const WORKOUTS_GYM: Record<PlanKey, WorkoutPlan> = {
  gentle: {
    who: 'Machines + low-impact cardio, knee-friendly', steps: '5,000 → 9,000 steps a day', strengthPerWeek: '3 gym sessions a week',
    phases: [['Weeks 1–4', 'Learn the machines with light weights, 2 sets; 15–20 min recumbent bike or flat treadmill walk'], ['Weeks 5–12', 'Add a little weight when 12 reps feel easy; 20–25 min bike or gentle incline walk'], ['Week 13 on', '3 sets per machine; 25–30 min cardio. No running, jumping or deep squats']],
    week: { Mon: 'Gym: machines + 20 min bike', Tue: 'Walk + 10 min stretching', Wed: 'Gym: machines + 20 min bike', Thu: 'Walk + 10 min stretching', Fri: 'Gym: machines + 20 min bike', Sat: 'Long walk (45 min), together if you can', Sun: 'Rest, or easy 20 min walk + stretching' },
    circuits: [{ name: 'Gym machines', note: '2 sets of 12 (3 sets after week 4), light weight, 60–90 sec rest. Ask the trainer to set seat heights and check your knees on day one.', moves: ['Leg press (light, partial range) × 12', 'Seated chest press × 12', 'Lat pulldown × 12', 'Seated cable row × 12', 'Seated leg curl × 12', 'Machine shoulder press (light) × 10', 'Recumbent bike 15–20 min'] }],
  },
  standard: {
    who: 'Full-body weights + incline walking', steps: '7,000 → 12,000 steps a day', strengthPerWeek: '3 gym sessions a week',
    phases: [['Weeks 1–4', 'Learn form with light weights, 2–3 sets; 15 min incline walk after lifting'], ['Weeks 5–12', 'Add weight when the top of the rep range feels easy; 20 min incline walk'], ['Week 13 on', '3–4 sets; 20–25 min incline walk or cycling; keep daily steps up']],
    week: { Mon: 'Gym: Full body A + 15 min incline walk', Tue: 'Walk with intervals', Wed: 'Gym: Full body B + 15 min incline walk', Thu: 'Walk with intervals', Fri: 'Gym: Full body A + 15 min incline walk', Sat: 'Long walk, 60+ min', Sun: 'Rest, or easy 30 min walk + stretching' },
    circuits: [
      { name: 'Full body A', note: '3 sets, 60–90 sec rest', moves: ['Goblet squat × 10', 'Dumbbell bench press × 10', 'Lat pulldown × 10', 'Dumbbell Romanian deadlift × 10', 'Plank 40 sec'] },
      { name: 'Full body B', note: '3 sets, 60–90 sec rest', moves: ['Leg press × 12', 'Seated cable row × 12', 'Dumbbell shoulder press × 10', 'Walking lunges × 10 each leg', 'Cable crunch × 12'] },
    ],
  },
  strict: {
    who: 'Upper / lower split + cardio finisher', steps: '12,000+ steps a day', strengthPerWeek: '4 gym sessions a week',
    phases: [['Weeks 1–4', 'Learn the lifts, 3 sets; 20 min incline treadmill after each session'], ['Weeks 5–12', 'Add weight every 1–2 weeks (progressive overload); 20–25 min incline walk or stairmaster'], ['Week 13 on', '4 sets on main lifts; 25–30 min cardio; keep steps at 12,000+']],
    week: { Mon: 'Gym: Upper + 20 min incline walk', Tue: 'Gym: Lower + 20 min incline walk', Wed: 'Walk with intervals', Thu: 'Gym: Upper + 20 min incline walk', Fri: 'Gym: Lower + 20 min incline walk', Sat: 'Long walk, 60+ min', Sun: 'Rest, or easy 30 min walk + stretching' },
    circuits: [
      { name: 'Upper', note: '3–4 sets, 90 sec rest on the first two lifts', moves: ['Bench press (barbell or dumbbell) × 8', 'Lat pulldown × 10', 'Seated cable row × 10', 'Dumbbell shoulder press × 10', 'Biceps curl + triceps pushdown superset × 12'] },
      { name: 'Lower', note: '3–4 sets, 90 sec rest on the first two lifts', moves: ['Squat (barbell or goblet) × 8', 'Romanian deadlift × 10', 'Leg press × 12', 'Seated leg curl × 12', 'Standing calf raises × 15', 'Hanging knee raises × 12'] },
    ],
  },
}
export const GYM_TIP = 'First week: ask a trainer to check your form and set the machines. Warm up 5–10 min on the treadmill or bike before lifting.'

export const STRETCH = ['Cat-cow', "Child's pose", 'Standing hamstring stretch', 'Calf stretch on a wall', 'Neck and shoulder rolls', '5 min slow deep breathing (anulom-vilom)']
export const EVERY_DAY = 'Walk 10–15 min after lunch and dinner, every day.'
export const SAFETY = 'Stop and get help for chest pain, breathlessness out of proportion to the effort, dizziness or sharp joint pain. Anyone on medicine for BP, sugar or thyroid should tell their doctor about the diet change. This is general guidance, not a medical prescription.'
