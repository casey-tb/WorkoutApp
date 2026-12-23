import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { isAppleMobile, isInstalled } from './platform.ts'

export type OfflineStatus = 'saving' | 'ready' | 'failed'

let status: OfflineStatus = 'saving'
const listeners = new Set<() => void>()

function setStatus(next: OfflineStatus) {
  status = next
  listeners.forEach((listener) => listener())
}

/** Saves the whole app on the device so it opens without a connection. Call once at launch. */
export function saveForOffline() {
  if (!('serviceWorker' in navigator)) return setStatus('failed')
  const update = registerSW({
    onNeedRefresh: () => {
      // The install page in Safari has nothing to interrupt, so it updates right away. iOS copies settings from this
      // page when the app is added to the home screen, and an old copy would bring old settings with it.
      if (isAppleMobile() && !isInstalled()) void update(true)
    },
    onRegisterError: () => {
      if (status !== 'ready') setStatus('failed')
    },
  })
  // Resolves only once every file is stored, including on later launches with no signal.
  void navigator.serviceWorker.ready.then(() => setStatus('ready'))
}

export function useOfflineStatus(): OfflineStatus {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => status,
  )
}
