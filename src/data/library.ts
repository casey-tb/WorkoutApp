import type { ExerciseInfo } from '../storage/types.ts'
import list from './library.json'

export interface LibraryExercise extends ExerciseInfo {
  id: string
  common: boolean
}

export const LIBRARY = list as LibraryExercise[]
const byId = new Map(LIBRARY.map((item) => [item.id, item]))

export function libraryExercise(id: string): LibraryExercise | undefined {
  return byId.get(id)
}

const NICKNAMES: Record<string, string> = {
  rdl: 'romanian deadlift', ohp: 'overhead press', db: 'dumbbell', bb: 'barbell', bw: 'bodyweight',
  tricep: 'triceps', bicep: 'biceps', flye: 'fly', flys: 'fly', flies: 'fly', pullup: 'pull-up', pullups: 'pull-up', chinup: 'chin-up',
  chinups: 'chin-up', pushup: 'push-up', pushups: 'push-up', situp: 'sit-up', skullcrusher: 'skull crusher', delts: 'delt',
}

const words = (text: string) => text.toLowerCase().split(/[\s\-/()]+/).filter(Boolean)

/** Every typed word has to start a word in the name, in any order. Better matches keep their list order. */
export function searchExercises<T extends { name: string; equipment: string }>(items: T[], query: string): T[] {
  const typed = words(query).flatMap((word) => words(NICKNAMES[word] ?? word))
  if (typed.length === 0) return items
  return items.filter((item) => {
    const inName = words(`${item.name} ${item.equipment}`)
    return typed.every((word) => inName.some((candidate) => candidate.startsWith(word)))
  })
}
