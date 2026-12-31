import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { fetchMission, fetchUtterances } from '../src/api/client'
import { fetchHealth } from '../src/api/health'
import Comms from '../src/cockpit/Comms'
import { useSoundStore } from '../src/cockpit/soundStore'
import { useMissionClock } from '../src/mission/missionClock'

vi.mock('../src/api/client')
vi.mock('../src/api/health')
beforeEach(() => {
  vi.mocked(fetchHealth).mockReturnValue(new Promise(() => {}))
  vi.mocked(fetchMission).mockReturnValue(new Promise(() => {}))
  vi.mocked(fetchUtterances).mockReturnValue(new Promise(() => {}))
  render(<Comms />)
})

test('has a search box, and shows the transcript once a moment is picked', () => {
  expect(screen.getByRole('searchbox', { name: 'Transcript search' })).toBeTruthy()
  expect(fetchMission).not.toHaveBeenCalled()
  act(() => useMissionClock.getState().jumpTo('apollo11-landing', 5))
  expect(fetchMission).toHaveBeenCalledWith('apollo11-landing')
})

test('the player is there, but says that it does not work yet', () => {
  expect((screen.getByRole('button', { name: 'Play' }) as HTMLButtonElement).disabled).toBe(true)
  expect(screen.getByText(/will play here soon/)).toBeTruthy()
})

test('the switch turns the proximity alarm off and on', () => {
  const alarm = screen.getByRole('switch', { name: 'Proximity alert' })
  expect(alarm.getAttribute('aria-checked')).toBe('true')
  fireEvent.click(alarm)
  expect(useSoundStore.getState().alarmMuted).toBe(true)
  expect(alarm.getAttribute('aria-checked')).toBe('false')
})
