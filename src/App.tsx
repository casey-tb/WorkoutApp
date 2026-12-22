import { useLayoutEffect, useSyncExternalStore } from 'react'
import styles from './App.module.css'
import { InstallPage } from './pages/InstallPage.tsx'
import { LogPage } from './pages/LogPage.tsx'
import { ProgressPage } from './pages/ProgressPage.tsx'
import { isAppleMobile, isInstalled } from './platform.ts'

const PAGES = [
  { hash: '#/log', label: 'Log', Page: LogPage },
  { hash: '#/progress', label: 'Progress', Page: ProgressPage },
] as const

function useHash(): string {
  return useSyncExternalStore(
    (onChange) => {
      addEventListener('hashchange', onChange)
      return () => removeEventListener('hashchange', onChange)
    },
    () => location.hash,
  )
}

export function App() {
  // Safari and the home screen app keep separate data on iPhones. Workouts logged in Safari
  // would look lost after installing, so Safari only gets the install steps.
  return isAppleMobile() && !isInstalled() ? <InstallPage /> : <Tabs />
}

function Tabs() {
  const hash = useHash()
  const current = PAGES.find((page) => page.hash === hash) ?? PAGES[0]

  // The braces matter: scrollTo returns a promise in newer browsers, and React would call it as a cleanup.
  useLayoutEffect(() => {
    scrollTo(0, 0)
  }, [current])

  return (
    <>
      <main className={styles.page}>
        <current.Page />
      </main>
      <nav className={styles.tabs} aria-label="Main">
        {PAGES.map(({ hash, label }) => (
          <a key={hash} href={hash} aria-current={hash === current.hash ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
    </>
  )
}
