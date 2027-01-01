import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import Controls from '../src/cockpit/Controls'
import { isHeld } from '../src/ship/input'

const wide = window.innerWidth
beforeEach(() => {
  window.innerWidth = 390
  Element.prototype.setPointerCapture = () => {} // jsdom doesn't have these
  Element.prototype.hasPointerCapture = () => true
  return () => void (window.innerWidth = wide)
})

test('on a phone, sliding a thumb over the pad turns the ship, and letting go stops it', () => {
  const { unmount } = render(<Controls />)
  const pad = screen.getByRole('button', { name: 'Turn left' }).parentElement!
  pad.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100)

  fireEvent.pointerDown(pad, { clientX: 5, clientY: 50 })
  expect(isHeld('yawLeft')).toBe(true)
  fireEvent.pointerMove(pad, { clientX: 85, clientY: 15 })
  expect(['yawLeft', 'yawRight', 'pitchUp'].map((action) => isHeld(action as 'boost'))).toEqual([
    false, true, true,
  ])
  fireEvent.pointerUp(pad)
  expect(isHeld('yawRight') || isHeld('pitchUp')).toBe(false)

  // Hiding the controls while turning must not leave the ship spinning.
  fireEvent.pointerDown(pad, { clientX: 5, clientY: 50 })
  unmount()
  expect(isHeld('yawLeft')).toBe(false)
})
