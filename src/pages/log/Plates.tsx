import { barWeight, platesPerSide } from '../../logic/weight.ts'
import type { Weight } from '../../storage/types.ts'
import styles from './Plates.module.css'

/** What to load on each side of a standard bar. */
export function Plates({ weight }: { weight: Weight }) {
  const plates = platesPerSide(weight)
  const bar = barWeight(weight.unit)
  if (!plates) {
    return (
      <p className={styles.plates}>
        {weight.value < bar ? `The bar alone is ${bar} ${weight.unit}` : "Standard plates can't make this exactly"}
      </p>
    )
  }
  if (plates.length === 0) return <p className={styles.plates}>Just the bar</p>

  const biggest = weight.unit === 'lb' ? 45 : 25
  let x = 10
  const drawn = plates.map((plate) => {
    const share = plate / biggest
    const shape = { x, width: 5 + 9 * share, height: 14 + 32 * Math.sqrt(share) }
    x += shape.width + 2
    return shape
  })
  return (
    <p className={styles.plates}>
      <svg width={x + 12} height="48" viewBox={`0 0 ${x + 12} 48`} aria-hidden="true">
        <rect y="21" width={x + 12} height="6" rx="3" />
        {drawn.map((plate, i) => (
          <rect key={i} className={styles.plate} x={plate.x} y={24 - plate.height / 2} width={plate.width} height={plate.height} rx="3" />
        ))}
      </svg>
      <span>Each side: {plates.join(', ')}</span>
    </p>
  )
}
