import type { Day, Exercise, Slot, Unit, Weight, Workout, WorkoutExercise } from '../../storage/types.ts'

/** Everything the log page knows about one exercise. */
export interface RowData {
  day: Day
  slot: Slot
  exercise: Exercise
  workout: Workout | undefined
  /** Today's sets, once the first one is logged. */
  entry: WorkoutExercise | undefined
  last: WorkoutExercise | undefined
  unit: Unit
  /** The weight for the next set. Null until the app has something to go on. */
  weight: Weight | null
}
