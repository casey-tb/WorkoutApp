import { useEffect, useRef, useState } from 'react'
import { type Backup, BackupError, backupFile, createBackup, parseBackup, restoreBackup } from '../storage/backup.ts'
import { updateSettings } from '../storage/store.ts'
import { Sheet } from './Sheet.tsx'
import { attempt, notify } from './toast.tsx'

/** Pass anything that changes when the data does, so the file is never out of date. */
export function BackupButton({ version }: { version?: unknown }) {
  // The file is made ahead of time because iOS only opens the share sheet straight from a tap.
  const [ready, setReady] = useState<{ file: File; exportedAt: number } | null>(null)

  useEffect(() => {
    let stale = false
    createBackup().then(
      (backup) => !stale && setReady({ file: backupFile(backup), exportedAt: backup.exportedAt }),
      (error: unknown) => console.error(error),
    )
    return () => {
      stale = true
    }
  }, [version])

  const save = async () => {
    if (!ready) return
    const { file, exportedAt } = ready
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] })
      } catch (error) {
        if ((error as Error).name !== 'AbortError') notify("Couldn't open the share menu. Try again.")
        return
      }
    } else {
      download(file)
    }
    await attempt(() => updateSettings({ lastBackupAt: exportedAt }))
    notify('Backup saved')
  }

  return (
    <button className="button white" disabled={!ready} onClick={() => void save()}>
      Back up now
    </button>
  )
}

function download(file: File) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

export function RestoreButton({ workoutsHere }: { workoutsHere: number }) {
  const input = useRef<HTMLInputElement>(null)
  const [found, setFound] = useState<Backup | null>(null)

  const read = async (file: File) => {
    try {
      setFound(parseBackup(await file.text()))
    } catch (error) {
      notify(error instanceof BackupError ? error.message : "Couldn't read that file.")
    }
  }

  const restore = async (backup: Backup) => {
    setFound(null)
    const undo = await attempt(() => restoreBackup(backup), "That didn't restore. Nothing was changed.")
    if (undo) notify('Backup restored', undo)
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Cleared so picking the same file twice still counts as a change.
          event.target.value = ''
          if (file) void read(file)
        }}
      />
      <button className="button" onClick={() => input.current?.click()}>
        Restore from a backup
      </button>
      {found && (
        <Sheet title="Restore this backup?" onClose={() => setFound(null)}>
          <p>
            It's from {new Date(found.exportedAt).toLocaleDateString(undefined, { dateStyle: 'long' })} and has{' '}
            {count(found.workouts.filter((workout) => workout.deletedAt === null).length)}.
          </p>
          <p className="quiet gap">
            {workoutsHere > 0
              ? `It replaces everything in the app now, including ${count(workoutsHere)}.`
              : 'It brings back your routine and settings too.'}
          </p>
          <button className="button white gap" onClick={() => void restore(found)}>
            Restore backup
          </button>
        </Sheet>
      )}
    </>
  )
}

const count = (workouts: number) => `${workouts} ${workouts === 1 ? 'workout' : 'workouts'}`
