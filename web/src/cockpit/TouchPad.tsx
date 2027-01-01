import { type PointerEvent, type ReactNode, useEffect } from 'react'
import { type Action, press, release } from '../ship/input'
import { padActions } from './padActions'
import styles from './TouchPad.module.css'

const ACTIONS: Action[] = ['yawLeft', 'yawRight', 'pitchUp', 'pitchDown']
const source = (action: Action) => `pad-${action}`

const letGo = () => ACTIONS.forEach((action) => release(source(action)))

// A round pad for the thumb: slide to turn. The arrow buttons inside it still work one by one
// with a keyboard or a screen reader.
export default function TouchPad({ children }: { children: ReactNode }) {
  useEffect(() => letGo, [])

  const steer = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * 2 - 1
    const y = ((event.clientY - box.top) / box.height) * 2 - 1
    const wanted = padActions(x, y)
    for (const action of ACTIONS) {
      if (wanted.includes(action)) press(source(action), action)
      else release(source(action))
    }
  }
  return (
    <div
      className={styles.pad}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        steer(event)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) steer(event)
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onContextMenu={(event) => event.preventDefault()}
    >
      {children}
    </div>
  )
}
