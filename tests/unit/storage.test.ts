import { firstValueFrom } from './first-value.ts'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { STARTERS } from '../../src/data/starters.ts'
import { BackupError, backupFile, createBackup, parseBackup, restoreBackup } from '../../src/storage/backup.ts'
import { db } from '../../src/storage/db.ts'
import * as store from '../../src/storage/store.ts'
import fixture from './fixtures/format-1.json'

const app = () => firstValueFrom(store.watchAppData())
const lb = (value: number) => ({ value, unit: 'lb' as const })
const START = 1_800_000_000_000
const later = (minutes: number) => vi.setSystemTime(Date.now() + minutes * 60_000)

beforeEach(async () => {
  // Only the clock. Faking timers too would freeze the database.
  vi.useFakeTimers({ toFake: ['Date'], now: START })
  await Promise.all(db.tables.map((table) => table.clear()))
  await store.setUp(STARTERS[0]!, 'lb')
})
afterEach(() => vi.useRealTimers())

async function push() {
  const { days } = await app()
  const day = days[0]!
  return { day, slot: day.slots[0]!, log: (index: number, weight = 185, reps = 8) =>
    store.logSet({ dayId: day.id, slotId: day.slots[0]!.id, index, weight: lb(weight), reps }) }
}

test('setup saves the split once, even on a double tap', async () => {
  await store.setUp(STARTERS[0]!, 'kg')
  const { days, settings, exercises } = await app()
  expect(days.map((d) => d.name)).toEqual(['Push', 'Pull', 'Legs'])
  expect(settings.unit).toBe('lb')
  for (const slot of days.flatMap((d) => d.slots)) expect(exercises.has(slot.exerciseId)).toBe(true)
})

describe('logging', () => {
  test('each set is saved on its own, and starts the rest timer', async () => {
    const { log } = await push()
    await log(0)
    later(3)
    await log(1, 185, 7)
    const { workouts, rest } = await app()
    expect(workouts).toHaveLength(1)
    expect(workouts[0]!.exercises[0]!.sets.map((s) => s?.reps ?? null)).toEqual([8, 7, null])
    expect(rest!.endsAt - Date.now()).toBe(120_000)
  })

  test('fixing a set keeps its time and leaves the timer alone', async () => {
    const { log } = await push()
    await log(0)
    const before = (await app()).rest
    later(1)
    await log(0, 185, 5)
    const { workouts, rest } = await app()
    expect(workouts[0]!.exercises[0]!.sets[0]).toEqual({ value: 185, unit: 'lb', reps: 5, at: START })
    expect(rest).toEqual(before)
  })

  test('taps that land at the same moment all get saved', async () => {
    const { log } = await push()
    await Promise.all([log(0), log(1), log(2)])
    const { workouts } = await app()
    expect(workouts).toHaveLength(1)
    expect(workouts[0]!.exercises[0]!.sets.every(Boolean)).toBe(true)
  })

  test('hours later it counts as a new workout', async () => {
    const { log } = await push()
    await log(0)
    later(60 * 24 * 7)
    await log(0, 190, 6)
    expect((await app()).workouts.map((w) => w.exercises[0]!.sets[0]!.value)).toEqual([190, 185])
  })

  test('taking back the only set removes the workout', async () => {
    const { log, slot } = await push()
    await log(0)
    const [workout] = (await app()).workouts
    await store.removeSet(workout!.id, slot.id, 0, 3)
    expect((await app()).workouts).toEqual([])
  })

  test('an extra set can be added and taken away', async () => {
    const { log, slot } = await push()
    await log(0)
    const id = (await app()).workouts[0]!.id
    const sets = async () => (await app()).workouts[0]!.exercises[0]!.sets.length
    await store.addSet(id, slot.id)
    await log(3)
    expect(await sets()).toBe(4)
    await store.removeSet(id, slot.id, 3, 3)
    expect(await sets()).toBe(3)
  })

  test('the timer stops once the whole day is done', async () => {
    const { day } = await push()
    for (const slot of day.slots) for (let index = 0; index < slot.sets; index++) {
      await store.logSet({ dayId: day.id, slotId: slot.id, index, weight: lb(50), reps: 8 })
    }
    expect((await app()).rest).toBeNull()
  })
})

