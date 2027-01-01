import { Suspense, lazy } from 'react'
import styles from './App.module.css'
import Cockpit from './cockpit/Cockpit'
import Startup from './cockpit/Startup'
import ErrorBoundary from './ErrorBoundary'

// The 3D view is a separate download, so the cockpit doesn't have to wait for it.
const Scene = lazy(() => import('./scene/Scene'))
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
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
          <Startup />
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
