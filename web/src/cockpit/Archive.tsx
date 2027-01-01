import { useMissionClock } from '../mission/missionClock'
import { MISSIONS, type Mission, getMission } from '../mission/missions'
import { seek } from '../mission/player'
import { useShipStore } from '../ship/shipStore'
import { getDestination } from '../world/destinations'
import styles from './Comms.module.css'
import { formatCountdown, formatMissionTime } from './format'
import Icon from './Icon'
import { uncoverView } from './panelStore'
import PlayButton from './PlayButton'
import { useSoundStore } from './soundStore'

const BAR = 3 // units of the drawing, from one bar to the next
const HEIGHT = 30

function Player({ mission }: { mission: Mission }) {
  const seconds = useMissionClock((state) => Math.floor(state.seconds))
  const failed = useMissionClock((state) => state.sound === 'failed')
  const { volume, recordingMuted, setVolume, toggleRecording } = useSoundStore()
  const { waveform, duration, start, landing } = mission
  const time = formatMissionTime(start + seconds)
  const played = (seconds / duration) * waveform.length
  const toLanding = landing - seconds
  return (
    <>
      <div className={styles.player}>
        <PlayButton />
        <div className={styles.scrub}>
          <svg
            viewBox={`0 0 ${waveform.length * BAR} ${HEIGHT}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {waveform.map((loud, i) => {
              const height = Math.max(2, (loud / 100) ** 2 * HEIGHT) // squared: clearer peaks
              return (
                <rect
                  key={i}
                  x={i * BAR}
                  y={(HEIGHT - height) / 2}
                  width="1.6"
                  height={height}
                  opacity={i < played ? 1 : 0.35}
                />
              )
            })}
          </svg>
          <input
            type="range"
            aria-label="Mission time"
            aria-valuetext={time}
            min={0}
            max={duration}
            value={seconds}
            onChange={(event) => seek(Number(event.target.value))}
          />
        </div>
      </div>
      <p className={styles.times}>
        <span title="Ground elapsed time (GET): hours, minutes and seconds since launch">{time}</span>
        <span>
          {toLanding > 0
            ? `Landing in ${formatCountdown(toLanding)}`
            : `Landed ${formatCountdown(-toLanding)} ago`}
        </span>
      </p>
      <div className={styles.volume}>
        <button type="button" aria-pressed={recordingMuted} onClick={toggleRecording}>
          Mute
        </button>
        <input
          type="range"
          aria-label="Volume"
          min={0}
          max={1}
          step={0.05}
          value={recordingMuted ? 0 : volume}
          onChange={(event) => setVolume(Number(event.target.value))}
        />
      </div>
      {failed && <p role="status">The recording didn't load. Press Play to try again.</p>}
    </>
  )
}

/** The six landings. The ship flies there, and the recording opens when it arrives. */
function Landings({ current }: { current?: Mission }) {
  const flyTo = useShipStore((state) => state.flyTo)
  return (
    <div className={styles.landings} role="group" aria-label="Landings">
      {MISSIONS.map(({ id, site }) => {
        const { name } = getDestination(site)
        return (
          <button
            key={id}
            type="button"
            title={name}
            aria-label={`Fly to ${name}`}
            aria-current={id === current?.id}
            onClick={() => {
              flyTo(getDestination(site))
              uncoverView()
            }}
          >
            {site.replace('apollo', '')}
          </button>
        )
      })}
    </div>
  )
}

// The player for the Apollo recordings.
export default function Archive() {
  const mission = getMission(useMissionClock((state) => state.missionId))
  return (
    <section aria-label="Apollo archive">
      <h3 className={styles.title}>
        <Icon name="archive" /> {mission?.title ?? 'Apollo archive'}
      </h3>
      {mission ? (
        <Player mission={mission} />
      ) : (
        <p className={styles.hint}>Hear a landing where it happened. Fly to Apollo:</p>
      )}
      <Landings current={mission} />
    </section>
  )
}
