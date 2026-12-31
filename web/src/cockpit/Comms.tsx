import { useMissionClock } from '../mission/missionClock'
import ApiStatus from './ApiStatus'
import Archive from './Archive'
import styles from './Comms.module.css'
import Icon from './Icon'
import { useSoundStore } from './soundStore'
import Transcript from './Transcript'
import TranscriptSearch from './TranscriptSearch'

// Everything you hear and read: the mission recordings, what was said in them, and the alarm.
export default function Comms() {
  const missionId = useMissionClock((state) => state.missionId)
  const alarmMuted = useSoundStore((state) => state.alarmMuted)
  const toggleAlarm = useSoundStore((state) => state.toggleAlarm)
  return (
    <div className={styles.comms}>
      <Archive />
      <section className={styles.transcript} aria-label="Transcript">
        <TranscriptSearch />
        {missionId && <Transcript missionId={missionId} />}
        <p className={styles.api}>
          <ApiStatus />
        </p>
      </section>
      <button
        type="button"
        role="switch"
        aria-checked={!alarmMuted}
        className={styles.alarm}
        onClick={toggleAlarm}
      >
        <Icon name="comms" />
        Proximity alert
        <span className={styles.switch} />
      </button>
    </div>
  )
}
