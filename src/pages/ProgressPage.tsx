import styles from './EmptyPage.module.css'

export function ProgressPage() {
  return (
    <>
      <h1>Progress</h1>
      <div className={styles.empty}>
        <div className={styles.placeholders} aria-hidden="true">
          <span />
          <span />
        </div>
        <h2>Your lifts show up here after your first workout</h2>
        <p>Charts start on the second time you do an exercise, since there has to be something to compare to.</p>
        <p className={styles.version}>Version {__APP_VERSION__}</p>
      </div>
    </>
  )
}
