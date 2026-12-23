import { describe, expect, test } from 'vitest'
import { lastTime, movesUp, nextDay, planReps, planWeight, shouldRemindBackup, WORKOUT_GAP } from '../../src/logic/training.ts'
import { type Day, DEFAULT_SETTINGS, type Exercise, type Slot, type Workout, type WorkoutExercise } from '../../src/storage/types.ts'

const NOW = 1_800_000_000_000
const HOUR = 3_600_000
const saved = (id: string) => ({ id, createdAt: 0, updatedAt: 0, deletedAt: null })

const bench: Exercise = {
  ...saved('bench'), name: 'Bench press', muscle: 'Chest', helpers: [], equipment: 'Barbell', kind: 'weight',
  perHand: false, step: null, note: '', custom: false,
}
const pullUp: Exercise = { ...bench, ...saved('pullup'), kind: 'bodyweight', equipment: 'Bodyweight' }
const slot: Slot = { id: 's1', exerciseId: 'bench', sets: 3, repMin: 6, repMax: 8, restSeconds: null, chosenWeight: null }

/** entry([185, 8], [185, 7], null) */
function entry(...sets: ([weight: number, reps: number] | null)[]): WorkoutExercise {
  return {
    slotId: 's1', exerciseId: 'bench', name: 'Bench press', muscle: 'Chest', helpers: [], equipment: 'Barbell',
    kind: 'weight', perHand: false, repMin: 6, repMax: 8, moveUp: null,
    sets: sets.map((set, i) => set && { value: set[0], unit: 'lb', reps: set[1], at: NOW - 48 * HOUR + i }),
  }
}
const today = (e: WorkoutExercise): WorkoutExercise => ({ ...e, sets: e.sets.map((set, i) => set && { ...set, at: NOW + i }) })
const workout = (id: string, dayId: string, lastSetAt: number, exercises: WorkoutExercise[] = []): Workout => ({
  ...saved(id), updatedAt: lastSetAt, dayId, dayName: dayId, dayColor: 'coral', startedAt: lastSetAt, lastSetAt, exercises,
})
const day = (id: string, position: number, slots = [slot]): Day => ({ ...saved(id), name: id, color: 'coral', position, slots })

describe('moving up', () => {
  test('needs the top of the range on every set at the same weight', () => {
    expect(movesUp(entry([185, 8], [185, 8], [185, 9]))).toBe(true)
    expect(movesUp(entry([185, 8], [185, 8], [185, 7]))).toBe(false)
    expect(movesUp(entry([185, 8], [185, 8], null))).toBe(false)
    expect(movesUp(entry([185, 8], [185, 8], [175, 8]))).toBe(false)
  })
  test('the lifter has the last word, both ways', () => {
    expect(movesUp({ ...entry([185, 8], [185, 8], [185, 8]), moveUp: false })).toBe(false)
    expect(movesUp({ ...entry([185, 6], [185, 6], [185, 6]), moveUp: true })).toBe(true)
  })
  test("isn't pushed on plain bodyweight", () => {
    expect(movesUp({ ...entry([0, 8], [0, 8]), kind: 'bodyweight' })).toBe(false)
    expect(movesUp({ ...entry([25, 8], [25, 8]), kind: 'bodyweight' })).toBe(true)
  })
})

describe('the weight for the next set', () => {
  const plan = (s: Slot, current?: WorkoutExercise, last?: WorkoutExercise, exercise = bench) =>
    planWeight(s, exercise, current, last, 'lb')?.value ?? null

  test('is unknown the first time, except for bodyweight', () => {
    expect(plan(slot)).toBeNull()
    expect(plan(slot, undefined, undefined, pullUp)).toBe(0)
  })
  test('repeats last time, or goes up a step', () => {
    expect(plan(slot, undefined, entry([185, 8], [185, 7], [185, 7]))).toBe(185)
    expect(plan(slot, undefined, entry([185, 8], [185, 8], [185, 8]))).toBe(190)
    expect(plan(slot, undefined, entry([20, 8], [20, 8]), { ...bench, step: { value: 2.5, unit: 'lb' } })).toBe(22.5)
  })
  test('uses the top weight after a drop on the last set', () => {
    expect(plan(slot, undefined, entry([185, 6], [185, 6], [165, 8]))).toBe(185)
  })
  test('follows what was just lifted today', () => {
    expect(plan(slot, today(entry([180, 6], null, null)), entry([185, 8], [185, 8], [185, 8]))).toBe(180)
  })
  test('a weight picked by hand wins until a newer set is logged', () => {
    const picked = { ...slot, chosenWeight: { value: 200, unit: 'lb' as const, at: NOW - HOUR } }
    const last = entry([185, 8], [185, 8], [185, 8])
    expect(plan(picked, undefined, last)).toBe(200)
    expect(plan(picked, today(entry([195, 5], null)), last)).toBe(195)
  })
})

