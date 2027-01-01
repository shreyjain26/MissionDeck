import type { ReactNode } from 'react'
import { isLandedMoment, useMissionClock } from '../mission/missionClock'
import { useShipStore } from '../ship/shipStore'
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
  const landed = useMissionClock(isLandedMoment)
  const warning = useShipStore((state) => state.warning !== null) // never dim a warning
  return (
    <main className={styles.cockpit} data-dimmed={landed && !warning}>
      <div className={styles.view}>{children}</div>
      <Canopy />
      <div className={`${hud.hud} ${styles.words}`}>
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
