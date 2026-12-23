import { useMemo, useState } from 'react'
import { LIBRARY, searchExercises } from '../data/library.ts'
import { addSlot, createExercise, swapSlot } from '../storage/store.ts'
import { type Equipment, type ExerciseInfo, LIMITS, MUSCLES, type Muscle } from '../storage/types.ts'
import { useAppData } from '../ui/app-data.tsx'
import { go, links } from '../ui/route.ts'
import { TextField } from '../ui/TextField.tsx'
import { attempt, notify } from '../ui/toast.tsx'
import styles from './AddPage.module.css'
import page from './page.module.css'

/** Enough to browse without making an old phone draw hundreds of rows. */
const SHOWN = 60

interface Choice {
  id: string
  name: string
  muscle: Muscle
  equipment: Equipment
}

export function AddPage({ dayId, swapSlotId }: { dayId: string; swapSlotId?: string }) {
  const { days, exercises } = useAppData()
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<Muscle | null>(null)
  const [creating, setCreating] = useState(false)
  const day = days.find((d) => d.id === dayId)
  const swapping = day?.slots.find((slot) => slot.id === swapSlotId)

  const choices = useMemo<Choice[]>(() => {
    const mine = [...exercises.values()].filter((e) => e.custom && e.deletedAt === null)
    return [...mine.sort((a, b) => b.createdAt - a.createdAt), ...LIBRARY]
  }, [exercises])
  const found = searchExercises(choices, query).filter((choice) => !muscle || choice.muscle === muscle)

  if (!day || (swapSlotId && !swapping)) {
    return (
      <main className={page.page}>
        <h1 className={page.title}>That's no longer in your routine</h1>
        <a className="button white gap" href={links.day()}>
          Back to routine
        </a>
      </main>
    )
  }

  const choose = async (id: string, name: string) => {
    if (swapping) {
      const undo = await attempt(() => swapSlot(day.id, swapping.id, id))
      if (!undo) return
      go(links.day(day.id))
      notify(`Swapped to ${name}`, undo)
    } else {
      const undo = await attempt(() => addSlot(day.id, id))
      if (undo) notify(`${name} added`, undo)
    }
  }
  const create = async (info: ExerciseInfo) => {
    const id = await attempt(() => createExercise(info))
    if (!id) return
    setCreating(false)
    setQuery('')
    await choose(id, info.name)
  }

  const inDay = new Set(day.slots.map((slot) => slot.exerciseId))
  const swapName = swapping && exercises.get(swapping.exerciseId)?.name

  if (creating) return <CreateExercise name={query.trim()} muscle={muscle} color={day.color} onCreate={create} onCancel={() => setCreating(false)} />
  return (
    <main className={page.page} data-color={day.color}>
      <a className={page.back} href={swapping ? links.slot(day.id, swapping.id) : links.day(day.id)}>
        Back to {swapName ?? day.name}
      </a>
      <h1 className={page.title}>{swapName ? `Swap ${swapName}` : `Add to ${day.name}`}</h1>
      <input
        className={styles.search}
        type="search"
        aria-label="Search exercises"
        placeholder={`Search ${choices.length} exercises`}
        autoComplete="off"
        autoCorrect="off"
        enterKeyHint="search"
        maxLength={LIMITS.name}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
      />
      <div className={page.chips} role="group" aria-label="Muscle">
        <button className={page.chip} aria-pressed={muscle === null} onClick={() => setMuscle(null)}>
          All
        </button>
        {MUSCLES.map((m) => (
          <button key={m} className={page.chip} aria-pressed={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>
            {m}
          </button>
        ))}
      </div>
      <ul className={styles.results}>
        {found.slice(0, SHOWN).map((choice) => (
          <li key={choice.id}>
            <button onClick={() => void choose(choice.id, choice.name)}>
              <span>
                <b>{choice.name}</b>
                <small>
                  {choice.muscle}, {choice.equipment}
                  {inDay.has(choice.id) && `. Already in ${day.name}`}
                </small>
              </span>
              <strong>{swapping ? 'Swap' : 'Add'}</strong>
            </button>
          </li>
        ))}
      </ul>
      {found.length > SHOWN && <p className="quiet gap">{found.length - SHOWN} more. Search or pick a muscle to narrow it down.</p>}
      <div className={styles.create}>
        <button className="button" onClick={() => setCreating(true)}>
          {query.trim() ? `Create "${query.trim()}"` : 'Create your own'}
        </button>
      </div>
    </main>
  )
}

const LOADS: { label: string; info: Pick<ExerciseInfo, 'equipment' | 'kind' | 'perHand'> }[] = [
  { label: 'Barbell', info: { equipment: 'Barbell', kind: 'weight', perHand: false } },
  { label: 'Dumbbells', info: { equipment: 'Dumbbell', kind: 'weight', perHand: true } },
  { label: 'Machine', info: { equipment: 'Machine', kind: 'weight', perHand: false } },
  { label: 'Cable', info: { equipment: 'Cable', kind: 'weight', perHand: false } },
  { label: 'Bodyweight', info: { equipment: 'Bodyweight', kind: 'bodyweight', perHand: false } },
  { label: 'Other', info: { equipment: 'Other', kind: 'weight', perHand: false } },
]

interface CreateProps {
  name: string
  muscle: Muscle | null
  color: string
  onCreate: (info: ExerciseInfo) => Promise<void>
  onCancel: () => void
}

function CreateExercise({ name: startName, muscle: startMuscle, color, onCreate, onCancel }: CreateProps) {
  const [name, setName] = useState(startName)
  const [muscle, setMuscle] = useState(startMuscle)
  const [helpers, setHelpers] = useState<Muscle[]>([])
  const [load, setLoad] = useState<(typeof LOADS)[number] | null>(null)
  const ready = name !== '' && muscle && load

  return (
    <main className={page.page} data-color={color}>
      <button className={page.back} onClick={onCancel}>
        Back to search
      </button>
      <h1 className={page.title}>New exercise</h1>
      <TextField label="Name" showLabel value={name} maxLength={LIMITS.name} onSave={setName} />
      <h2 className={styles.question}>What do you load?</h2>
      <div className={`${page.chips} ${page.wrap}`} role="group" aria-label="What do you load?">
        {LOADS.map((option) => (
          <button key={option.label} className={page.chip} aria-pressed={load === option} onClick={() => setLoad(option)}>
            {option.label}
          </button>
        ))}
      </div>
      <h2 className={styles.question}>Main muscle</h2>
      <div className={`${page.chips} ${page.wrap}`} role="group" aria-label="Main muscle">
        {MUSCLES.map((m) => (
          <button
            key={m}
            className={page.chip}
            aria-pressed={muscle === m}
            onClick={() => {
              setMuscle(m)
              setHelpers(helpers.filter((helper) => helper !== m))
            }}
          >
            {m}
          </button>
        ))}
      </div>
      <h2 className={styles.question}>Muscles that help, if any</h2>
      <div className={`${page.chips} ${page.wrap}`} role="group" aria-label="Muscles that help">
        {MUSCLES.filter((m) => m !== muscle).map((m) => (
          <button
            key={m}
            className={page.chip}
            aria-pressed={helpers.includes(m)}
            onClick={() => setHelpers(helpers.includes(m) ? helpers.filter((h) => h !== m) : [...helpers, m])}
          >
            {m}
          </button>
        ))}
      </div>
      <div className={styles.create}>
        <button className="button day" disabled={!ready} onClick={() => ready && void onCreate({ name, muscle, helpers, ...load.info })}>
          {ready ? 'Create exercise' : `Pick ${[!name && 'a name', !load && 'what you load', !muscle && 'a main muscle'].filter(Boolean).join(' and ')}`}
        </button>
      </div>
    </main>
  )
}
