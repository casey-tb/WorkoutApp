import { type ReactNode, useEffect, useId, useRef } from 'react'
import type { DayColor } from '../storage/types.ts'
import styles from './Sheet.module.css'

interface Props {
  title: string
  color?: DayColor
  /** A small action beside the title. */
  action?: ReactNode
  onClose: () => void
  children: ReactNode
}

/** A panel that slides up from the bottom. Tapping outside closes it without saving. */
export function Sheet({ title, color, action, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    dialog.current?.showModal()
    // Otherwise focus lands on the first control, which could pop up the keyboard.
    content.current?.focus()
  }, [])

  return (
    <dialog
      ref={dialog}
      className={styles.sheet}
      data-color={color}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
    >
      <div ref={content} className={styles.content} tabIndex={-1}>
        <header>
          <h2 id={titleId}>{title}</h2>
          {action}
        </header>
        {children}
        <button className={styles.cancel} onClick={() => dialog.current?.close()}>
          Cancel
        </button>
      </div>
    </dialog>
  )
}
