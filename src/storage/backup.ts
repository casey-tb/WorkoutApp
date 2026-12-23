import { db, type MetaRecord, write } from './db.ts'
import {
  DAY_COLORS,
  type Day,
  DEFAULT_SETTINGS,
  EQUIPMENT,
  type Exercise,
  type ExerciseInfo,
  LIMITS,
  type LoggedSet,
  MUSCLES,
  type Saved,
  type Settings,
  type Slot,
  type Weight,
  type Workout,
  type WorkoutExercise,
} from './types.ts'

const APP = 'third-set'
/** Goes up when the file's shape changes. Older files have to keep loading. */
const FORMAT = 1

export interface Backup {
  app: typeof APP
  format: number
  exportedAt: number
  settings: Settings
  exercises: Exercise[]
  days: Day[]
  workouts: Workout[]
}

/** The message is written for the person restoring, so it can be shown as is. */
export class BackupError extends Error {}

export function createBackup(): Promise<Backup> {
  return db.transaction('r', [db.exercises, db.days, db.workouts, db.meta], async () => {
    const [exercises, days, workouts, saved] = await Promise.all([
      db.exercises.toArray(),
      db.days.toArray(),
      db.workouts.toArray(),
      db.meta.get('settings'),
    ])
    const settings = { ...DEFAULT_SETTINGS, ...(saved?.key === 'settings' ? saved.value : {}) }
    return { app: APP, format: FORMAT, exportedAt: Date.now(), settings, exercises, days, workouts }
  })
}

export function backupFile(backup: Backup): File {
  const d = new Date(backup.exportedAt)
  const two = (n: number) => String(n).padStart(2, '0')
  const date = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
  return new File([JSON.stringify(backup)], `${APP}-backup-${date}.json`, { type: 'application/json' })
}

/** Replaces everything on the phone in one step, so a failure partway leaves the old data alone. */
export async function restoreBackup(backup: Backup): Promise<() => Promise<void>> {
  const before = await createBackup()
  await replaceAll(backup)
  return () => replaceAll(before)
}

function replaceAll(backup: Backup): Promise<void> {
  return write(async () => {
    await Promise.all([db.exercises.clear(), db.days.clear(), db.workouts.clear(), db.meta.clear()])
    await db.exercises.bulkAdd(backup.exercises)
    await db.days.bulkAdd(backup.days)
    await db.workouts.bulkAdd(backup.workouts)
    const settings: MetaRecord = { key: 'settings', value: backup.settings }
    await db.meta.put(settings)
  })
}

/** Reads a backup file, checking every field. Anything unexpected throws before stored data is touched. */
export function parseBackup(text: string): Backup {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BackupError("That file isn't a Third Set backup.")
  }
  if (!isObject(raw) || raw.app !== APP) throw new BackupError("That file isn't a Third Set backup.")
  if (typeof raw.format === 'number' && raw.format > FORMAT) {
    throw new BackupError('That backup came from a newer version. Close the app fully, reopen it to update, then try again.')
  }
  try {
    const file = obj(raw, 'file')
    const exportedAt = time(file.exportedAt, 'exportedAt')
    const backup: Backup = {
      app: APP,
      format: FORMAT,
      exportedAt,
      settings: { ...readSettings(file.settings), lastBackupAt: exportedAt },
      exercises: unique(list(file.exercises, 'exercises', readExercise), 'exercises'),
      days: unique(list(file.days, 'days', readDay), 'days'),
      workouts: unique(list(file.workouts, 'workouts', readWorkout), 'workouts'),
    }
    const known = new Set(backup.exercises.map((exercise) => exercise.id))
    for (const day of backup.days) {
      for (const slot of day.slots) if (!known.has(slot.exerciseId)) fail('days', 'has an exercise that is missing')
    }
    return backup
  } catch (error) {
    if (error instanceof Damaged) throw new BackupError(`That backup is damaged, so nothing was changed. (${error.message})`)
    throw error
  }
}

// Checks. Each returns a value of the right type or says which field was wrong.

class Damaged extends Error {}

function fail(field: string, problem: string): never {
  throw new Damaged(`${field} ${problem}`)
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const obj = (value: unknown, field: string) => (isObject(value) ? value : fail(field, "isn't a record"))
const bool = (value: unknown, field: string) => (typeof value === 'boolean' ? value : fail(field, "isn't yes or no"))
const orNull = <T>(value: unknown, read: (value: unknown) => T): T | null => (value === null ? null : read(value))

function str(value: unknown, field: string, max: number, allowEmpty = false): string {
  if (typeof value !== 'string' || value.length > max || (!allowEmpty && value === '')) fail(field, "isn't usable text")
  return value
}

function num(value: unknown, field: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) fail(field, 'is out of range')
  return value
}

function int(value: unknown, field: string, min: number, max: number): number {
  const n = num(value, field, min, max)
  return Number.isInteger(n) ? n : fail(field, "isn't a whole number")
}

const time = (value: unknown, field: string) => num(value, field, 0, 8.64e15)

function oneOf<T extends string>(value: unknown, field: string, options: readonly T[]): T {
  return options.find((option) => option === value) ?? fail(field, "isn't a known choice")
}

function list<T>(value: unknown, field: string, read: (value: unknown, field: string) => T): T[] {
  if (!Array.isArray(value)) fail(field, "isn't a list")
  return value.map((item, i) => read(item, `${field} ${i + 1}`))
}

