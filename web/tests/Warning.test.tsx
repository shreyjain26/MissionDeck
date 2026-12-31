import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { startAlarm } from '../src/cockpit/alarm'
import Warning from '../src/cockpit/Warning'
import { useShipStore } from '../src/ship/shipStore'

vi.mock('../src/cockpit/alarm')
const stopAlarm = vi.fn()
beforeEach(() => {
  vi.mocked(startAlarm).mockReset().mockReturnValue(stopAlarm)
  stopAlarm.mockReset()
})

test('shows and sounds only while the ship is too close', () => {
  render(<Warning />)
  expect(screen.queryByRole('alert')).toBeNull()

  act(() => useShipStore.setState({ warning: 'Sun' }))
  expect(screen.getByRole('alert').textContent).toContain('Too close to the Sun')
  expect(startAlarm).toHaveBeenCalledTimes(1)

  act(() => useShipStore.setState({ warning: null }))
  expect(screen.queryByRole('alert')).toBeNull()
  expect(stopAlarm).toHaveBeenCalledTimes(1)
})

test('the alarm can be muted while the warning stays', () => {
  useShipStore.setState({ warning: 'Earth' })
  render(<Warning />)
  fireEvent.click(screen.getByRole('button', { name: 'Mute alarm' }))
  expect(stopAlarm).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('alert').textContent).toContain('Too close to Earth')
})
