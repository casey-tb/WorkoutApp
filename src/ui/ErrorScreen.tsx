import { Component, type ReactNode } from 'react'
import { BackupButton } from './backup-buttons.tsx'
import styles from './empty.module.css'

/** Without this, one bug would turn the whole app into a black screen with no way out. */
export class ErrorScreen extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className={styles.page}>
        <h1>Something broke</h1>
        <p className="quiet gap">
          Every set you logged is still saved. Reload to keep going. If this keeps happening, save a backup first.
        </p>
        <button
          className="button white gap"
          onClick={() => {
            location.hash = ''
            location.reload()
          }}
        >
          Reload
        </button>
        <div className="gap">
          <BackupButton />
        </div>
      </main>
    )
  }
}
