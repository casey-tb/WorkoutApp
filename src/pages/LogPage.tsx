import { useEffect, useRef, useState } from 'react'
import { describeSets, formatTime } from '../logic/format.ts'
import { activeWorkout, isComplete, lastTime, loggedSets, nextDay, planWeight, shouldRemindBackup, WORKOUT_GAP } from '../logic/training.ts'
import { stopRest, updateSettings } from '../storage/store.ts'
import type { Day, RestTimer, Workout } from '../storage/types.ts'
import { useAppData } from '../ui/app-data.tsx'
import { links } from '../ui/route.ts'
import { attempt } from '../ui/toast.tsx'
import { useNow } from '../ui/use-now.ts'
import { useWakeLock } from '../ui/use-wake-lock.ts'
import { ExerciseRow } from './log/ExerciseRow.tsx'
import type { RowData } from './log/row-data.ts'
import { SetSheet } from './log/SetSheet.tsx'
import { WeightSheet } from './log/WeightSheet.tsx'
import styles from './LogPage.module.css'

const MINUTE = 60_000
/** How long after zero a rest timer nobody dismissed goes away. */
const FORGOTTEN = 10 * MINUTE

// Kept outside the page so a trip to Edit and back doesn't lose the day you picked.
let picked: { dayId: string; at: number } | null = null

type OpenSheet = { slotId: string; set: number | null }

export function LogPage() {
  const { days, workouts, exercises, settings, rest } = useAppData()
  const now = useNow()
  const [, rerender] = useState(0)
  const [sheet, setSheet] = useState<OpenSheet | null>(null)

  const lastSetAt = workouts[0]?.lastSetAt ?? 0
  // Not for the whole four hours a workout can stay open, or a forgotten phone would drain its battery.
  useWakeLock(settings.keepAwake && now - lastSetAt < 20 * MINUTE)

  // A day picked yesterday shouldn't still be showing today.
  const stillPicked = picked && now - Math.max(picked.at, lastSetAt) < WORKOUT_GAP ? picked.dayId : null
  const day = days.find((d) => d.id === stillPicked) ?? nextDay(days, workouts, now)

  if (!day) {
    return (
      <main className={styles.page}>
        <div className={styles.nothing}>
          <h1>No training days</h1>
          <p className="quiet gap">Add a day to start logging again. Your past workouts are still saved.</p>
          <a className="button white gap" href={links.day()}>
            Edit routine
          </a>
        </div>
      </main>
    )
  }

  const workout = activeWorkout(workouts, day.id, now)
  const rows: RowData[] = day.slots.flatMap((slot) => {
    const exercise = exercises.get(slot.exerciseId)
    if (!exercise) return []
    const entry = workout?.exercises.find((e) => e.slotId === slot.id)
    const last = lastTime(workouts, slot, workout)
    return [{ day, slot, exercise, workout, entry, last, unit: settings.unit, weight: planWeight(slot, exercise, entry, last, settings.unit) }]
  })
  // Sets from an exercise that was swapped or removed partway through. They still count, so they still show.
  const also = workout?.exercises.filter((e) => loggedSets(e).length > 0 && !day.slots.some((slot) => slot.id === e.slotId)) ?? []
  const resting = rest && now < rest.endsAt + FORGOTTEN ? rest : null
  const nextSlotId = findNext(rows)
  const open = sheet && rows.find((row) => row.slot.id === sheet.slotId)
  const isDone = rows.length > 0 && rows.every((row) => row.entry && isComplete(row.entry))

  return (
    <main className={styles.page} data-color={day.color}>
      <h1 className={styles.hidden}>Log</h1>
      <header className={styles.top}>
        <DayTabs
          days={days}
          current={day}
          onPick={(dayId) => {
            picked = { dayId, at: Date.now() }
            rerender((n) => n + 1)
          }}
        />
        <a href={links.day(day.id)}>Edit</a>
      </header>

      {rows.length === 0 ? (
        <div className={styles.nothing}>
          <h2>{day.name} has no exercises yet</h2>
          <a className="button day gap" href={links.add(day.id)}>
            Add exercise
          </a>
        </div>
      ) : (
        <ul className={styles.rows}>
          {rows.map((row) => (
            <ExerciseRow
              key={row.slot.id}
              row={row}
              isNext={row.slot.id === nextSlotId}
              onOpenWeight={() => setSheet({ slotId: row.slot.id, set: null })}
              onOpenSet={(set) => setSheet({ slotId: row.slot.id, set })}
            />
          ))}
        </ul>
      )}

      {also.length > 0 && (
        <section className={styles.also}>
          <h2>Also today</h2>
          {also.map((entry) => (
            <p key={entry.slotId}>
              {entry.name}: {describeSets(entry, settings.unit)}
            </p>
          ))}
        </section>
      )}

      <div className={styles.bar}>
        {resting ? (
          <RestBar key={resting.startedAt} rest={resting} />
        ) : isDone && workout ? (
          <DoneBar workout={workout} />
        ) : shouldRemindBackup(settings, workouts, now) ? (
          <BackupBar />
        ) : null}
      </div>

      {open && sheet.set === null && <WeightSheet row={open} onClose={() => setSheet(null)} />}
      {open && sheet.set !== null && <SetSheet row={open} index={sheet.set} onClose={() => setSheet(null)} />}
    </main>
  )
}