describe('the reps shown in an empty set', () => {
  const at = (value: number) => ({ value, unit: 'lb' as const })
  const last = entry([185, 8], [185, 7])
  test('are last time’s at the same weight', () => {
    expect([0, 1, 2].map((i) => planReps(slot, i, at(185), undefined, last))).toEqual([8, 7, 7])
  })
  test('start at the bottom on a new weight, then follow the set before', () => {
    expect(planReps(slot, 0, at(190), undefined, last)).toBe(6)
    expect(planReps(slot, 1, at(190), today(entry([190, 7], null)), last)).toBe(7)
  })
  test('match across units', () => {
    expect(planReps(slot, 0, { value: 83.91, unit: 'kg' }, undefined, last)).toBe(8)
  })
})

describe('last time', () => {
  test('prefers the same spot, then the same exercise on another day', () => {
    const other = { ...entry([150, 12]), slotId: 'elsewhere' }
    const newer = workout('w2', 'b', NOW - HOUR * 24, [other])
    const older = workout('w1', 'a', NOW - HOUR * 48, [entry([185, 8])])
    expect(lastTime([newer, older], slot, undefined)).toBe(older.exercises[0])
    expect(lastTime([newer], slot, undefined)).toBe(other)
    expect(lastTime([older], slot, older)).toBeUndefined()
  })
})

describe('which day opens', () => {
  const days = [day('push', 0), day('pull', 1), day('legs', 2)]
  const open = (...workouts: Workout[]) => nextDay(days, workouts, NOW)?.id
  test('follows the order and wraps around', () => {
    expect(open()).toBe('push')
    expect(open(workout('w', 'push', NOW - 72 * HOUR))).toBe('pull')
    expect(open(workout('w', 'legs', NOW - 72 * HOUR))).toBe('push')
  })
  test('stays on a workout in progress until it goes quiet', () => {
    expect(open(workout('w', 'push', NOW - HOUR))).toBe('push')
    expect(open(workout('w', 'push', NOW - WORKOUT_GAP))).toBe('pull')
  })
  test('copes with empty, deleted and missing days', () => {
    expect(nextDay([day('push', 0), day('rest', 1, []), day('legs', 2)], [workout('w', 'push', 0)], NOW)?.id).toBe('legs')
    expect(open(workout('w', 'deleted', 0))).toBe('push')
    expect(nextDay([], [], NOW)).toBeUndefined()
    expect(nextDay([day('new', 0, [])], [], NOW)?.id).toBe('new')
  })
})

test('backup reminders wait for something to lose and never interrupt', () => {
  const old = (id: string, days: number) => workout(id, 'push', NOW - days * 24 * HOUR)
  const settings = DEFAULT_SETTINGS
  expect(shouldRemindBackup(settings, [old('a', 1)], NOW)).toBe(false)
  expect(shouldRemindBackup(settings, [old('b', 1), old('a', 3)], NOW)).toBe(true)
  expect(shouldRemindBackup(settings, [workout('c', 'push', NOW - HOUR), old('a', 3)], NOW)).toBe(false)
  expect(shouldRemindBackup({ ...settings, lastBackupAt: NOW - 8 * 24 * HOUR }, [old('a', 1)], NOW)).toBe(true)
  expect(shouldRemindBackup({ ...settings, lastBackupAt: NOW - 2 * 24 * HOUR }, [old('a', 1)], NOW)).toBe(false)
  expect(shouldRemindBackup({ ...settings, backupReminderSnoozedUntil: NOW + 1 }, [old('b', 1), old('a', 3)], NOW)).toBe(false)
})
