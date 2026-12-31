import { Suspense, lazy } from 'react'
import styles from './App.module.css'
import ApiStatus from './cockpit/ApiStatus'
import ConstellationPicker from './cockpit/ConstellationPicker'
import DestinationMenu from './cockpit/DestinationMenu'
import FlightPad from './cockpit/FlightPad'
import FlightStatus from './cockpit/FlightStatus'
import MissionPanel from './cockpit/MissionPanel'
import Warning from './cockpit/Warning'
import ErrorBoundary from './ErrorBoundary'
import Scene from './scene/Scene'

const DebugPanel = import.meta.env.DEV ? lazy(() => import('./scene/DebugPanel')) : null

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
      <FlightStatus />
      <Warning />
      <FlightPad />
      <div className={styles.bar}>
        <DestinationMenu />
        <ConstellationPicker />
        <MissionPanel />
        <ApiStatus />
      </div>
      {DebugPanel && (
        <Suspense fallback={null}>
          <DebugPanel />
        </Suspense>
      )}
    </main>
  )
}