/** The exercise to do next: the one in progress, or the first unfinished one. */
function findNext(rows: RowData[]): string | undefined {
  const unfinished = rows.filter((row) => !row.entry || !isComplete(row.entry))
  const latest = (row: RowData) => Math.max(0, ...loggedSets(row.entry).map((set) => set.at))
  const started = unfinished.filter((row) => latest(row) > 0).sort((a, b) => latest(b) - latest(a))
  return (started[0] ?? unfinished[0])?.slot.id
}

function DayTabs({ days, current, onPick }: { days: Day[]; current: Day; onPick: (dayId: string) => void }) {
  const selected = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    selected.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [current.id])

  return (
    <div className={styles.days} role="group" aria-label="Training day">
      {days.map((day) => (
        <button
          key={day.id}
          ref={day.id === current.id ? selected : undefined}
          data-color={day.color}
          aria-pressed={day.id === current.id}
          onClick={() => onPick(day.id)}
        >
          {day.name}
        </button>
      ))}
    </div>
  )
}

function RestBar({ rest }: { rest: RestTimer }) {
  // Counted from the saved end time, so it's right even after the phone was locked.
  const now = useNow(250)
  const left = Math.ceil((rest.endsAt - now) / 1000)

  return left > 0 ? (
    <div className={styles.rest} data-color={rest.color} role="timer">
      <span>
        Rest <b>{formatTime(left)}</b>
      </span>
      <button onClick={() => void attempt(stopRest)}>Skip</button>
    </div>
  ) : (
    <div className={`${styles.rest} ${styles.over}`} data-color={rest.color} role="timer">
      <span>
        Rest is up <b>+{formatTime(-left)}</b>
      </span>
      <button onClick={() => void attempt(stopRest)}>Hide</button>
    </div>
  )
}

function DoneBar({ workout }: { workout: Workout }) {
  const sets = workout.exercises.reduce((total, entry) => total + loggedSets(entry).length, 0)
  const minutes = Math.max(1, Math.round((workout.lastSetAt - workout.startedAt) / MINUTE))
  return (
    <div className={styles.note}>
      <span>
        <b>{workout.dayName} is done.</b> {sets} sets in {minutes} min.
      </span>
    </div>
  )
}

function BackupBar() {
  const later = () => updateSettings({ backupReminderSnoozedUntil: Date.now() + 3 * 24 * 60 * MINUTE })
  return (
    <div className={styles.note}>
      <span>Your workouts need a backup.</span>
      <button onClick={() => void attempt(later)}>Later</button>
      <a href={links.settings}>Back up</a>
    </div>
  )
}