function unique<T extends Saved>(records: T[], field: string): T[] {
  return new Set(records.map((record) => record.id)).size === records.length ? records : fail(field, 'has the same record twice')
}

function readSaved(raw: Record<string, unknown>, field: string): Saved {
  return {
    id: str(raw.id, `${field} id`, 200),
    createdAt: time(raw.createdAt, `${field} createdAt`),
    updatedAt: time(raw.updatedAt, `${field} updatedAt`),
    deletedAt: orNull(raw.deletedAt, (value) => time(value, `${field} deletedAt`)),
  }
}

function readWeight(value: unknown, field: string): Weight {
  const raw = obj(value, field)
  return { value: num(raw.value, `${field} weight`, 0, LIMITS.weight), unit: oneOf(raw.unit, `${field} unit`, ['lb', 'kg']) }
}

function readInfo(raw: Record<string, unknown>, field: string): ExerciseInfo {
  return {
    name: str(raw.name, `${field} name`, 200),
    muscle: oneOf(raw.muscle, `${field} muscle`, MUSCLES),
    helpers: list(raw.helpers, `${field} helpers`, (value, f) => oneOf(value, f, MUSCLES)),
    equipment: oneOf(raw.equipment, `${field} equipment`, EQUIPMENT),
    kind: oneOf(raw.kind, `${field} kind`, ['weight', 'bodyweight']),
    perHand: bool(raw.perHand, `${field} perHand`),
  }
}

function readExercise(value: unknown, field: string): Exercise {
  const raw = obj(value, field)
  return {
    ...readSaved(raw, field),
    ...readInfo(raw, field),
    step: orNull(raw.step, (v) => readWeight(v, `${field} step`)),
    note: str(raw.note, `${field} note`, 1000, true),
    custom: bool(raw.custom, `${field} custom`),
  }
}

function readReps(raw: Record<string, unknown>, field: string) {
  const repMin = int(raw.repMin, `${field} repMin`, 1, LIMITS.reps)
  return { repMin, repMax: int(raw.repMax, `${field} repMax`, repMin, LIMITS.reps) }
}

function readSlot(value: unknown, field: string): Slot {
  const raw = obj(value, field)
  return {
    id: str(raw.id, `${field} id`, 200),
    exerciseId: str(raw.exerciseId, `${field} exerciseId`, 200),
    sets: int(raw.sets, `${field} sets`, 1, LIMITS.sets),
    ...readReps(raw, field),
    restSeconds: orNull(raw.restSeconds, (v) => int(v, `${field} rest`, 0, LIMITS.restSeconds)),
    chosenWeight: orNull(raw.chosenWeight, (v) => ({
      ...readWeight(v, `${field} chosenWeight`),
      at: time(obj(v, field).at, `${field} chosenWeight time`),
    })),
  }
}

function readDay(value: unknown, field: string): Day {
  const raw = obj(value, field)
  return {
    ...readSaved(raw, field),
    name: str(raw.name, `${field} name`, 200),
    color: oneOf(raw.color, `${field} color`, DAY_COLORS),
    position: int(raw.position, `${field} position`, 0, 10000),
    slots: list(raw.slots, `${field} exercise`, readSlot),
  }
}

function readSet(value: unknown, field: string): LoggedSet {
  const raw = obj(value, field)
  return { ...readWeight(raw, field), reps: int(raw.reps, `${field} reps`, 0, LIMITS.reps), at: time(raw.at, `${field} time`) }
}

function readWorkoutExercise(value: unknown, field: string): WorkoutExercise {
  const raw = obj(value, field)
  return {
    slotId: str(raw.slotId, `${field} slotId`, 200),
    exerciseId: str(raw.exerciseId, `${field} exerciseId`, 200),
    ...readInfo(raw, field),
    ...readReps(raw, field),
    sets: list(raw.sets, `${field} set`, (v, f) => orNull(v, (set) => readSet(set, f))),
    moveUp: orNull(raw.moveUp, (v) => bool(v, `${field} moveUp`)),
  }
}

function readWorkout(value: unknown, field: string): Workout {
  const raw = obj(value, field)
  return {
    ...readSaved(raw, field),
    dayId: str(raw.dayId, `${field} dayId`, 200),
    dayName: str(raw.dayName, `${field} dayName`, 200),
    dayColor: oneOf(raw.dayColor, `${field} dayColor`, DAY_COLORS),
    startedAt: time(raw.startedAt, `${field} startedAt`),
    lastSetAt: time(raw.lastSetAt, `${field} lastSetAt`),
    exercises: list(raw.exercises, `${field} exercise`, readWorkoutExercise),
  }
}

function readSettings(value: unknown): Settings {
  const raw = obj(value, 'settings')
  const when = (v: unknown) => time(v, 'settings time')
  return {
    setUpAt: orNull(raw.setUpAt, when),
    unit: oneOf(raw.unit, 'settings unit', ['lb', 'kg']),
    restSeconds: int(raw.restSeconds, 'settings rest', 0, LIMITS.restSeconds),
    keepAwake: bool(raw.keepAwake, 'settings keepAwake'),
    lastBackupAt: orNull(raw.lastBackupAt, when),
    backupReminderSnoozedUntil: orNull(raw.backupReminderSnoozedUntil, when),
  }
}
