// The shapes of everything saved on the phone.
// Changing one of these means a new version in db.ts, a migration, and a test that loads old data.

export type Unit = 'lb' | 'kg'

export interface Weight {
  value: number
  unit: Unit
}

export const DAY_COLORS = ['coral', 'blue', 'green', 'yellow', 'purple', 'pink', 'teal'] as const
export type DayColor = (typeof DAY_COLORS)[number]

export const MUSCLES = [
  'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Forearms', 'Traps', 'Abs', 'Lower back',
  'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Abductors', 'Adductors', 'Neck',
] as const
export type Muscle = (typeof MUSCLES)[number]

export const EQUIPMENT = [
  'Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight', 'Kettlebell', 'EZ bar', 'Bands', 'Other',
] as const
export type Equipment = (typeof EQUIPMENT)[number]

/** On a bodyweight exercise, a set's weight is what was added, and can be 0. */
export type ExerciseKind = 'weight' | 'bodyweight'

/** Times are milliseconds since 1970. Deleted records are kept and marked, so other devices could learn about it. */
export interface Saved {
  id: string
  createdAt: number
  updatedAt: number
  deletedAt: number | null
}

export interface ExerciseInfo {
  name: string
  muscle: Muscle
  helpers: Muscle[]
  equipment: Equipment
  kind: ExerciseKind
  /** The weight is what's in each hand, not the total. */
  perHand: boolean
}

export interface Exercise extends Saved, ExerciseInfo {
  /** How much to add when moving up. Null means the default for the unit. */
  step: Weight | null
  note: string
  custom: boolean
}

/** One exercise's place in a training day. */
export interface Slot {
  id: string
  exerciseId: string
  sets: number
  repMin: number
  repMax: number
  /** Null means the default from settings. */
  restSeconds: number | null
  /** A weight picked by hand. It counts until a newer set is logged. */
  chosenWeight: (Weight & { at: number }) | null
}

export interface Day extends Saved {
  name: string
  color: DayColor
  position: number
  slots: Slot[]
}

export interface LoggedSet extends Weight {
  reps: number
  at: number
}

/** A copy of the exercise as it was that day, so later edits can't change history. */
export interface WorkoutExercise extends ExerciseInfo {
  slotId: string
  exerciseId: string
  repMin: number
  repMax: number
  /** One entry per planned set. Null means not done. */
  sets: (LoggedSet | null)[]
  /** Null means the app decides from the reps. */
  moveUp: boolean | null
}

export interface Workout extends Saved {
  dayId: string
  dayName: string
  dayColor: DayColor
  startedAt: number
  lastSetAt: number
  exercises: WorkoutExercise[]
}

export interface Settings {
  /** Null until the first-run setup is finished. */
  setUpAt: number | null
  unit: Unit
  restSeconds: number
  keepAwake: boolean
  lastBackupAt: number | null
  backupReminderSnoozedUntil: number | null
}

export interface RestTimer {
  startedAt: number
  endsAt: number
  color: DayColor
}

export const DEFAULT_SETTINGS: Settings = {
  setUpAt: null,
  unit: 'lb',
  restSeconds: 120,
  keepAwake: true,
  lastBackupAt: null,
  backupReminderSnoozedUntil: null,
}

/** Limits shared by the screens and the backup checker. */
export const LIMITS = { weight: 2000, reps: 100, sets: 10, restSeconds: 900, name: 60, note: 120 } as const
