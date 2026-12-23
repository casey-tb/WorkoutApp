import { useEffect } from 'react'

/** Stops the screen from turning off. The browser drops the lock when the app is hidden, so ask again on return. */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | undefined
    let stopped = false

    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        lock = await navigator.wakeLock.request('screen')
        if (stopped) await lock.release()
      } catch {
        // Low power mode refuses. The app works the same, the screen just dims.
      }
    }
    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [on])
}
