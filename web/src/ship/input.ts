// Keyboard, on-screen buttons, mouse and touch all end up here as the same few actions.
// The flight code only ever asks "is this action held?", never which key it was.

export type Action =
  | 'forward'
  | 'back'
  | 'yawLeft'
  | 'yawRight'
  | 'pitchUp'
  | 'pitchDown'
  | 'rollLeft'
  | 'rollRight'
  | 'boost'

const KEYS: Record<string, Action> = {
  KeyW: 'forward',
  KeyS: 'back',
  KeyA: 'yawLeft',
  KeyD: 'yawRight',
  ArrowLeft: 'yawLeft',
  ArrowRight: 'yawRight',
  ArrowUp: 'pitchUp',
  ArrowDown: 'pitchDown',
  KeyQ: 'rollLeft',
  KeyE: 'rollRight',
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
}

// Which action each held key or button stands for. Two sources can hold the same action,
// and letting go of one doesn't cancel the other.
const held = new Map<string, Action>()

/** Movement since the last frame, from dragging and scrolling. The flight code empties it. */
export const pointer = { dragX: 0, dragY: 0, zoom: 0 }

export function press(source: string, action: Action): void {
  held.set(source, action)
}

export function release(source: string): void {
  held.delete(source)
}

export function releaseAll(): void {
  held.clear()
  pointer.dragX = pointer.dragY = pointer.zoom = 0
}

export function isHeld(action: Action): boolean {
  for (const heldAction of held.values()) if (heldAction === action) return true
  return false
}

/** 1, -1 or 0: which of two opposite actions is held. Both together cancel out. */
export function axis(positive: Action, negative: Action): number {
  return Number(isHeld(positive)) - Number(isHeld(negative))
}

/** Is anything held that should take over from the autopilot? */
export function wantsControl(): boolean {
  for (const action of held.values()) if (action !== 'boost') return true
  return false
}

/** Is the visitor typing in a box or using a menu? Then the keys are not for the ship. */
export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.closest('input:not([type=range]), select, textarea') !== null

/** The arrow keys move a slider. All other keys still fly the ship. */
const movesSlider = (event: KeyboardEvent) =>
  event.code.startsWith('Arrow') &&
  event.target instanceof HTMLInputElement &&
  event.target.type === 'range'

/** Starts listening to the keyboard. Returns a function that stops again. */
export function listenToKeyboard(): () => void {
  const down = (event: KeyboardEvent) => {
    const action = KEYS[event.code]
    // Leave shortcuts such as Cmd+S and Ctrl+W to the browser.
    if (!action || event.metaKey || event.ctrlKey || event.altKey) return
    if (isTyping(event.target) || movesSlider(event)) return
    event.preventDefault() // the arrow keys must not scroll the page
    press(event.code, action)
  }
  const up = (event: KeyboardEvent) => {
    release(event.code)
    // A Mac doesn't report other keys being let go while Cmd is down.
    if (event.key === 'Meta') releaseAll()
  }

  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', releaseAll) // the key may be let go in another window
  return () => {
    window.removeEventListener('keydown', down)
    window.removeEventListener('keyup', up)
    window.removeEventListener('blur', releaseAll)
    releaseAll()
  }
}
