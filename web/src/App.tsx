import styles from './App.module.css'
import ApiStatus from './cockpit/ApiStatus'
import SpinToggle from './cockpit/SpinToggle'
import ErrorBoundary from './ErrorBoundary'
import Scene from './scene/Scene'

const sceneError = (
  <p className={styles.error} role="alert">
    The 3D view couldn't start. Try another browser, or turn on hardware
    acceleration in this one's settings.
  </p>
)

// The whole page: the 3D view, with a small bar of ordinary HTML on top.
export default function App() {
  return (
    <main className={styles.app}>
      <ErrorBoundary fallback={sceneError}>
        <Scene />
      </ErrorBoundary>
      <div className={styles.bar}>
        <SpinToggle />
        <ApiStatus />
      </div>
    </main>
  )
}
