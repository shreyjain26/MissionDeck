import { type Action, press, release } from '../ship/input'
import styles from './FlightPad.module.css'

const BUTTONS: { action: Action; label: string; symbol: string }[] = [
  { action: 'rollLeft', label: 'Roll left (Q)', symbol: '↺' },
  { action: 'pitchUp', label: 'Nose up (up arrow)', symbol: '▲' },
  { action: 'rollRight', label: 'Roll right (E)', symbol: '↻' },
  { action: 'yawLeft', label: 'Turn left (A)', symbol: '◀' },
  { action: 'pitchDown', label: 'Nose down (down arrow)', symbol: '▼' },
  { action: 'yawRight', label: 'Turn right (D)', symbol: '▶' },
  { action: 'forward', label: 'Fly forward (W)', symbol: 'W' },
  { action: 'boost', label: 'Boost (Shift)', symbol: '⇧' },
  { action: 'back', label: 'Fly back (S)', symbol: 'S' },
]

// Holding a button does the same as holding its key. Phase 5 turns this into the control strip.
export default function FlightPad() {
  return (
    <div className={styles.pad} role="group" aria-label="Flight controls">
      {BUTTONS.map(({ action, label, symbol }) => {
        const source = `button-${action}`
        const stop = () => release(source)
        return (
          <button
            key={action}
            type="button"
            aria-label={label}
            title={label}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              press(source, action)
            }}
            onPointerUp={stop}
            onPointerCancel={stop}
            onKeyDown={(event) => {
              if (event.key === ' ' || event.key === 'Enter') press(source, action)
            }}
            onKeyUp={stop}
            onBlur={stop}
            onContextMenu={(event) => event.preventDefault()} // a long press on a phone
          >
            {symbol}
          </button>
        )
      })}
    </div>
  )
}
