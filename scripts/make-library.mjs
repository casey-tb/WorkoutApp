// Builds src/data/library.json from free-exercise-db (public domain).
// Usage: node scripts/make-library.mjs path/to/exercises.json
// Source file: https://github.com/yuhonas/free-exercise-db/blob/main/dist/exercises.json
import { readFile, writeFile } from 'node:fs/promises'

const source = JSON.parse(await readFile(process.argv[2], 'utf8'))

const KEEP = new Set(['strength', 'powerlifting', 'olympic weightlifting', 'strongman'])
const MUSCLES = {
  abdominals: 'Abs', abductors: 'Abductors', adductors: 'Adductors', biceps: 'Biceps', calves: 'Calves',
  chest: 'Chest', forearms: 'Forearms', glutes: 'Glutes', hamstrings: 'Hamstrings', lats: 'Back',
  'lower back': 'Lower back', 'middle back': 'Back', neck: 'Neck', quadriceps: 'Quads',
  shoulders: 'Shoulders', traps: 'Traps', triceps: 'Triceps',
}
const EQUIPMENT = {
  barbell: 'Barbell', dumbbell: 'Dumbbell', cable: 'Cable', machine: 'Machine', kettlebells: 'Kettlebell',
  'body only': 'Bodyweight', 'e-z curl bar': 'EZ bar', bands: 'Bands',
}

// The lifts most people do, under the names people actually call them. These come first in search.
const COMMON = {
  'Barbell_Bench_Press_-_Medium_Grip': 'Bench press',
  'Barbell_Incline_Bench_Press_-_Medium_Grip': 'Incline bench press',
  Decline_Barbell_Bench_Press: 'Decline bench press',
  Dumbbell_Bench_Press: 'Dumbbell bench press',
  Incline_Dumbbell_Press: 'Incline dumbbell press',
  Machine_Bench_Press: 'Machine chest press',
  Cable_Crossover: 'Cable fly',
  Dumbbell_Flyes: 'Dumbbell fly',
  Butterfly: 'Pec deck',
  Pushups: 'Push-up',
  'Dips_-_Chest_Version': 'Dip',
  Standing_Military_Press: 'Overhead press',
  Barbell_Shoulder_Press: 'Seated barbell press',
  Dumbbell_Shoulder_Press: 'Dumbbell shoulder press',
  Machine_Shoulder_Military_Press: 'Machine shoulder press',
  Side_Lateral_Raise: 'Lateral raise',
  Cable_Seated_Lateral_Raise: 'Cable lateral raise',
  Face_Pull: 'Face pull',
  Reverse_Machine_Flyes: 'Rear delt machine fly',
  Reverse_Flyes: 'Rear delt dumbbell fly',
  Triceps_Pushdown: 'Triceps pushdown',
  'Triceps_Pushdown_-_Rope_Attachment': 'Rope pushdown',
  Cable_Rope_Overhead_Triceps_Extension: 'Overhead cable extension',
  'EZ-Bar_Skullcrusher': 'Skull crusher',
  'Close-Grip_Barbell_Bench_Press': 'Close-grip bench press',
  Barbell_Deadlift: 'Deadlift',
  Sumo_Deadlift: 'Sumo deadlift',
  Trap_Bar_Deadlift: 'Trap bar deadlift',
  Romanian_Deadlift: 'Romanian deadlift',
  Pullups: 'Pull-up',
  'Chin-Up': 'Chin-up',
  'Wide-Grip_Lat_Pulldown': 'Lat pulldown',
  'Close-Grip_Front_Lat_Pulldown': 'Close-grip lat pulldown',
  Bent_Over_Barbell_Row: 'Barbell row',
  'One-Arm_Dumbbell_Row': 'One-arm dumbbell row',
  Seated_Cable_Rows: 'Seated cable row',
  'T-Bar_Row_with_Handle': 'T-bar row',
  'Straight-Arm_Pulldown': 'Straight-arm pulldown',
  Barbell_Shrug: 'Barbell shrug',
  Dumbbell_Shrug: 'Dumbbell shrug',
  Barbell_Curl: 'Barbell curl',
  Dumbbell_Bicep_Curl: 'Dumbbell curl',
  Hammer_Curls: 'Hammer curl',
  Preacher_Curl: 'Preacher curl',
  Incline_Dumbbell_Curl: 'Incline dumbbell curl',
  Barbell_Squat: 'Squat',
  Front_Barbell_Squat: 'Front squat',
  Hack_Squat: 'Hack squat',
  Smith_Machine_Squat: 'Smith machine squat',
  Goblet_Squat: 'Goblet squat',
  Leg_Press: 'Leg press',
  Split_Squat_with_Dumbbells: 'Split squat',
  Dumbbell_Lunges: 'Dumbbell lunge',
  Leg_Extensions: 'Leg extension',
  Lying_Leg_Curls: 'Lying leg curl',
  Seated_Leg_Curl: 'Seated leg curl',
  Barbell_Hip_Thrust: 'Hip thrust',
  Standing_Calf_Raises: 'Standing calf raise',
  Seated_Calf_Raise: 'Seated calf raise',
  Hanging_Leg_Raise: 'Hanging leg raise',
  Cable_Crunch: 'Cable crunch',
  Crunches: 'Crunch',
  Plank: 'Plank',
}
// The source tags a few lifts in ways a lifter wouldn't.
const FIXES = {
  Barbell_Deadlift: { muscle: 'Hamstrings', helpers: ['Glutes', 'Lower back', 'Back', 'Quads', 'Traps', 'Forearms'] },
}

