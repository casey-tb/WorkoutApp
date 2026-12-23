import { useEffect } from 'react'
import { addDay, deleteDay, moveDay, removeSlot, updateDay } from '../storage/store.ts'
import { type Day, DAY_COLORS } from '../storage/types.ts'
import { useAppData } from '../ui/app-data.tsx'
import { Icon } from '../ui/icons.tsx'
import { go, links } from '../ui/route.ts'
import { TextField } from '../ui/TextField.tsx'
import { attempt, notify } from '../ui/toast.tsx'
import page from './page.module.css'
import styles from './RoutinePage.module.css'
import { SlotList } from './SlotList.tsx'

export function RoutinePage({ dayId }: { dayId?: string }) {
  const { days } = useAppData()
  const day = days.find((d) => d.id === dayId) ?? days[0]

  // After a delete, or with an old link, the address should match what's on screen.
  useEffect(() => {
    if (day && day.id !== dayId) go(links.day(day.id), { replace: true })
  }, [day, dayId])

  const add = async () => {
    const id = await attempt(addDay)
    if (id) go(links.day(id))
  }

  return (
    <main className={page.page} data-color={day?.color}>
      <div className={page.top}>
        <h1 className={styles.title}>Edit routine</h1>
        <a className={styles.done} href={links.log}>
          Done
        </a>
      </div>
      <nav className={page.chips} aria-label="Training days">
        {days.map((d) => (
          <a key={d.id} className={page.chip} href={links.day(d.id)} aria-current={d === day ? 'page' : undefined}>
            {d.name}
          </a>
        ))}
        <button className={styles.addDay} aria-label="Add a day" onClick={() => void add()}>
          <Icon name="plus" size={18} />
        </button>
      </nav>
      {day ? <DayEditor key={day.id} day={day} days={days} /> : <p className="quiet">You have no training days. Tap the plus to add one.</p>}
    </main>
  )
}

function DayEditor({ day, days }: { day: Day; days: Day[] }) {
  const index = days.indexOf(day)

  const remove = async () => {
    const undo = await attempt(() => deleteDay(day.id))
    if (undo) notify(`${day.name} deleted`, undo)
  }
  const removeExercise = async (slotId: string, name: string) => {
    const undo = await attempt(() => removeSlot(day.id, slotId))
    if (undo) notify(`${name} removed`, undo)
  }

  return (
    <>
      <TextField
        label="Day name"
        value={day.name}
        maxLength={24}
        required
        onSave={(name) => void attempt(() => updateDay(day.id, { name }))}
      />
      <div className={styles.colors} role="group" aria-label="Day color">
        {DAY_COLORS.map((color) => (
          <button
            key={color}
            data-color={color}
            aria-label={color}
            aria-pressed={color === day.color}
            onClick={() => void attempt(() => updateDay(day.id, { color }))}
          />
        ))}
      </div>

      <SlotList day={day} onRemove={(slotId, name) => void removeExercise(slotId, name)} />

      <div className={page.bottom}>
        <a className="button day" href={links.add(day.id)}>
          Add exercise
        </a>
        <div className={styles.dayActions}>
          <button disabled={index === 0} onClick={() => void attempt(() => moveDay(day.id, -1))}>
            Move earlier
          </button>
          <button disabled={index === days.length - 1} onClick={() => void attempt(() => moveDay(day.id, 1))}>
            Move later
          </button>
          <button onClick={() => void remove()}>Delete day</button>
        </div>
      </div>
    </>
  )
}

