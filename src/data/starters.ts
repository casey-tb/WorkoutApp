import type { DayColor } from '../storage/types.ts'

export interface StarterDay {
  name: string
  color: DayColor
  /** Library id, sets, lowest reps, highest reps. */
  exercises: [id: string, sets: number, repMin: number, repMax: number][]
}

export interface Starter {
  id: string
  name: string
  days: StarterDay[]
}

const PUSH: StarterDay['exercises'] = [
  ['Barbell_Bench_Press_-_Medium_Grip', 3, 6, 8],
  ['Incline_Dumbbell_Press', 3, 8, 10],
  ['Dumbbell_Shoulder_Press', 3, 8, 10],
  ['Side_Lateral_Raise', 3, 12, 15],
  ['Triceps_Pushdown', 3, 10, 12],
  ['Cable_Crossover', 3, 10, 12],
]
const PULL: StarterDay['exercises'] = [
  ['Bent_Over_Barbell_Row', 3, 6, 8],
  ['Wide-Grip_Lat_Pulldown', 3, 8, 10],
  ['Seated_Cable_Rows', 3, 10, 12],
  ['Face_Pull', 3, 12, 15],
  ['Dumbbell_Bicep_Curl', 3, 10, 12],
  ['Hammer_Curls', 3, 10, 12],
]
const LEGS: StarterDay['exercises'] = [
  ['Barbell_Squat', 3, 5, 8],
  ['Romanian_Deadlift', 3, 8, 10],
  ['Leg_Press', 3, 10, 12],
  ['Seated_Leg_Curl', 3, 10, 12],
  ['Leg_Extensions', 3, 12, 15],
  ['Standing_Calf_Raises', 3, 10, 15],
]

export const STARTERS: Starter[] = [
  {
    id: 'ppl',
    name: 'Push, pull, legs',
    days: [
      { name: 'Push', color: 'coral', exercises: PUSH },
      { name: 'Pull', color: 'blue', exercises: PULL },
      { name: 'Legs', color: 'green', exercises: LEGS },
    ],
  },
  {
    id: 'upper-lower',
    name: 'Upper, lower',
    days: [
      {
        name: 'Upper',
        color: 'yellow',
        exercises: [
          ['Barbell_Bench_Press_-_Medium_Grip', 3, 6, 8],
          ['Bent_Over_Barbell_Row', 3, 6, 8],
          ['Dumbbell_Shoulder_Press', 3, 8, 10],
          ['Wide-Grip_Lat_Pulldown', 3, 8, 10],
          ['Dumbbell_Bicep_Curl', 3, 10, 12],
          ['Triceps_Pushdown', 3, 10, 12],
        ],
      },
      { name: 'Lower', color: 'green', exercises: LEGS },
    ],
  },
  {
    id: 'full-body',
    name: 'Full body',
    days: [
      {
        name: 'Day A',
        color: 'coral',
        exercises: [
          ['Barbell_Squat', 3, 5, 8],
          ['Barbell_Bench_Press_-_Medium_Grip', 3, 6, 8],
          ['Seated_Cable_Rows', 3, 8, 12],
          ['Side_Lateral_Raise', 3, 12, 15],
          ['Hanging_Leg_Raise', 3, 8, 15],
        ],
      },
      {
        name: 'Day B',
        color: 'blue',
        exercises: [
          ['Romanian_Deadlift', 3, 8, 10],
          ['Standing_Military_Press', 3, 6, 8],
          ['Wide-Grip_Lat_Pulldown', 3, 8, 12],
          ['Leg_Extensions', 3, 12, 15],
          ['Dumbbell_Bicep_Curl', 3, 10, 12],
        ],
      },
      {
        name: 'Day C',
        color: 'green',
        exercises: [
          ['Leg_Press', 3, 10, 12],
          ['Incline_Dumbbell_Press', 3, 8, 10],
          ['One-Arm_Dumbbell_Row', 3, 8, 12],
          ['Seated_Leg_Curl', 3, 10, 12],
          ['Triceps_Pushdown', 3, 10, 12],
        ],
      },
    ],
  },
  {
    id: 'body-part',
    name: 'Body part split',
    days: [
      {
        name: 'Chest',
        color: 'coral',
        exercises: [
          ['Barbell_Bench_Press_-_Medium_Grip', 4, 6, 8],
          ['Incline_Dumbbell_Press', 3, 8, 10],
          ['Machine_Bench_Press', 3, 10, 12],
          ['Cable_Crossover', 3, 12, 15],
          ['Dips_-_Chest_Version', 3, 8, 12],
        ],
      },
      {
        name: 'Back',
        color: 'blue',
        exercises: [
          ['Barbell_Deadlift', 3, 4, 6],
          ['Wide-Grip_Lat_Pulldown', 4, 8, 10],
          ['Bent_Over_Barbell_Row', 3, 8, 10],
          ['Seated_Cable_Rows', 3, 10, 12],
          ['Straight-Arm_Pulldown', 3, 12, 15],
        ],
      },
      { name: 'Legs', color: 'green', exercises: LEGS.slice(0, 4).concat([['Standing_Calf_Raises', 4, 10, 15]]) },
      {
        name: 'Shoulders',
        color: 'yellow',
        exercises: [
          ['Standing_Military_Press', 4, 6, 8],
          ['Side_Lateral_Raise', 4, 12, 15],
          ['Reverse_Machine_Flyes', 3, 12, 15],
          ['Dumbbell_Shoulder_Press', 3, 8, 10],
          ['Barbell_Shrug', 3, 10, 12],
        ],
      },
      {
        name: 'Arms',
        color: 'purple',
        exercises: [
          ['Barbell_Curl', 3, 8, 10],
          ['Close-Grip_Barbell_Bench_Press', 3, 8, 10],
          ['Hammer_Curls', 3, 10, 12],
          ['Triceps_Pushdown_-_Rope_Attachment', 3, 10, 12],
          ['Preacher_Curl', 3, 10, 12],
        ],
      },
    ],
  },
  { id: 'own', name: 'Build my own', days: [{ name: 'Day 1', color: 'coral', exercises: [] }] },
]
