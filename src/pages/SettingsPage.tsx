import { formatTime } from '../logic/format.ts'
import { updateSettings } from '../storage/store.ts'
import { LIMITS, type Settings } from '../storage/types.ts'
import { useOfflineStatus } from '../offline.ts'
import { useAppData } from '../ui/app-data.tsx'
import { BackupButton, RestoreButton } from '../ui/backup-buttons.tsx'
import { links } from '../ui/route.ts'
import { Segmented } from '../ui/Segmented.tsx'
import { ControlRow, StepperRow } from '../ui/Stepper.tsx'
import { attempt } from '../ui/toast.tsx'
import styles from './page.module.css'

const UNITS = [
  { value: 'lb', label: 'lb' },
  { value: 'kg', label: 'kg' },
] as const
const ON_OFF = [
  { value: 'on', label: 'On' },
  { value: 'off', label: 'Off' },
] as const
const REST_STEP = 15

export function SettingsPage() {
  const data = useAppData()
  const { settings, workouts } = data
  const offline = useOfflineStatus()
  const save = (changes: Partial<Settings>) => void attempt(() => updateSettings(changes))
  const { restSeconds } = settings

  return (
    <main className={styles.page}>
      <a className={styles.back} href={links.progress}>
        Back to progress
      </a>
      <h1>Settings</h1>

      <h2 className={styles.section}>Workout</h2>
      <ControlRow label="Weight in">
        <Segmented compact label="Weight in" options={UNITS} value={settings.unit} onChange={(unit) => save({ unit })} />
      </ControlRow>
      <StepperRow
        label="Default rest"
        hint="Any exercise can have its own"
        value={formatTime(restSeconds)}
        onLess={restSeconds > 0 ? () => save({ restSeconds: restSeconds - REST_STEP }) : undefined}
        onMore={restSeconds < LIMITS.restSeconds ? () => save({ restSeconds: restSeconds + REST_STEP }) : undefined}
      />
      <ControlRow label="Keep screen on" hint="During a workout">
        <Segmented
          compact
          label="Keep screen on"
          options={ON_OFF}
          value={settings.keepAwake ? 'on' : 'off'}
          onChange={(value) => save({ keepAwake: value === 'on' })}
        />
      </ControlRow>

      <h2 className={styles.section}>Your data</h2>
      <p className="quiet">
        Everything is stored on this phone only. Deleting the app from your home screen deletes it too, so keep a backup in
        Files or iCloud Drive. {lastBackup(settings.lastBackupAt)}
      </p>
      <div className={styles.bottom}>
        <BackupButton version={data} />
        <RestoreButton workoutsHere={workouts.length} />
        <p className="quiet gap">
          Version {__APP_VERSION__}. {OFFLINE_TEXT[offline]}
        </p>
      </div>
    </main>
  )
}

const OFFLINE_TEXT = {
  saving: 'Saving the app so it opens without signal.',
  ready: 'Opens without signal.',
  failed: "Couldn't save the app for offline use. Reopen it with a connection.",
}

function lastBackup(at: number | null): string {
  if (at === null) return "You haven't made one yet."
  const midnight = new Date().setHours(0, 0, 0, 0)
  const days = Math.ceil((midnight - at) / 86_400_000)
  if (days <= 0) return 'Your last one was today.'
  return days === 1 ? 'Your last one was yesterday.' : `Your last one was ${days} days ago.`
}
