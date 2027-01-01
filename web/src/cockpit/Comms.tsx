import { Suspense, lazy, useState } from 'react'
import { API_URL } from '../api/client'
import { useMissionClock } from '../mission/missionClock'
import { getMission } from '../mission/missions'
import { termsSaid } from '../mission/glossary'
import ApiStatus from './ApiStatus'
import Archive from './Archive'
import styles from './Comms.module.css'
import Icon from './Icon'
import Messages from './Messages'
import { useSoundStore } from './soundStore'
import TranscriptSearch from './TranscriptSearch'

const Credits = lazy(() => import('./Credits'))

// Everything you hear and read: the mission recordings, what was said in them, and the alarm.
export default function Comms() {
  const mission = getMission(useMissionClock((state) => state.missionId))
  const alarmMuted = useSoundStore((state) => state.alarmMuted)
  const toggleAlarm = useSoundStore((state) => state.toggleAlarm)
  const [showCredits, setShowCredits] = useState(false)
  return (
    <div className={styles.comms}>
      <Archive />
      <section className={styles.transcript} aria-label="Transcript">
        <TranscriptSearch>{mission && <Messages mission={mission} />}</TranscriptSearch>
      </section>
      {mission && (
        <details className={styles.glossary}>
          <summary>Radio words</summary>
          <dl>
            {termsSaid(mission.utterances).map(([word, meaning]) => (
              <div key={word}>
                <dt>{word}</dt>
                <dd>{meaning}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      <p className={styles.small}>
        <button type="button" onClick={() => setShowCredits(true)}>
          Credits
        </button>
        {API_URL && <ApiStatus />}
      </p>
      {showCredits && (
        <Suspense fallback={null}>
          <Credits onClose={() => setShowCredits(false)} />
        </Suspense>
      )}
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
