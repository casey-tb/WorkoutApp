import { useEffect, useLayoutEffect } from 'react'
import styles from './App.module.css'
import { AddPage } from './pages/AddPage.tsx'
import { InstallPage } from './pages/InstallPage.tsx'
import { LogPage } from './pages/LogPage.tsx'
import { ProgressPage } from './pages/ProgressPage.tsx'
import { RoutinePage } from './pages/RoutinePage.tsx'
import { SettingsPage } from './pages/SettingsPage.tsx'
import { SetupPage } from './pages/SetupPage.tsx'
import { SlotPage } from './pages/SlotPage.tsx'
import { isAppleMobile, isInstalled } from './platform.ts'
import { AppDataProvider, useAppData } from './ui/app-data.tsx'
import { ErrorScreen } from './ui/ErrorScreen.tsx'
import { links, useRoute } from './ui/route.ts'
import { Toast } from './ui/toast.tsx'

export function App() {
  // Safari and the home screen app keep separate data on iPhones. Workouts logged in Safari
  // would look lost after installing, so Safari only gets the install steps.
  if (isAppleMobile() && !isInstalled()) return <InstallPage />
  return (
    <ErrorScreen>
      <AppDataProvider>
        <Screens />
        <Toast />
      </AppDataProvider>
    </ErrorScreen>
  )
}

function Screens() {
  const { settings } = useAppData()
  const route = useRoute()
  const path = route.join('/')
  const isSetUp = settings.setUpAt !== null

  // The braces matter: scrollTo returns a promise in newer browsers, and React would call it as a cleanup.
  useLayoutEffect(() => {
    scrollTo(0, 0)
  }, [path, isSetUp])

  useEffect(() => {
    // Asks the browser not to clear saved workouts when the phone runs low on space.
    if (isSetUp) void navigator.storage?.persist?.()
  }, [isSetUp])

  if (!isSetUp) return <SetupPage />

  const [page, dayId, slotId, action] = route
  if (page === 'settings') return <SettingsPage />
  if (page === 'edit') {
    // Keys give each day and exercise a fresh page, so text fields never keep the last one's text.
    if (dayId && slotId === 'add') return <AddPage key={path} dayId={dayId} />
    if (dayId && slotId && action === 'swap') return <AddPage key={path} dayId={dayId} swapSlotId={slotId} />
    if (dayId && slotId) return <SlotPage key={path} dayId={dayId} slotId={slotId} />
    return <RoutinePage key={path} dayId={dayId} />
  }
  return (
    <>
      {page === 'progress' ? <ProgressPage /> : <LogPage />}
      <nav className={styles.tabs} aria-label="Main">
        <a href={links.log} aria-current={page === 'progress' ? undefined : 'page'}>
          Log
        </a>
        <a href={links.progress} aria-current={page === 'progress' ? 'page' : undefined}>
          Progress
        </a>
      </nav>
    </>
  )
}
