import { type OfflineStatus, useOfflineStatus } from '../offline.ts'
import styles from './EmptyPage.module.css'

const OFFLINE_TEXT: Record<OfflineStatus, string> = {
  saving: 'Saving the app to this device. Keep it open for a moment.',
  ready: 'Saved on this device. It opens without signal now.',
  failed: "Couldn't save the app for offline use. Check your connection, then close and reopen it.",
}

export function LogPage() {
  const offline = useOfflineStatus()

  return (
    <>
      <h1>Log</h1>
      <div className={styles.empty}>
        <h2>Logging comes in the next version</h2>
        <p>This one is here to check that the app installs and opens anywhere.</p>
        <p role="status" className={styles.status} data-status={offline}>
          {OFFLINE_TEXT[offline]}
        </p>
      </div>
    </>
  )
}
