import { expect, test } from 'vitest'
import { describeWeight, platesPerSide, stepFor, toUnit } from '../../src/logic/weight.ts'

const lb = (value: number) => ({ value, unit: 'lb' as const })
const kg = (value: number) => ({ value, unit: 'kg' as const })

test('plates for one side', () => {
  expect(platesPerSide(lb(190))).toEqual([45, 25, 2.5])
  expect(platesPerSide(lb(405))).toEqual([45, 45, 45, 45])
  expect(platesPerSide(lb(45))).toEqual([])
  expect(platesPerSide(kg(142.5))).toEqual([25, 25, 10, 1.25])
  expect(platesPerSide(lb(191))).toBeNull()
  expect(platesPerSide(lb(40))).toBeNull()
})

test('switching units rounds to a weight you can load, and the same unit is left alone', () => {
  expect(toUnit(lb(225), 'kg', 2.5)).toEqual(kg(102.5))
  expect(toUnit(kg(100), 'lb', 5)).toEqual(lb(220))
  expect(toUnit(lb(187), 'lb', 5)).toEqual(lb(187))
})

test('a step in the other unit falls back to the default', () => {
  expect(stepFor({ step: lb(2.5) }, 'lb')).toBe(2.5)
  expect(stepFor({ step: lb(2.5) }, 'kg')).toBe(2.5)
  expect(stepFor({ step: lb(10) }, 'kg')).toBe(2.5)
  expect(stepFor({ step: null }, 'lb')).toBe(5)
})

test('weights read the way a lifter would say them', () => {
  const dumbbell = { kind: 'weight', perHand: true, equipment: 'Dumbbell' } as const
  const pullUp = { kind: 'bodyweight', perHand: false, equipment: 'Bodyweight' } as const
  expect(describeWeight(lb(60), dumbbell)).toBe('60 lb each')
  expect(describeWeight(lb(0), pullUp)).toBe('Bodyweight')
  expect(describeWeight(lb(25), pullUp)).toBe('+25 lb')
})
