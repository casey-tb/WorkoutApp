import { useEffect, useSyncExternalStore } from 'react'
import styles from './toast.module.css'

interface Message {
  text: string
  undo?: () => Promise<void>
}

let message: Message | null = null
const listeners = new Set<() => void>()

function show(next: Message | null) {
  message = next
  listeners.forEach((listener) => listener())
}

export function notify(text: string, undo?: () => Promise<void>) {
  show({ text, undo })
}

/** Runs something that saves. If it fails, the person hears about it instead of trusting a set that isn't there. */
export async function attempt<T>(work: () => Promise<T>, failure = "That didn't save. Try again."): Promise<T | undefined> {
  try {
    return await work()
  } catch (error) {
    console.error(error)
    notify(failure)
    return undefined
  }
}

export function Toast() {
  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => message,
  )

  useEffect(() => {
    if (!current) return
    const timer = setTimeout(() => show(null), current.undo ? 8000 : 5000)
    return () => clearTimeout(timer)
  }, [current])

  return (
    <div className={styles.area} role="status">
      {current && (
        <div className={styles.toast}>
          <span>{current.text}</span>
          {current.undo && (
            <button
              onClick={() => {
                show(null)
                void attempt(current.undo!, "Couldn't undo that.")
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  )
}
