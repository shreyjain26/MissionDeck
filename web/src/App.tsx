import { Suspense, lazy } from 'react'
import styles from './App.module.css'
import Cockpit from './cockpit/Cockpit'
import ErrorBoundary from './ErrorBoundary'
import Scene from './scene/Scene'

const DebugPanel = import.meta.env.DEV ? lazy(() => import('./scene/DebugPanel')) : null

const sceneError = (
  <p className={styles.error} role="alert">
    The 3D view couldn't start. Try another browser, or turn on hardware
    acceleration in this one's settings.
  </p>
)

// The whole page: the cockpit, with the 3D view in its window.
export default function App() {
  return (
    <>
      <Cockpit>
        <ErrorBoundary fallback={sceneError}>
          <Scene />
        </ErrorBoundary>
      </Cockpit>
      {DebugPanel && (
        <Suspense fallback={null}>
          <DebugPanel />
        </Suspense>
      )}
    </>
  )
}
