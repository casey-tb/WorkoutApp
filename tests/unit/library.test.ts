import { expect, test } from 'vitest'
import { LIBRARY, libraryExercise, searchExercises } from '../../src/data/library.ts'
import { STARTERS } from '../../src/data/starters.ts'
import { EQUIPMENT, MUSCLES } from '../../src/storage/types.ts'

test('every library exercise is usable', () => {
  expect(new Set(LIBRARY.map((e) => e.id)).size).toBe(LIBRARY.length)
  for (const e of LIBRARY) {
    expect(MUSCLES).toContain(e.muscle)
    expect(EQUIPMENT).toContain(e.equipment)
    for (const helper of e.helpers) expect(MUSCLES).toContain(helper)
    expect(e.helpers).not.toContain(e.muscle)
  }
})

test('every starter split points at real exercises', () => {
  for (const day of STARTERS.flatMap((s) => s.days)) {
    for (const [id, , min, max] of day.exercises) {
      expect(libraryExercise(`lib:${id}`), id).toBeDefined()
      expect(min).toBeLessThan(max)
    }
  }
})

test('search finds lifts by the words people type', () => {
  const first = (query: string) => searchExercises(LIBRARY, query)[0]?.name
  expect(first('bench')).toBe('Bench press')
  expect(first('RDL')).toBe('Romanian deadlift')
  expect(first('press incline db')).toBe('Incline dumbbell press')
  expect(first('pull up')).toBe('Pull-up')
  expect(first('pullups')).toBe('Pull-up')
  expect(first('lat raise')).toBe('Lateral raise')
  expect(first('zzz')).toBeUndefined()
})
