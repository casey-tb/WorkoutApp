import { liveQuery, type Observable } from 'dexie'
import { libraryExercise } from '../data/library.ts'
import type { Starter } from '../data/starters.ts'
import { activeWorkout, loggedSets } from '../logic/training.ts'
import { db, write } from './db.ts'
import {
  DAY_COLORS,
  DEFAULT_SETTINGS,
  type Day,
  type DayColor,
  type Exercise,
  type ExerciseInfo,
  type RestTimer,
  type Saved,
  type Settings,
  type Slot,
  type Unit,
  type Weight,
  type Workout,
  type WorkoutExercise,
} from './types.ts'

// The only way in and out of storage. Every change is saved before its promise resolves.

export interface AppData {
  settings: Settings
  /** In routine order. */
  days: Day[]
  exercises: Map<string, Exercise>
  /** Newest first. */
  workouts: Workout[]
  rest: RestTimer | null
}

type Undo = () => Promise<void>

const newId = () => crypto.randomUUID()
const isKept = (record: Saved) => record.deletedAt === null
const newRecord = (now = Date.now()): Saved => ({ id: newId(), createdAt: now, updatedAt: now, deletedAt: null })

/** Everything the screens show, sent again after each change. */
export function watchAppData(): Observable<AppData> {
  return liveQuery(() =>
    db.transaction('r', [db.exercises, db.days, db.workouts, db.meta], async () => {
      const [exercises, days, workouts, settings, rest] = await Promise.all([
        db.exercises.toArray(),
        db.days.toArray(),
        db.workouts.orderBy('lastSetAt').reverse().toArray(),
        readSettings(),
        db.meta.get('rest'),
      ])
      return {
        settings,
        days: days.filter(isKept).sort((a, b) => a.position - b.position),
        exercises: new Map(exercises.map((exercise) => [exercise.id, exercise])),
        workouts: workouts.filter(isKept),
        rest: rest?.key === 'rest' ? rest.value : null,
      }
    }),
  )
}

async function readSettings(): Promise<Settings> {
  const saved = await db.meta.get('settings')
  return { ...DEFAULT_SETTINGS, ...(saved?.key === 'settings' ? saved.value : {}) }
}

async function mustGet<T>(found: Promise<T | undefined>): Promise<T> {
  const record = await found
  if (!record) throw new Error('That was deleted.')
  return record
}

// Setup and settings

export function setUp(starter: Starter, unit: Unit): Promise<void> {
  return write(async () => {
    // A double tap on the button must not make every day twice.
    if ((await readSettings()).setUpAt !== null) return
    for (const [position, day] of starter.days.entries()) {
      const slots: Slot[] = []
      for (const [id, sets, repMin, repMax] of day.exercises) {
        const exercise = await keepLibraryExercise(`lib:${id}`)
        slots.push({ ...newSlot(exercise.id), sets, repMin, repMax })
      }
      await db.days.add({ ...newRecord(), name: day.name, color: day.color, position, slots })
    }
    await saveSettings({ unit, setUpAt: Date.now() })
  })
}

export function updateSettings(changes: Partial<Settings>): Promise<void> {
  return write(() => saveSettings(changes))
}

async function saveSettings(changes: Partial<Settings>): Promise<void> {
  await db.meta.put({ key: 'settings', value: { ...(await readSettings()), ...changes } })
}

// Logging

export interface SetToLog {
  dayId: string
  slotId: string
  index: number
  weight: Weight
  reps: number
}

export function logSet({ dayId, slotId, index, weight, reps }: SetToLog): Promise<void> {
  return write(async () => {
    const now = Date.now()
    const day = await mustGet(db.days.get(dayId))
    const recent = await db.workouts.orderBy('lastSetAt').reverse().limit(20).toArray()
    const workout: Workout = activeWorkout(recent, dayId, now) ?? {
      ...newRecord(now),
      dayId,
      dayName: day.name,
      dayColor: day.color,
      startedAt: now,
      lastSetAt: now,
      exercises: [],
    }

    let entry = workout.exercises.find((e) => e.slotId === slotId)
    const slot = day.slots.find((s) => s.id === slotId)
    if (!entry) {
      if (!slot) throw new Error('That exercise was removed.')
      entry = copyExercise(slot, await mustGet(db.exercises.get(slot.exerciseId)))
      workout.exercises.push(entry)
    }
    while (entry.sets.length <= index) entry.sets.push(null)
    // Fixing a set keeps the time it was first logged.
    const loggedBefore = entry.sets[index]
    entry.sets[index] = { value: weight.value, unit: weight.unit, reps, at: loggedBefore?.at ?? now }
    workout.lastSetAt = Math.max(...allSets(workout).map((set) => set.at))
    await db.workouts.put({ ...workout, updatedAt: now })

    if (loggedBefore) return
    if (isDayDone(day, workout)) return clearRest()
    const seconds = slot?.restSeconds ?? (await readSettings()).restSeconds
    if (seconds > 0) await db.meta.put({ key: 'rest', value: { startedAt: now, endsAt: now + seconds * 1000, color: day.color } })
    else await clearRest()
  })
}