describe('editing the routine', () => {
  test('never changes a past workout', async () => {
    const { log, day, slot } = await push()
    await log(0)
    later(60 * 24)
    const before = (await app()).workouts
    await store.updateDay(day.id, { name: 'Chest day', color: 'teal' })
    await store.updateSlot(day.id, slot.id, { sets: 1, repMin: 1, repMax: 3 })
    await store.updateExercise(slot.exerciseId, { perHand: true, note: 'x' })
    await store.swapSlot(day.id, slot.id, 'lib:Dumbbell_Bench_Press')
    await store.deleteDay(day.id)
    expect((await app()).workouts).toEqual(before)
  })

  test('fewer sets mid-workout never drops a logged one', async () => {
    const { log, day, slot } = await push()
    await log(1)
    await store.updateSlot(day.id, slot.id, { sets: 1 })
    expect((await app()).workouts[0]!.exercises[0]!.sets.map(Boolean)).toEqual([false, true])
  })

  test('removing, swapping and deleting can all be undone', async () => {
    const { day, slot } = await push()
    const before = (await app()).days.map((d) => d.slots)
    await (await store.removeSlot(day.id, slot.id))()
    await (await store.swapSlot(day.id, slot.id, 'lib:Dumbbell_Bench_Press'))()
    await (await store.deleteDay(day.id))()
    await (await store.addSlot(day.id, 'lib:Pushups'))()
    expect((await app()).days.map((d) => d.slots)).toEqual(before)
  })

  test('days and exercises reorder', async () => {
    const { day, slot } = await push()
    await store.moveDay(day.id, 1)
    await store.moveSlot(day.id, slot.id, 2)
    const { days } = await app()
    expect(days.map((d) => d.name)).toEqual(['Pull', 'Push', 'Legs'])
    expect(days[1]!.slots.findIndex((s) => s.id === slot.id)).toBe(2)
  })

  test('new days get an unused color and a free name', async () => {
    await store.addDay()
    expect((await app()).days.at(-1)).toMatchObject({ name: 'Day 4', color: 'yellow', position: 3 })
  })
})

describe('backup', () => {
  test('restoring gives back everything, including custom exercises and settings', async () => {
    const { log, day } = await push()
    await log(0)
    const id = await store.createExercise({
      name: 'Belt squat', muscle: 'Quads', helpers: ['Glutes'], equipment: 'Machine', kind: 'weight', perHand: false,
    })
    await store.addSlot(day.id, id)
    await store.updateSettings({ restSeconds: 75 })
    const original = await createBackup()
    const text = await backupFile(original).text()

    await Promise.all(db.tables.map((table) => table.clear()))
    await restoreBackup(parseBackup(text))
    const restored = await createBackup()
    const { exercises, days, workouts } = original
    expect(restored).toMatchObject({ exercises, days, workouts })
    expect(restored.settings).toEqual({ ...original.settings, lastBackupAt: original.exportedAt })
  })

  test('format 1 files still load', async () => {
    await restoreBackup(parseBackup(JSON.stringify(fixture)))
    const { workouts, days, exercises, settings } = await app()
    expect(workouts.map((w) => w.exercises[0]!.sets[0]!.value)).toEqual([140, 135])
    expect(days.map((d) => d.name)).toEqual(['Push'])
    expect(exercises.get('c1')).toMatchObject({ name: 'Belt squat', step: { value: 2.5, unit: 'kg' }, note: 'Pin 4' })
    expect(settings.restSeconds).toBe(90)
  })

  test('a restore can be undone', async () => {
    const before = await createBackup()
    const undo = await restoreBackup(parseBackup(JSON.stringify(fixture)))
    await undo()
    expect(await createBackup()).toEqual({ ...before, exportedAt: Date.now() })
  })

  test('bad files are refused with a reason', () => {
    const change = (edit: (copy: any) => void) => {
      const copy = structuredClone(fixture)
      edit(copy)
      return () => parseBackup(JSON.stringify(copy))
    }
    expect(() => parseBackup('not json')).toThrow(BackupError)
    expect(() => parseBackup('[]')).toThrow(/isn't a Third Set backup/)
    expect(() => parseBackup('{"app":"other"}')).toThrow(/isn't a Third Set backup/)
    expect(change((c) => (c.format = 2))).toThrow(/newer version/)
    expect(change((c) => delete c.workouts)).toThrow(/damaged/)
    expect(change((c) => (c.workouts[0].exercises[0].sets[0].reps = '8'))).toThrow(/reps/)
    expect(change((c) => (c.workouts[0].exercises[0].sets[0].value = -5))).toThrow(/weight/)
    expect(change((c) => (c.workouts[1].id = 'w1'))).toThrow(/twice/)
    expect(change((c) => (c.days[0].slots[0].exerciseId = 'gone'))).toThrow(/missing/)
    expect(change((c) => (c.days[0].color = 'url(evil)'))).toThrow(/color/)
  })

  test('a restore that fails halfway leaves the old data alone', async () => {
    const before = await createBackup()
    const broken = parseBackup(JSON.stringify(fixture))
    broken.workouts.push(broken.workouts[0]!)
    await expect(restoreBackup(broken)).rejects.toThrow()
    expect(await createBackup()).toEqual({ ...before, exportedAt: Date.now() })
  })
})

test('a write retries after iOS drops the database connection', async () => {
  const { log } = await push()
  const real = db.transaction.bind(db)
  const lost = Object.assign(new Error('Connection to Indexed Database server lost. Refresh the page to try again'), { name: 'UnknownError' })
  const spy = vi.spyOn(db, 'transaction').mockImplementationOnce((() => Promise.reject(lost)) as never)
  spy.mockImplementation(real as never)
  await log(0)
  spy.mockRestore()
  expect((await app()).workouts).toHaveLength(1)
})