const PROPER = new Set(['Romanian', 'Smith', 'Arnold', 'Zottman', 'Zercher', 'Turkish', 'Pallof', 'Cuban', 'Bradford',
  'Svend', 'Gironda', 'Tate', 'London', 'Olympic', 'Bosu', 'Atlas', 'Pendlay', 'Jefferson', 'Janda', 'Russian'])
const sentenceCase = (name) =>
  name
    .split(' ')
    .map((word, i) => (i === 0 || PROPER.has(word) || /^([A-Z]{2,}|[TVW]-)/.test(word) ? word : word.toLowerCase()))
    .join(' ')
    .replace(/^([TVW]-)Bar/, '$1bar')

const ONE_DUMBBELL = /goblet|pullover|plie|two-arm|standing dumbbell triceps|seated triceps press|side bend/i
const NO_WEIGHT =
  /\bdips?\b|chin|pull-? ?ups?|suspended|\bring|muscle up|inverted row|rope climb|push-?up|ab roller|bodyweight|hyperext|knee\/hip|sit-ups|single-leg high box|london bridges/i

const library = source
  .filter((item) => KEEP.has(item.category) && item.equipment !== 'foam roll')
  .map((item) => {
    const [first, ...rest] = item.primaryMuscles.map((m) => MUSCLES[m])
    const equipment = EQUIPMENT[item.equipment] ?? 'Other'
    const loose = ['exercise ball', 'bands'].includes(item.equipment) || (equipment === 'Other' && NO_WEIGHT.test(item.name))
    const bodyweight = equipment === 'Bodyweight' || loose
    const muscle = FIXES[item.id]?.muscle ?? first
    const helpers = FIXES[item.id]?.helpers ?? [...rest, ...item.secondaryMuscles.map((m) => MUSCLES[m])]
    return {
      id: `lib:${item.id}`,
      name: COMMON[item.id] ?? sentenceCase(item.name.replace(/\s+/g, ' ').trim()),
      muscle,
      helpers: [...new Set(helpers)].filter((m) => m && m !== muscle),
      equipment: bodyweight && equipment === 'Other' ? 'Bodyweight' : equipment,
      kind: bodyweight ? 'bodyweight' : 'weight',
      perHand: equipment === 'Dumbbell' && !ONE_DUMBBELL.test(item.name),
      common: item.id in COMMON,
    }
  })

const missing = Object.keys(COMMON).filter((id) => !library.some((item) => item.id === `lib:${id}`))
if (missing.length) throw new Error(`Not in the source: ${missing.join(', ')}`)
const names = library.map((item) => item.name.toLowerCase())
const repeated = names.filter((name, i) => names.indexOf(name) !== i)
if (repeated.length) console.warn('Repeated names:', repeated.join(', '))

const order = Object.keys(COMMON).map((id) => `lib:${id}`)
library.sort((a, b) => b.common - a.common || (a.common ? order.indexOf(a.id) - order.indexOf(b.id) : a.name.localeCompare(b.name)))
await writeFile('src/data/library.json', `[\n${library.map((item) => JSON.stringify(item)).join(',\n')}\n]\n`)
console.log(`${library.length} exercises, ${order.length} common`)