function copyExercise(slot: Slot, exercise: Exercise): WorkoutExercise {
  const { name, muscle, helpers, equipment, kind, perHand } = exercise
  return {
    slotId: slot.id,
    exerciseId: exercise.id,
    name,
    muscle,
    helpers: [...helpers],
    equipment,
    kind,
    perHand,
    repMin: slot.repMin,
    repMax: slot.repMax,
    sets: Array.from({ length: slot.sets }, () => null),
    moveUp: null,
  }
}

const allSets = (workout: Workout) => workout.exercises.flatMap((entry) => loggedSets(entry))

function isDayDone(day: Day, workout: Workout): boolean {
  return day.slots.every((slot) => {
    const entry = workout.exercises.find((e) => e.slotId === slot.id)
    return entry && entry.sets.every((set) => set !== null)
  })
}

function changeEntry(workoutId: string, slotId: string, change: (entry: WorkoutExercise) => void): Promise<void> {
  return write(async () => {
    const workout = await mustGet(db.workouts.get(workoutId))
    const entry = workout.exercises.find((e) => e.slotId === slotId)
    if (!entry) throw new Error('That exercise is no longer in the workout.')
    change(entry)

    workout.exercises = workout.exercises.filter((e) => loggedSets(e).length > 0)
    const now = Date.now()
    const sets = allSets(workout)
    if (sets.length > 0) workout.lastSetAt = Math.max(...sets.map((set) => set.at))
    // A workout with nothing left in it was a mis-tap.
    else workout.deletedAt = now
    await db.workouts.put({ ...workout, updatedAt: now })
  })
}

/** Takes back a logged set. Sets beyond the plan disappear, planned ones go back to not done. */
export function removeSet(workoutId: string, slotId: string, index: number, plannedSets: number): Promise<void> {
  return changeEntry(workoutId, slotId, (entry) => {
    entry.sets[index] = null
    if (index >= plannedSets) entry.sets.splice(index, 1)
  })
}

export function addSet(workoutId: string, slotId: string): Promise<void> {
  return changeEntry(workoutId, slotId, (entry) => entry.sets.push(null))
}

export function setMoveUp(workoutId: string, slotId: string, moveUp: boolean): Promise<void> {
  return changeEntry(workoutId, slotId, (entry) => {
    entry.moveUp = moveUp
  })
}

export function chooseWeight(dayId: string, slotId: string, weight: Weight): Promise<void> {
  return updateSlot(dayId, slotId, { chosenWeight: { value: weight.value, unit: weight.unit, at: Date.now() } })
}

export function stopRest(): Promise<void> {
  return write(clearRest)
}

async function clearRest(): Promise<void> {
  await db.meta.delete('rest')
}

// Days

async function keptDays(): Promise<Day[]> {
  return (await db.days.toArray()).filter(isKept).sort((a, b) => a.position - b.position)
}

export function addDay(): Promise<string> {
  return write(async () => {
    const days = await keptDays()
    const color: DayColor =
      DAY_COLORS.find((c) => !days.some((day) => day.color === c)) ?? DAY_COLORS[days.length % DAY_COLORS.length]!
    let number = days.length + 1
    while (days.some((day) => day.name === `Day ${number}`)) number++
    const position = (days.at(-1)?.position ?? -1) + 1
    return db.days.add({ ...newRecord(), name: `Day ${number}`, color, position, slots: [] })
  })
}

export function updateDay(dayId: string, changes: Partial<Pick<Day, 'name' | 'color'>>): Promise<void> {
  return write(async () => {
    const day = await mustGet(db.days.get(dayId))
    await db.days.put({ ...day, ...changes, updatedAt: Date.now() })
  })
}

export function moveDay(dayId: string, by: -1 | 1): Promise<void> {
  return write(async () => {
    const days = await keptDays()
    const from = days.findIndex((day) => day.id === dayId)
    const to = from + by
    if (from < 0 || to < 0 || to >= days.length) return
    days.splice(to, 0, ...days.splice(from, 1))
    const now = Date.now()
    await db.days.bulkPut(days.map((day, position) => ({ ...day, position, updatedAt: now })))
  })
}

export async function deleteDay(dayId: string): Promise<Undo> {
  const mark = (deletedAt: number | null) =>
    write(async () => {
      const day = await mustGet(db.days.get(dayId))
      await db.days.put({ ...day, deletedAt, updatedAt: Date.now() })
    })
  await mark(Date.now())
  return () => mark(null)
}

