import type { Action } from '../ship/input'

const MIDDLE = 0.25 // of the way to the edge: too close to the middle to mean anything

/** Which turns a thumb asks for. x and y go from -1 to 1, with y pointing down. */
export function padActions(x: number, y: number): Action[] {
  const actions: Action[] = []
  if (Math.hypot(x, y) < MIDDLE) return actions
  const mostly = 0.38 * Math.hypot(x, y) // near an axis, only that one counts
  if (Math.abs(x) > mostly) actions.push(x < 0 ? 'yawLeft' : 'yawRight')
  if (Math.abs(y) > mostly) actions.push(y < 0 ? 'pitchUp' : 'pitchDown')
  return actions
}
