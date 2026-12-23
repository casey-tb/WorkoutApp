import { useRef } from 'react'
import { describeRange, describeSets, weightParts } from '../../logic/format.ts'
import { isComplete, movesUp, planReps, topWeight } from '../../logic/training.ts'
import { describeWeight, stepFor, tidy, toUnit } from '../../logic/weight.ts'
import { logSet, setMoveUp } from '../../storage/store.ts'
import type { Weight, WorkoutExercise } from '../../storage/types.ts'
import { Icon } from '../../ui/icons.tsx'
import { attempt } from '../../ui/toast.tsx'
import styles from './ExerciseRow.module.css'
import type { RowData } from './row-data.ts'

const DOUBLE_TAP = 500

interface Props {
  row: RowData
  isNext: boolean
  onOpenWeight: () => void
  onOpenSet: (index: number) => void
}

export function ExerciseRow({ row, isNext, onOpenWeight, onOpenSet }: Props) {
  const { day, slot, exercise, entry, last, unit, weight } = row
  const sets = entry?.sets ?? Array.from({ length: slot.sets }, () => null)
  const nextIndex = isNext ? sets.indexOf(null) : -1
  const justLogged = useRef({ index: -1, at: 0 })

  const tapSet = (index: number, reps: number) => {
    // A bouncy thumb logs the set once and doesn't open the fix panel on top of it.
    if (justLogged.current.index === index && Date.now() - justLogged.current.at < DOUBLE_TAP) return
    if (sets[index] || !weight) return onOpenSet(index)
    justLogged.current = { index, at: Date.now() }
    void attempt(() => logSet({ dayId: day.id, slotId: slot.id, index, weight, reps }))
  }

  return (
    <li className={styles.row}>
      <div className={sets.length > 3 ? styles.stacked : styles.beside}>
        <button className={styles.info} onClick={onOpenWeight}>
          <span className={styles.name}>{exercise.name}</span>
          <WeightLine row={row} />
          <span className={styles.last}>
            {last ? `Last ${describeSets(last, unit)}` : `First time. ${describeRange(slot)} reps`}
          </span>
          {exercise.note && <span className={styles.last}>{exercise.note}</span>}
        </button>
        <div className={styles.sets}>
          {sets.map((set, index) => {
            const reps = set?.reps ?? planReps(slot, index, weight, entry, last)
            return (
              <button
                key={index}
                className={set ? styles.done : index === nextIndex ? styles.next : undefined}
                aria-label={`${exercise.name} set ${index + 1}, ${reps} reps, ${set ? 'done' : 'not done'}`}
                onClick={() => tapSet(index, reps)}
              >
                {reps}
              </button>
            )
          })}
        </div>
      </div>
      {entry && isComplete(entry) && <MoveUp row={row} entry={entry} />}
    </li>
  )
}

function WeightLine({ row: { exercise, last, unit, weight } }: { row: RowData }) {
  if (!weight) return <span className={styles.noWeight}>Add weight</span>
  const [number, words] = weightParts(weight, exercise)
  const before = last && toUnit(topWeight(last)!, unit, stepFor(exercise, unit))
  const change = before ? tidy(weight.value - before.value) : 0
  return (
    <span className={styles.weight}>
      <b data-words={!/\d/.test(number)}>{number}</b>
      {words && <span>{words}</span>}
      {change > 0 && <strong>up {change}</strong>}
      {change < 0 && <span>down {-change}</span>}
    </span>
  )
}

function MoveUp({ row: { slot, exercise, workout, unit }, entry }: { row: RowData; entry: WorkoutExercise }) {
  const on = movesUp(entry)
  const step = stepFor(exercise, unit)
  const top = toUnit(topWeight(entry)!, unit, step)
  const next: Weight = { value: tidy(top.value + step), unit }
  return (
    <button
      className={styles.moveUp}
      role="checkbox"
      aria-checked={on}
      onClick={() => void attempt(() => setMoveUp(workout!.id, slot.id, !on))}
    >
      <span className={styles.check}>{on && <Icon name="check" size={14} />}</span>
      {top.value === 0 ? `Add ${next.value} ${unit} next time` : `Move up to ${describeWeight(next, exercise)} next time`}
    </button>
  )
}
