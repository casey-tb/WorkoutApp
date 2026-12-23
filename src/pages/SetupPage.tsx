import { useState } from 'react'
import { STARTERS, type Starter } from '../data/starters.ts'
import { setUp } from '../storage/store.ts'
import type { Unit } from '../storage/types.ts'
import { RestoreButton } from '../ui/backup-buttons.tsx'
import { Segmented } from '../ui/Segmented.tsx'
import { attempt } from '../ui/toast.tsx'
import page from './page.module.css'
import styles from './SetupPage.module.css'

const UNITS = [
  { value: 'lb', label: 'Pounds' },
  { value: 'kg', label: 'Kilograms' },
] as const

function describe({ days }: Starter): string {
  const exercises = days[0]!.exercises.length
  return exercises === 0 ? 'Start with one empty day' : `${days.length} days, ${exercises} exercises each`
}

export function SetupPage() {
  const [starter, setStarter] = useState(STARTERS[0]!)
  const [unit, setUnit] = useState<Unit>('lb')

  return (
    <main className={page.page}>
      <h1 className={styles.title}>Pick a split to start with</h1>
      <p className="quiet">It comes with exercises filled in. You can change any of it, any time.</p>
      <div className={styles.options} role="group" aria-label="Split">
        {STARTERS.map((option) => (
          <button key={option.id} aria-pressed={option === starter} onClick={() => setStarter(option)}>
            <span>
              <b>{option.name}</b>
              <small>{describe(option)}</small>
            </span>
            <span className={styles.dots} aria-hidden="true">
              {option.id !== 'own' && option.days.map((day) => <i key={day.name} data-color={day.color} />)}
            </span>
          </button>
        ))}
      </div>
      <h2 className={styles.unit}>Weight in</h2>
      <Segmented label="Weight in" options={UNITS} value={unit} onChange={setUnit} />
      <div className={page.bottom}>
        <button className="button white" onClick={() => void attempt(() => setUp(starter, unit))}>
          {starter.id === 'own' ? 'Start with an empty day' : `Start with ${starter.name.toLowerCase()}`}
        </button>
        <RestoreButton workoutsHere={0} />
      </div>
    </main>
  )
}
