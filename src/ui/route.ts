import { useSyncExternalStore } from 'react'

// Pages live after the # because GitHub Pages can only serve one real page.

export const links = {
  log: '#/log',
  progress: '#/progress',
  settings: '#/settings',
  day: (dayId = '') => `#/edit/${dayId}`,
  add: (dayId: string) => `#/edit/${dayId}/add`,
  slot: (dayId: string, slotId: string) => `#/edit/${dayId}/${slotId}`,
  swap: (dayId: string, slotId: string) => `#/edit/${dayId}/${slotId}/swap`,
}

export function go(link: string, { replace = false } = {}) {
  if (replace) location.replace(link)
  else location.hash = link
}

export function useRoute(): string[] {
  const hash = useSyncExternalStore(
    (onChange) => {
      addEventListener('hashchange', onChange)
      return () => removeEventListener('hashchange', onChange)
    },
    () => location.hash,
  )
  return hash.replace(/^#\//, '').split('/')
}
