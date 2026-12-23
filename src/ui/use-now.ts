import { useEffect, useState } from 'react'

/** The current time, refreshed on a beat and the moment the app comes back to the screen. */
export function useNow(everyMs = 30_000): number {
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const update = () => setNow(Date.now())
    const timer = setInterval(update, everyMs)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [everyMs])

  return now
}
