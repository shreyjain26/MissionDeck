import { useMissionClock } from '../mission/missionClock'
import { pressPlay } from '../mission/player'

const SHAPES = { play: 'M1 0l12 7-12 7z', pause: 'M1 0h4v14H1zM8 0h4v14H8z' }

// Starts and pauses the recording. `label` also writes the words next to the symbol.
export default function PlayButton({ label = false }: { label?: boolean }) {
  const playing = useMissionClock((state) => state.playing)
  const sound = useMissionClock((state) => state.sound)
  const words =
    sound === 'loading'
      ? 'Loading mission audio…'
      : sound === 'failed'
        ? 'Try loading the audio again'
        : playing
          ? 'Pause mission audio'
          : 'Play mission audio'
  return (
    <button
      type="button"
      aria-label={words}
      title={words}
      disabled={sound === 'loading'}
      onClick={pressPlay}
    >
      <svg width="13" height="14" aria-hidden="true">
        <path d={playing ? SHAPES.pause : SHAPES.play} fill="currentColor" />
      </svg>
      {label && ` ${words}`}
    </button>
  )
}
