import { useState } from 'react'
import { describeRange } from '../../logic/format.ts'
import { describeWeight, stepFor } from '../../logic/weight.ts'
import { addSet, chooseWeight } from '../../storage/store.ts'
import { LIMITS } from '../../storage/types.ts'
import { links } from '../../ui/route.ts'
import { Sheet } from '../../ui/Sheet.tsx'
import { BigStepper } from '../../ui/Stepper.tsx'
import { attempt } from '../../ui/toast.tsx'
import { Plates } from './Plates.tsx'
import type { RowData } from './row-data.ts'
import { firstGuess, weightUnitText } from './SetSheet.tsx'
import styles from './WeightSheet.module.css'

/** Opens from an exercise's name. Changes the weight for the sets that are left. */
export function WeightSheet({ row, onClose }: { row: RowData; onClose: () => void }) {
  const { day, slot, exercise, workout, entry, unit } = row
  const [weight, setWeight] = useState(row.weight ?? firstGuess(exercise, unit))

  return (
    <Sheet
      title={exercise.name}
      color={day.color}
      onClose={onClose}
      action={
        <button onClick={() => (location.hash = links.slot(day.id, slot.id))}>Edit</button>
      }
    >
      <p className="quiet">
        {describeRange(slot)} reps
      </p>
      <div className="gap" />
      <BigStepper
        label="weight"
        value={weight.value}
        step={stepFor(exercise, unit)}
        max={LIMITS.weight}
        unit={weightUnitText(exercise, unit)}
        onChange={(value) => setWeight({ value, unit })}
      />
      {exercise.equipment === 'Barbell' && <Plates weight={weight} />}
      <div className={styles.buttons}>
        <button
          className="button day"
          onClick={() => {
            onClose()
            void attempt(() => chooseWeight(day.id, slot.id, weight))
          }}
        >
          Use {describeWeight(weight, exercise).toLowerCase()}
        </button>
        {entry && entry.sets.length < LIMITS.sets && (
          <button
            className="button"
            onClick={() => {
              onClose()
              void attempt(() => addSet(workout!.id, slot.id))
            }}
          >
            Add a set today
          </button>
        )}
      </div>
    </Sheet>
  )
}
