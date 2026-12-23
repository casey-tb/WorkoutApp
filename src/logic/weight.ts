import type { ExerciseInfo, Unit, Weight } from '../storage/types.ts'

const LB_PER_KG = 2.20462262

export function defaultStep(unit: Unit): number {
  return unit === 'lb' ? 5 : 2.5
}

export function stepFor(exercise: { step: Weight | null }, unit: Unit): number {
  return exercise.step?.unit === unit ? exercise.step.value : defaultStep(unit)
}

/** Changes the unit, rounding to a weight you could actually load. The same unit is returned untouched. */
export function toUnit(weight: Weight, unit: Unit, step: number): Weight {
  if (weight.unit === unit) return { value: weight.value, unit }
  const exact = unit === 'lb' ? weight.value * LB_PER_KG : weight.value / LB_PER_KG
  return { value: tidy(Math.round(exact / step) * step), unit }
}

/** Compares weights that may be in different units. */
export function inPounds(weight: Weight): number {
  return weight.unit === 'lb' ? weight.value : weight.value * LB_PER_KG
}

/** Clears floating point leftovers, like 72.50000000000001. */
export function tidy(value: number): number {
  return Math.round(value * 100) / 100
}

/** "190 lb", "60 lb each", "Bodyweight" or "+25 lb". */
export function describeWeight(weight: Weight, exercise: Pick<ExerciseInfo, 'kind' | 'perHand' | 'equipment'>): string {
  if (exercise.kind === 'bodyweight') {
    if (weight.value === 0) return exercise.equipment === 'Bands' ? 'Band' : 'Bodyweight'
    return `+${weight.value} ${weight.unit}`
  }
  return `${weight.value} ${weight.unit}${exercise.perHand ? ' each' : ''}`
}

const PLATES: Record<Unit, { bar: number; sizes: number[] }> = {
  lb: { bar: 45, sizes: [45, 35, 25, 10, 5, 2.5] },
  kg: { bar: 20, sizes: [25, 20, 15, 10, 5, 2.5, 1.25] },
}

export function barWeight(unit: Unit): number {
  return PLATES[unit].bar
}

/** Plates for one side of a standard bar, heaviest first. Null when standard plates can't make the weight. */
export function platesPerSide({ value, unit }: Weight): number[] | null {
  const { bar, sizes } = PLATES[unit]
  let left = (value - bar) / 2
  if (left < 0) return null
  const plates: number[] = []
  for (const size of sizes) {
    while (left >= size) {
      plates.push(size)
      left = tidy(left - size)
    }
  }
  return left === 0 ? plates : null
}
