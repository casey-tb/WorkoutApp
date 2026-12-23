import styles from './Segmented.module.css'

interface Props<T extends string> {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  compact?: boolean
}

export function Segmented<T extends string>({ label, options, value, onChange, compact }: Props<T>) {
  return (
    <div className={styles.group} role="group" aria-label={label} data-compact={compact}>
      {options.map((option) => (
        <button key={option.value} aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  )
}
