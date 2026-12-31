import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { startCabinLights } from '../src/cockpit/cabinLights'
import { useShipStore } from '../src/ship/shipStore'

let stop = () => {}
beforeEach(() => localStorage.clear())
afterEach(() => {
  stop()
  vi.restoreAllMocks()
})
const theme = () => document.documentElement.dataset.theme
const pressL = (more: KeyboardEventInit = {}, on: EventTarget = window) =>
  on.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyL', bubbles: true, ...more }))

test('lights on is the light theme, and the choice is remembered', () => {
  stop = startCabinLights()
  expect(theme()).toBe('dark')
  useShipStore.getState().toggleCabinLights()
  expect(theme()).toBe('light')

  // The next visit.
  stop()
  useShipStore.setState({ cabinLights: false })
  document.documentElement.dataset.theme = ''
  stop = startCabinLights()
  expect(theme()).toBe('light')
  expect(useShipStore.getState().cabinLights).toBe(true)
})

test('L switches the lights, but not while typing, as a shortcut, or again and again', () => {
  stop = startCabinLights()
  pressL()
  expect(theme()).toBe('light')

  const box = document.body.appendChild(document.createElement('input'))
  pressL({}, box)
  pressL({ metaKey: true })
  pressL({ repeat: true })
  expect(theme()).toBe('light')
  box.remove()
  pressL()
  expect(theme()).toBe('dark')
})

test('works in a browser that blocks storage', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked')
  })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked')
  })
  stop = startCabinLights()
  pressL()
  expect(theme()).toBe('light')
})
