import { formatTime } from '../logic/format.ts'
import { activeWorkout, lastTime, planWeight } from '../logic/training.ts'
import { stepFor, tidy } from '../logic/weight.ts'
import { chooseWeight, removeSlot, updateExercise, updateSlot } from '../storage/store.ts'
import { LIMITS, type Slot, type Unit } from '../storage/types.ts'
import { useAppData } from '../ui/app-data.tsx'
import { go, links } from '../ui/route.ts'
import { Segmented } from '../ui/Segmented.tsx'
import { ControlRow, StepperRow } from '../ui/Stepper.tsx'
import { TextField } from '../ui/TextField.tsx'
import { attempt, notify } from '../ui/toast.tsx'
import { firstGuess } from './log/SetSheet.tsx'
import styles from './page.module.css'

const STEPS: Record<Unit, number[]> = {
  lb: [1, 2, 2.5, 5, 10, 15, 20, 25],
  kg: [0.5, 1, 1.25, 2, 2.5, 5, 7.5, 10],
}
const LOADS = [
  { value: 'total', label: 'Total' },
  { value: 'each', label: 'Each' },
] as const
const REST_STEP = 15

export function SlotPage({ dayId, slotId }: { dayId: string; slotId: string }) {
  const { days, exercises, workouts, settings } = useAppData()
  const day = days.find((d) => d.id === dayId)
  const slot = day?.slots.find((s) => s.id === slotId)
  const exercise = slot && exercises.get(slot.exerciseId)

  if (!day || !slot || !exercise) {
    return (
      <main className={styles.page}>
        <h1 className={styles.title}>That exercise isn't in your routine</h1>
        <a className="button white gap" href={links.day(day?.id)}>
          Back to routine
        </a>
      </main>
    )
  }

  const { unit } = settings
  const save = (changes: Partial<Slot>) => void attempt(() => updateSlot(day.id, slot.id, changes))
  const step = stepFor(exercise, unit)
  // Worked out the same way as on the log page, so the two always agree.
  const workout = activeWorkout(workouts, day.id, Date.now())
  const entry = workout?.exercises.find((e) => e.slotId === slot.id)
  const weight = planWeight(slot, exercise, entry, lastTime(workouts, slot, workout), unit)
  const setWeight = (value: number) => () => void attempt(() => chooseWeight(day.id, slot.id, { value: tidy(value), unit }))
  const setStep = (value: number | undefined) =>
    value === undefined ? undefined : () => void attempt(() => updateExercise(exercise.id, { step: { value, unit } }))
  const rest = slot.restSeconds ?? settings.restSeconds

  const remove = async () => {
    const undo = await attempt(() => removeSlot(day.id, slot.id))
    if (!undo) return
    go(links.day(day.id))
    notify(`${exercise.name} removed`, undo)
  }

  return (
    <main className={styles.page} data-color={day.color}>
      <a className={styles.back} href={links.day(day.id)}>
        Back to {day.name}
      </a>
      <h1 className={styles.title}>{exercise.name}</h1>
      <p className="quiet">
        {exercise.muscle}
        {exercise.helpers.length > 0 && `, with ${listWords(exercise.helpers).toLowerCase()} helping`}
      </p>

      <StepperRow
        label={exercise.kind === 'bodyweight' ? 'Added weight' : 'Weight now'}
        value={weight ? <>{weight.value} <small>{unit}</small></> : 'Not set'}
        onLess={weight && weight.value > 0 ? setWeight(Math.max(0, weight.value - step)) : undefined}
        onMore={setWeight(weight ? Math.min(LIMITS.weight, weight.value + step) : firstGuess(exercise, unit).value)}
      />
      {exercise.kind === 'weight' && (
        <ControlRow label="Weight is" hint={exercise.perHand ? "What's in each hand" : 'Everything added up'}>
          <Segmented
            compact
            label="Weight is"
            options={LOADS}
            value={exercise.perHand ? 'each' : 'total'}
            onChange={(value) => void attempt(() => updateExercise(exercise.id, { perHand: value === 'each' }))}
          />
        </ControlRow>
      )}
      <StepperRow
        label="Sets"
        value={slot.sets}
        onLess={slot.sets > 1 ? () => save({ sets: slot.sets - 1 }) : undefined}
        onMore={slot.sets < LIMITS.sets ? () => save({ sets: slot.sets + 1 }) : undefined}
      />
      <StepperRow
        label="Lowest reps"
        value={slot.repMin}
        onLess={slot.repMin > 1 ? () => save({ repMin: slot.repMin - 1 }) : undefined}
        onMore={
          slot.repMin < LIMITS.reps
            ? () => save({ repMin: slot.repMin + 1, repMax: Math.max(slot.repMax, slot.repMin + 1) })
            : undefined
        }
      />
      <StepperRow
        label="Highest reps"
        hint="Hit this on every set to move up"
        value={slot.repMax}
        onLess={
          slot.repMax > 1
            ? () => save({ repMax: slot.repMax - 1, repMin: Math.min(slot.repMin, slot.repMax - 1) })
            : undefined
        }
        onMore={slot.repMax < LIMITS.reps ? () => save({ repMax: slot.repMax + 1 }) : undefined}
      />
      <StepperRow
        label="Move up by"
        value={<>{step} <small>{unit}</small></>}
        onLess={setStep(STEPS[unit].findLast((s) => s < step))}
        onMore={setStep(STEPS[unit].find((s) => s > step))}
      />
      <StepperRow
        label="Rest"
        hint={slot.restSeconds === null ? 'Using your default' : undefined}
        value={formatTime(rest)}
        onLess={rest > 0 ? () => save({ restSeconds: Math.max(0, rest - REST_STEP) }) : undefined}
        onMore={rest < LIMITS.restSeconds ? () => save({ restSeconds: rest + REST_STEP }) : undefined}
      />
      <TextField
        label="Note"
        showLabel
        value={exercise.note}
        maxLength={LIMITS.note}
        placeholder="Seat height, pin number, grip"
        onSave={(note) => void attempt(() => updateExercise(exercise.id, { note }))}
      />

      <div className={styles.bottom} style={{ gridTemplateColumns: '1fr 1fr' }}>
        <a className="button" href={links.swap(day.id, slot.id)}>
          Swap exercise
        </a>
        <button className="button" onClick={() => void remove()}>
          Remove
        </button>
      </div>
    </main>
  )
}

function listWords(words: string[]): string {
  return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
}
