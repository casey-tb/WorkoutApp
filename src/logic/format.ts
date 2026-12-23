import type { ExerciseInfo, Slot, Unit, Weight, WorkoutExercise } from '../storage/types.ts'
import { loggedSets } from './training.ts'
import { describeWeight } from './weight.ts'

/** 102 becomes "1:42". */
export function formatTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/** "6 to 8", or just "5" when there's no range. */
export function describeRange({ repMin, repMax }: Pick<Slot, 'repMin' | 'repMax'>): string {
  return repMin === repMax ? String(repMin) : `${repMin} to ${repMax}`
}

/** "185 × 8, 8, 7", or "185 × 8, 8, 165 × 10" when the weight changed. The unit only shows if it isn't the current one. */
export function describeSets(entry: WorkoutExercise, unit: Unit): string {
  let before: Weight | null = null
  return loggedSets(entry)
    .map((set) => {
      const same = before?.value === set.value && before.unit === set.unit
      before = set
      if (same || (entry.kind === 'bodyweight' && set.value === 0)) return String(set.reps)
      const plus = entry.kind === 'bodyweight' ? '+' : ''
      return `${plus}${set.value}${set.unit === unit ? '' : ` ${set.unit}`} × ${set.reps}`
    })
    .join(', ')
}

/** The two parts of a weight on the log page: the big number and the small words after it. */
export function weightParts(weight: Weight, exercise: Pick<ExerciseInfo, 'kind' | 'perHand' | 'equipment'>): [string, string] {
  if (exercise.kind === 'bodyweight' && weight.value === 0) return [describeWeight(weight, exercise), '']
  const [number, ...rest] = describeWeight(weight, exercise).split(' ')
  return [number!, rest.join(' ')]
}
