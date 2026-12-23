import { type ReactNode, useState } from 'react'
import { tidy } from '../logic/weight.ts'
import { Icon } from './icons.tsx'
import styles from './Stepper.module.css'

interface Props {
  label: string
  value: number
  onChange: (value: number) => void
  step?: number
  min?: number
  max: number
  unit?: string
}

/** Wide enough for the digits, so the unit sits right beside them. A dot is about half as wide as a digit. */
const textWidth = (text: string) => `${Math.max(1, text.length - (text.includes('.') ? 0.5 : 0)) * 0.64}em`

const clamp = (value: number, min: number, max: number) => tidy(Math.min(max, Math.max(min, value)))

/** Big minus and plus buttons around a number that can also be typed. */
export function BigStepper({ label, value, onChange, step = 1, min = 0, max, unit }: Props) {
  // Only set while typing, so a half-typed "12." isn't cleaned up under the person's thumb.
  const [typed, setTyped] = useState<string | null>(null)
  const text = typed ?? String(value)
  const whole = Number.isInteger(step) && unit === 'reps'

  const change = (next: number) => {
    setTyped(null)
    onChange(clamp(next, min, max))
  }

  return (
    <div className={styles.big} data-long={text.length > 4 || undefined}>
      <button aria-label={`Less ${label}`} disabled={value <= min} onClick={() => change(value - step)}>
        <Icon name="minus" />
      </button>
      <label className={styles.number}>
        <input
          aria-label={label}
          inputMode={whole ? 'numeric' : 'decimal'}
          autoComplete="off"
          enterKeyHint="done"
          value={text}
          style={{ width: textWidth(text) }}
          onFocus={(event) => event.target.select()}
          onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
          onBlur={() => setTyped(null)}
          onChange={(event) => {
            const next = event.target.value.replace(',', '.')
            if (!(whole ? /^\d{0,3}$/ : /^\d{0,4}(\.\d{0,2})?$/).test(next)) return
            setTyped(next)
            const number = Number(next)
            if (next !== '' && next !== '.') onChange(clamp(number, min, max))
          }}
        />
        {unit && <span>{unit}</span>}
      </label>
      <button aria-label={`More ${label}`} disabled={value >= max} onClick={() => change(value + step)}>
        <Icon name="plus" />
      </button>
    </div>
  )
}

interface RowProps {
  label: string
  hint?: string
  value: ReactNode
  onLess?: () => void
  onMore?: () => void
}

/** A settings row with small minus and plus buttons. Leave out a handler to disable that side. */
export function StepperRow({ label, hint, value, onLess, onMore }: RowProps) {
  return (
    <div className={styles.row}>
      <div>
        <div className={styles.label}>{label}</div>
        {hint && <div className={styles.hint}>{hint}</div>}
      </div>
      <div className={styles.small} role="group" aria-label={label}>
        <button aria-label={`${label}: less`} disabled={!onLess} onClick={onLess}>
          <Icon name="minus" size={20} />
        </button>
        <output>{value}</output>
        <button aria-label={`${label}: more`} disabled={!onMore} onClick={onMore}>
          <Icon name="plus" size={20} />
        </button>
      </div>
    </div>
  )
}

/** A row like the one above, with any control on the right. */
export function ControlRow({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className={styles.row}>
      <div>
        <div className={styles.label}>{label}</div>
        {hint && <div className={styles.hint}>{hint}</div>}
      </div>
      {children}
    </div>
  )
}
