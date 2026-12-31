import styles from './App.module.css'
import ApiStatus from './cockpit/ApiStatus'
import SpinToggle from './cockpit/SpinToggle'
import Scene from './scene/Scene'

// The whole page: the 3D view, with a small bar of ordinary HTML on top.
export default function App() {
  return (
    <main className={styles.app}>
      <Scene />
      <div className={styles.bar}>
        <SpinToggle />
        <ApiStatus />
      </div>
    </main>
  )
}
