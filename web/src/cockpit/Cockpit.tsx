import type { ReactNode } from 'react'
import Canopy from './Canopy'
import styles from './Cockpit.module.css'
import Comms from './Comms'
import Dashboard from './Dashboard'
import FlightStatus from './FlightStatus'
import HeadingTape from './HeadingTape'
import hud from './Hud.module.css'
import Navigation from './Navigation'
import Panel from './Panel'
import TargetFrame from './TargetFrame'
import Warning from './Warning'

// The pilot's seat. From back to front: the 3D view (the children) through the window, the
// cabin around it, what is projected on the glass, and the holograms on the dashboard.
export default function Cockpit({ children }: { children: ReactNode }) {
  return (
    <main className={styles.cockpit}>
      <div className={styles.view}>{children}</div>
      <Canopy />
      <div className={hud.hud}>
        <HeadingTape />
        <TargetFrame />
        <FlightStatus />
      </div>
      <Panel id="navigation" title="Navigation">
        <Navigation />
      </Panel>
      <Panel id="comms" title="Comms">
        <Comms />
      </Panel>
      <Dashboard />
      <Warning />
    </main>
  )
}
