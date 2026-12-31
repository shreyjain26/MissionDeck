import { useEffect } from 'react'
import { useShipStore } from '../ship/shipStore'
import { startAlarm } from './alarm'
import { useSoundStore } from './soundStore'
import styles from './Warning.module.css'

// A flashing red edge around the view, a banner and an alarm, while the ship is too close.
export default function Warning() {
  const warning = useShipStore((state) => state.warning)
  const mode = useShipStore((state) => state.mode)
  const muted = useSoundStore((state) => state.alarmMuted)
  const toggleAlarm = useSoundStore((state) => state.toggleAlarm)
  const sounding = warning !== null && !muted

  useEffect(() => {
    if (sounding) return startAlarm()
  }, [sounding])

  if (warning === null) return null
  const place = warning === 'star' ? 'a star' : ['Sun', 'Moon'].includes(warning) ? `the ${warning}` : warning
  return (
    <>
      <div className={styles.edge} />
      <div className={styles.warning}>
        <p role="alert">
          <strong>PROXIMITY</strong>{' '}
          {mode === 'rebound' ? `Pushing away from ${place}` : `Too close to ${place}. Slowing down`}
        </p>
        <button type="button" aria-pressed={muted} onClick={toggleAlarm}>
          {muted ? 'Turn alarm on' : 'Mute alarm'}
        </button>
      </div>
    </>
  )
}
