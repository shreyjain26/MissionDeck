import { expect, test, vi } from 'vitest'
import { startAlarm } from '../src/cockpit/alarm'

test('does nothing in a browser without sound', () => {
  expect(() => startAlarm()()).not.toThrow()
})

test('plays a tone until it is stopped', () => {
  const close = vi.fn(async () => {})
  const start = vi.fn()
  const node = { connect: vi.fn(), start, gain: { value: 0 }, frequency: { setValueAtTime: vi.fn() } }
  vi.stubGlobal(
    'AudioContext',
    class {
      close = close
      createGain = () => node
      createOscillator = () => node
    },
  )
  const stop = startAlarm()
  expect(start).toHaveBeenCalledTimes(1)
  stop()
  expect(close).toHaveBeenCalledTimes(1)
})