// Exercises in a day

function newSlot(exerciseId: string): Slot {
  return { id: newId(), exerciseId, sets: 3, repMin: 8, repMax: 12, restSeconds: null, chosenWeight: null }
}

function changeSlots(dayId: string, change: (slots: Slot[]) => Slot[] | Promise<Slot[]>): Promise<void> {
  return write(async () => {
    const day = await mustGet(db.days.get(dayId))
    await db.days.put({ ...day, slots: await change(day.slots), updatedAt: Date.now() })
  })
}

export async function addSlot(dayId: string, exerciseId: string): Promise<Undo> {
  const slot = newSlot(exerciseId)
  await changeSlots(dayId, async (slots) => {
    await keepLibraryExercise(exerciseId)
    return [...slots, slot]
  })
  return () => changeSlots(dayId, (slots) => slots.filter((s) => s.id !== slot.id))
}

export function updateSlot(dayId: string, slotId: string, changes: Partial<Omit<Slot, 'id' | 'exerciseId'>>): Promise<void> {
  return write(async () => {
    const day = await mustGet(db.days.get(dayId))
    const now = Date.now()
    await db.days.put({ ...day, updatedAt: now, slots: day.slots.map((s) => (s.id === slotId ? { ...s, ...changes } : s)) })
    if (changes.sets === undefined) return

    // The workout in progress follows along, but never loses a set that's already logged.
    const recent = await db.workouts.orderBy('lastSetAt').reverse().limit(20).toArray()
    const workout = activeWorkout(recent, dayId, now)
    const entry = workout?.exercises.find((e) => e.slotId === slotId)
    if (!workout || !entry) return
    while (entry.sets.length < changes.sets) entry.sets.push(null)
    while (entry.sets.length > changes.sets && entry.sets.at(-1) === null) entry.sets.pop()
    await db.workouts.put({ ...workout, updatedAt: now })
  })
}

export function moveSlot(dayId: string, slotId: string, to: number): Promise<void> {
  return changeSlots(dayId, (slots) => {
    const slot = slots.find((s) => s.id === slotId)
    if (!slot) return slots
    const others = slots.filter((s) => s.id !== slotId)
    return [...others.slice(0, to), slot, ...others.slice(to)]
  })
}

export async function removeSlot(dayId: string, slotId: string): Promise<Undo> {
  let removed: { slot: Slot; index: number } | undefined
  await changeSlots(dayId, (slots) => {
    const index = slots.findIndex((s) => s.id === slotId)
    if (index >= 0) removed = { slot: slots[index]!, index }
    return slots.filter((s) => s.id !== slotId)
  })
  return async () => {
    if (!removed) return
    const { slot, index } = removed
    await changeSlots(dayId, (slots) =>
      slots.some((s) => s.id === slot.id) ? slots : [...slots.slice(0, index), slot, ...slots.slice(index)],
    )
  }
}

/** The new exercise keeps the sets, reps and rest, but gets its own history. */
export async function swapSlot(dayId: string, slotId: string, exerciseId: string): Promise<Undo> {
  let before: Slot | undefined
  const id = newId()
  await changeSlots(dayId, async (slots) => {
    await keepLibraryExercise(exerciseId)
    before = slots.find((s) => s.id === slotId)
    return slots.map((s) => (s.id === slotId ? { ...s, id, exerciseId, chosenWeight: null } : s))
  })
  return async () => {
    const old = before
    if (old) await changeSlots(dayId, (slots) => slots.map((s) => (s.id === id ? old : s)))
  }
}

// Exercises

/** Library exercises are only saved once they're used, which keeps backups small. */
async function keepLibraryExercise(id: string): Promise<Exercise> {
  const saved = await db.exercises.get(id)
  if (saved) return saved
  const item = libraryExercise(id)
  if (!item) throw new Error(`Unknown exercise ${id}`)
  const { name, muscle, helpers, equipment, kind, perHand } = item
  const exercise: Exercise = {
    ...newRecord(), id, name, muscle, helpers, equipment, kind, perHand, step: null, note: '', custom: false,
  }
  await db.exercises.add(exercise)
  return exercise
}

export function createExercise(info: ExerciseInfo): Promise<string> {
  return write(() => db.exercises.add({ ...newRecord(), ...info, step: null, note: '', custom: true }))
}

export function updateExercise(id: string, changes: Partial<Pick<Exercise, 'step' | 'note' | 'perHand'>>): Promise<void> {
  return write(async () => {
    const exercise = await mustGet(db.exercises.get(id))
    await db.exercises.put({ ...exercise, ...changes, updatedAt: Date.now() })
  })
}
