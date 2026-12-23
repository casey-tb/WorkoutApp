import empty from '../ui/empty.module.css'
import { useAppData } from '../ui/app-data.tsx'
import { links } from '../ui/route.ts'
import styles from './page.module.css'

export function ProgressPage() {
  const { workouts } = useAppData()

  return (
    <main className={`${styles.page} ${styles.withTabs}`}>
      <div className={styles.top}>
        <h1>Progress</h1>
        <a href={links.settings}>Settings</a>
      </div>
      <div className={empty.empty}>
        <div className={empty.placeholders} aria-hidden="true">
          <span />
          <span />
        </div>
        {workouts.length === 0 ? (
          <>
            <h2>Your lifts show up here after your first workout</h2>
            <p>Charts start on the second time you do an exercise, since there has to be something to compare to.</p>
          </>
        ) : (
          <>
            <h2>
              {workouts.length} {workouts.length === 1 ? 'workout' : 'workouts'} saved
            </h2>
            <p>Charts, records and your training calendar are coming to this page. Everything you log now will be in them.</p>
          </>
        )}
      </div>
    </main>
  )
}
