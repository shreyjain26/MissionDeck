import { useMissionClock } from '../mission/missionClock'
import { getMission, linesSaid } from '../mission/missions'
import { useShipStore } from '../ship/shipStore'
import styles from './Hud.module.css'
import { usePanelStore } from './panelStore'
import PlayButton from './PlayButton'

const SHOWN_FOR = 8 // seconds

// The recording on the window itself: the button to start it at the landing site, and while
// the Comms panel is closed (always, on most phones), what is being said.
export default function Captions() {
  const mission = getMission(useMissionClock((state) => state.missionId))
  const playing = useMissionClock((state) => state.playing)
  const isHere = useShipStore((state) => state.orbiting?.id === mission?.site)
  const commsOpen = usePanelStore((state) => state.open.comms)
  const line = useMissionClock((state) => {
    const last = mission?.utterances[linesSaid(mission, state.seconds) - 1]
    return last && state.seconds - last.time < SHOWN_FOR ? last : undefined
  })

  if (!mission) return null
  if (!playing) {
    return isHere ? (
      <div className={styles.buttons}>
        <PlayButton label />
      </div>
    ) : null
  }
  if (commsOpen || !line) return null
  return (
    <div className={styles.caption}>
      <b>{mission.speakers[line.speaker].name}</b> {line.text}
    </div>
  )
}
