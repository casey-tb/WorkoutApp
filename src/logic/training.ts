import type { Day, Exercise, LoggedSet, Settings, Slot, Unit, Weight, Workout, WorkoutExercise } from '../storage/types.ts'
import { inPounds, stepFor, tidy, toUnit } from './weight.ts'

/** A workout closes itself after this long without a new set. */
export const WORKOUT_GAP = 4 * 60 * 60 * 1000
const DAY = 24 * 60 * 60 * 1000

export function isActive(workout: Workout, now: number): boolean {
  return workout.deletedAt === null && now - workout.lastSetAt < WORKOUT_GAP
}

/** Every list of workouts in this file is expected newest first. */
export function activeWorkout(workouts: Workout[], dayId: string, now: number): Workout | undefined {
  return workouts.find((workout) => workout.dayId === dayId && isActive(workout, now))
}

/** The day to open on: the one in progress, or the one after the last one done. */
export function nextDay(days: Day[], workouts: Workout[], now: number): Day | undefined {
  const last = workouts[0]
  if (!last) return days.find((day) => day.slots.length > 0) ?? days[0]
  const lastIndex = days.findIndex((day) => day.id === last.dayId)
  if (lastIndex >= 0 && isActive(last, now)) return days[lastIndex]
  const inOrder = [...days.slice(lastIndex + 1), ...days.slice(0, lastIndex + 1)]
  return inOrder.find((day) => day.slots.length > 0) ?? inOrder[0]
}

export function loggedSets(entry: WorkoutExercise | undefined): LoggedSet[] {
  return entry?.sets.filter((set) => set !== null) ?? []
}

/** What happened last time in this spot, or anywhere else this exercise was done if the spot is new. */
export function lastTime(workouts: Workout[], slot: Slot, current: Workout | undefined): WorkoutExercise | undefined {
  const find = (matches: (entry: WorkoutExercise) => boolean) => {
    for (const workout of workouts) {
      if (workout.id === current?.id) continue
      const entry = workout.exercises.find((e) => matches(e) && loggedSets(e).length > 0)
      if (entry) return entry
    }
    return undefined
  }
  return find((e) => e.slotId === slot.id) ?? find((e) => e.exerciseId === slot.exerciseId)
}

/** The heaviest weight used. Dropping the weight on a last set shouldn't drag next time down. */
export function topWeight(entry: WorkoutExercise): Weight | null {
  let top: LoggedSet | null = null
  for (const set of loggedSets(entry)) if (!top || inPounds(set) > inPounds(top)) top = set
  return top && { value: top.value, unit: top.unit }
}

function latestSet(entry: WorkoutExercise | undefined): LoggedSet | undefined {
  return loggedSets(entry).reduce<LoggedSet | undefined>((latest, set) => (!latest || set.at >= latest.at ? set : latest), undefined)
}

export function isComplete(entry: WorkoutExercise): boolean {
  return entry.sets.length > 0 && entry.sets.every((set) => set !== null)
}

/** Whether next time goes up: the lifter's own answer, or hitting the top of the range on every set. */
export function movesUp(entry: WorkoutExercise): boolean {
  if (!isComplete(entry)) return false
  if (entry.moveUp !== null) return entry.moveUp
  const top = topWeight(entry)!
  // With no weight added there's nothing to raise. More reps is the usual next step, so don't push it.
  if (entry.kind === 'bodyweight' && top.value === 0) return false
  return loggedSets(entry).every((set) => set.reps >= entry.repMax && inPounds(set) === inPounds(top))
}

/** The weight for the next set. Null means the app has nothing to go on yet. */
export function planWeight(
  slot: Slot,
  exercise: Exercise,
  current: WorkoutExercise | undefined,
  last: WorkoutExercise | undefined,
  unit: Unit,
): Weight | null {
  const step = stepFor(exercise, unit)
  const chosen = slot.chosenWeight
  const newest = latestSet(current) ?? latestSet(last)
  if (chosen && (!newest || chosen.at > newest.at)) return toUnit(chosen, unit, step)
  if (current && newest && loggedSets(current).length > 0) return toUnit(newest, unit, step)
  if (last) {
    const { value } = toUnit(topWeight(last)!, unit, step)
    return { value: movesUp(last) ? tidy(value + step) : value, unit }
  }
  return exercise.kind === 'bodyweight' ? { value: 0, unit } : null
}

/** Reps to show in a set that isn't done: last time's, or on a new weight, whatever the set before got. */
export function planReps(
  slot: Slot,
  index: number,
  weight: Weight | null,
  current: WorkoutExercise | undefined,
  last: WorkoutExercise | undefined,
): number {
  const lastSets = loggedSets(last)
  const lastWeight = last && topWeight(last)
  if (weight && lastWeight && Math.abs(inPounds(weight) - inPounds(lastWeight)) < 0.5) {
    return (lastSets[index] ?? lastSets.at(-1)!).reps
  }
  const before = loggedSets(current ? { ...current, sets: current.sets.slice(0, index) } : undefined).at(-1)
  return before?.reps ?? slot.repMin
}

/** Nag about backups only when there's something new to lose, and not in the middle of a workout. */
export function shouldRemindBackup(settings: Settings, workouts: Workout[], now: number): boolean {
  if ((settings.backupReminderSnoozedUntil ?? 0) > now) return false
  if (workouts[0] && isActive(workouts[0], now)) return false
  const since = settings.lastBackupAt
  const unsaved = workouts.filter((workout) => workout.updatedAt > (since ?? 0)).length
  return since === null ? unsaved >= 2 : unsaved >= 1 && now - since > 7 * DAY
}
