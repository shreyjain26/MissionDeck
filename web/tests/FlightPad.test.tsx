import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import FlightPad from '../src/cockpit/FlightPad'
import { isHeld } from '../src/ship/input'

test('holding a button acts like holding the key', () => {
  Element.prototype.setPointerCapture = () => {} // jsdom doesn't have it
  render(<FlightPad />)
  const forward = screen.getByRole('button', { name: 'Fly forward (W)' })

  fireEvent.pointerDown(forward)
  expect(isHeld('forward')).toBe(true)
  fireEvent.pointerUp(forward)
  expect(isHeld('forward')).toBe(false)

  fireEvent.keyDown(forward, { key: ' ' })
  expect(isHeld('forward')).toBe(true)
  fireEvent.keyUp(forward, { key: ' ' })
  expect(isHeld('forward')).toBe(false)
})
