import { useState } from 'react'
import { useMissionClock } from '../mission/missionClock'
import styles from './MissionPanel.module.css'
import Transcript from './Transcript'
import TranscriptSearch from './TranscriptSearch'

// Search the mission recordings, and read what was said around the moment you pick.
export default function MissionPanel() {
  const [open, setOpen] = useState(false)
  const missionId = useMissionClock((state) => state.missionId)

  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        Search the Apollo transcript
      </button>
      {open && (
        <section className={styles.panel} aria-label="Apollo transcript">
          <TranscriptSearch />
          {missionId && <Transcript missionId={missionId} />}
        </section>
      )}
    </>
  )
}
