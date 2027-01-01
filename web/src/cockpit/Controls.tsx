import { type Action, press, release } from '../ship/input'
import styles from './Controls.module.css'
import { isNarrow } from './panelStore'
import TouchPad from './TouchPad'

type Button = { action: Action; label: string; symbol: string; shortcut: string }

const SPEED: Button[] = [
  { action: 'forward', label: 'Accelerate', symbol: '+', shortcut: 'W' },
  { action: 'back', label: 'Decelerate, or fly back', symbol: '−', shortcut: 'S' },
  { action: 'boost', label: 'Boost', symbol: '»', shortcut: 'Shift' },
]
const TURN: Button[] = [
  { action: 'yawLeft', label: 'Turn left', symbol: '◀', shortcut: 'A' },
  { action: 'yawRight', label: 'Turn right', symbol: '▶', shortcut: 'D' },
  { action: 'pitchUp', label: 'Nose up', symbol: '▲', shortcut: '↑' },
  { action: 'pitchDown', label: 'Nose down', symbol: '▼', shortcut: '↓' },
]
const ROLL: Button[] = [
  { action: 'rollLeft', label: 'Roll left', symbol: '↺', shortcut: 'Q' },
  { action: 'rollRight', label: 'Roll right', symbol: '↻', shortcut: 'E' },
]

// Holding a button does the same as holding its key.
function HoldButton({ action, label, symbol, shortcut }: Button) {
  const source = `button-${action}`
  const stop = () => release(source)
  return (
    <button
      type="button"
      aria-label={label}
      data-action={action}
      title={`${label} (${shortcut})`}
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
      <span>{symbol}</span>
      <kbd>{shortcut}</kbd>
    </button>
  )
}

const holdButtons = (buttons: Button[]) =>
  buttons.map((button) => <HoldButton key={button.action} {...button} />)

// The buttons for flying by hand. The arrow on the dashboard shows and hides them. On a small
// screen or a phone on its side, a round pad for the thumb replaces the four arrows.
export default function Controls() {
  const touch = isNarrow() || window.innerHeight < 500
  return (
    <div className={styles.controls} role="group" aria-label="Flight controls">
      <div className={styles.group}>{holdButtons(SPEED)}</div>
      {touch ? (
        <TouchPad>{holdButtons(TURN)}</TouchPad>
      ) : (
        <div className={styles.group}>{holdButtons(TURN)}</div>
      )}
      <div className={styles.group}>{holdButtons(ROLL)}</div>
    </div>
  )
}
