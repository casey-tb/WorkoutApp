import { useState } from 'react'
import { describeWeight, barWeight, stepFor } from '../../logic/weight.ts'
import { planReps } from '../../logic/training.ts'
import { logSet, removeSet } from '../../storage/store.ts'
import { type Exercise, LIMITS, type Unit, type Weight } from '../../storage/types.ts'
import { Sheet } from '../../ui/Sheet.tsx'
import { BigStepper } from '../../ui/Stepper.tsx'
import { attempt } from '../../ui/toast.tsx'
import { Plates } from './Plates.tsx'
import type { RowData } from './row-data.ts'

/** A starting point when there's no history, close enough to reach with a few taps. */
export function firstGuess(exercise: Exercise, unit: Unit): Weight {
  if (exercise.kind === 'bodyweight') return { value: 0, unit }
  return { value: exercise.equipment === 'Barbell' ? barWeight(unit) : unit === 'lb' ? 20 : 10, unit }
}

export const weightUnitText = (exercise: Exercise, unit: Unit) =>
  exercise.kind === 'bodyweight' ? `${unit} added` : exercise.perHand ? `${unit} each` : unit

/** Fixes a logged set, or logs the first one when the app doesn't know the weight yet. */
export function SetSheet({ row, index, onClose }: { row: RowData; index: number; onClose: () => void }) {
  const { day, slot, exercise, workout, entry, last, unit } = row
  const logged = entry?.sets[index] ?? null
  // A logged set keeps the unit it was logged in, so opening it can't round the number.
  const [weight, setWeight] = useState<Weight>(() =>
    logged ? { value: logged.value, unit: logged.unit } : (row.weight ?? firstGuess(exercise, unit)),
  )
  const [reps, setReps] = useState(() => logged?.reps ?? planReps(slot, index, row.weight, entry, last))

  const save = () => {
    onClose()
    void attempt(() => logSet({ dayId: day.id, slotId: slot.id, index, weight, reps }))
  }
  const remove = () => {
    onClose()
    void attempt(() => removeSet(workout!.id, slot.id, index, slot.sets))
  }

  return (
    <Sheet
      title={`${exercise.name}, set ${index + 1}`}
      color={day.color}
      onClose={onClose}
      action={logged && <button onClick={remove}>Remove set</button>}
    >
      <BigStepper
        label="weight"
        value={weight.value}
        step={stepFor(exercise, weight.unit)}
        max={LIMITS.weight}
        unit={weightUnitText(exercise, weight.unit)}
        onChange={(value) => setWeight({ value, unit: weight.unit })}
      />
      {exercise.equipment === 'Barbell' ? <Plates weight={weight} /> : <div className="gap" />}
      <BigStepper label="reps" value={reps} max={LIMITS.reps} unit="reps" onChange={setReps} />
      <button className="button day gap" onClick={save}>
        Save {describeWeight(weight, exercise)} × {reps}
      </button>
    </Sheet>
  )
}
