import { APP_NAME } from '../config.ts'
import styles from './InstallPage.module.css'

export function InstallPage() {
  return (
    <main className={styles.page}>
      <img src={`${import.meta.env.BASE_URL}apple-touch-icon.png`} alt="" width="88" height="88" />
      <h1>Add {APP_NAME} to your home screen</h1>
      <p>It runs from there like any other app, with or without signal.</p>
      <ol className={styles.steps}>
        <li>
          <span>
            Tap Share <ShareIcon /> in Safari. If you don't see it, tap the <b>•••</b> button first.
          </span>
        </li>
        <li>
          <span>
            Scroll down and tap <b>Add to Home Screen</b>.
          </span>
        </li>
        <li>
          <span>
            If you see <b>Open as Web App</b>, leave it on. Then tap <b>Add</b>.
          </span>
        </li>
        <li>
          <span>Open it from your home screen once while you still have signal, so it can save itself.</span>
        </li>
      </ol>
      <p>Workouts are kept inside the home screen app, so there's nothing to log on this page.</p>
    </main>
  )
}

function ShareIcon() {
  return (
    <svg className={styles.share} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 15V3M8 6.5 12 2.5l4 4M8 10H5.5v11h13V10H16" />
    </svg>
  )
}
