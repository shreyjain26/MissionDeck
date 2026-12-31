import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import Controls from '../src/cockpit/Controls'
import { type Action, isHeld } from '../src/ship/input'

beforeEach(() => {
  Element.prototype.setPointerCapture = () => {} // jsdom doesn't have it
  render(<Controls />)
})
const button = (name: string) => screen.getByRole('button', { name })

test('holding a button acts like holding the key', () => {
  const forward = button('Accelerate')
  fireEvent.pointerDown(forward)
  expect(isHeld('forward')).toBe(true)
  fireEvent.pointerUp(forward)
  expect(isHeld('forward')).toBe(false)

  fireEvent.keyDown(forward, { key: ' ' })
  expect(isHeld('forward')).toBe(true)
  fireEvent.keyUp(forward, { key: ' ' })
  expect(isHeld('forward')).toBe(false)
})

test('every button does what it says, and shows its key', () => {
  const expected: [string, string, Action][] = [
    ['Accelerate', 'W', 'forward'],
    ['Decelerate, or fly back', 'S', 'back'],
    ['Boost', 'Shift', 'boost'],
    ['Turn left', 'A', 'yawLeft'],
    ['Turn right', 'D', 'yawRight'],
    ['Nose up', '↑', 'pitchUp'],
    ['Nose down', '↓', 'pitchDown'],
    ['Roll left', 'Q', 'rollLeft'],
    ['Roll right', 'E', 'rollRight'],
  ]
  for (const [name, key, action] of expected) {
    expect(button(name).querySelector('kbd')?.textContent).toBe(key)
    fireEvent.pointerDown(button(name))
    expect(isHeld(action), name).toBe(true)
    fireEvent.pointerUp(button(name))
  }
})
