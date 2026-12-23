import { useState } from 'react'
import styles from './TextField.module.css'

interface Props {
  label: string
  /** The label is always read out. Showing it is optional. */
  showLabel?: boolean
  value: string
  onSave: (value: string) => void
  maxLength: number
  placeholder?: string
  /** Leaving the field blank puts the old text back. */
  required?: boolean
}

/** Saves on every keystroke, so there's no save button to forget. */
export function TextField({ label, showLabel, value, onSave, maxLength, placeholder, required }: Props) {
  const [text, setText] = useState(value)

  return (
    <label className={styles.field}>
      {showLabel && <span>{label}</span>}
      <input
        aria-label={label}
        value={text}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="done"
        onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
        onChange={(event) => {
          setText(event.target.value)
          const next = event.target.value.trim()
          if (next || !required) onSave(next)
        }}
        onBlur={() => required && !text.trim() && setText(value)}
      />
    </label>
  )
}
