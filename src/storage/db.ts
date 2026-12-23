import Dexie, { type EntityTable, type Table } from 'dexie'
import type { Day, Exercise, RestTimer, Settings, Workout } from './types.ts'

export type MetaRecord = { key: 'settings'; value: Settings } | { key: 'rest'; value: RestTimer }

/**
 * Only files in this folder may import this. Screens go through store.ts and backup.ts.
 *
 * Every project on the same github.io address shares browser storage, so the name has to stay unique.
 * To change a stored shape, add version(2) with an upgrade(). Never edit version(1), because phones already have it.
 */
class AppDatabase extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>
  days!: EntityTable<Day, 'id'>
  workouts!: EntityTable<Workout, 'id'>
  meta!: Table<MetaRecord, MetaRecord['key']>

  constructor() {
    // Strict waits until a set is really on disk, so a crash or a dead battery can't take it back.
    super('third-set', { chromeTransactionDurability: 'strict' })
    this.version(1).stores({
      exercises: 'id',
      days: 'id',
      workouts: 'id, lastSetAt',
      meta: 'key',
    })
  }
}

export const db = new AppDatabase()

/**
 * Runs a write as one all-or-nothing step. iOS sometimes drops the database connection while the app is in
 * the background, so a failed write gets one more try on a fresh connection before anyone hears about it.
 */
export async function write<T>(work: () => Promise<T>): Promise<T> {
  const run = () => db.transaction('rw', [db.exercises, db.days, db.workouts, db.meta], work)
  try {
    return await run()
  } catch (error) {
    if (!isLostConnection(error)) throw error
    db.close()
    await db.open()
    return run()
  }
}

function isLostConnection(error: unknown): boolean {
  const { name, message } = error as Error
  return ['DatabaseClosedError', 'InvalidStateError', 'UnknownError'].includes(name) || /connection.*(lost|clos)/i.test(message)
}
