import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { fetchMission, fetchUtterances } from '../src/api/client'
import MissionPanel from '../src/cockpit/MissionPanel'
import { useMissionClock } from '../src/mission/missionClock'

vi.mock('../src/api/client')

test('opens and closes, and shows the transcript once a moment is picked', () => {
  vi.mocked(fetchMission).mockReturnValue(new Promise(() => {}))
  vi.mocked(fetchUtterances).mockReturnValue(new Promise(() => {}))
  render(<MissionPanel />)
  const button = screen.getByRole('button', { name: 'Search the Apollo transcript' })
  expect(screen.queryByRole('searchbox')).toBeNull()

  fireEvent.click(button)
  expect(button.getAttribute('aria-expanded')).toBe('true')
  expect(screen.getByRole('searchbox')).toBeTruthy()
  expect(fetchMission).not.toHaveBeenCalled()

  fireEvent.click(button)
  useMissionClock.getState().jumpTo('apollo11-landing', 5)
  fireEvent.click(button)
  expect(fetchMission).toHaveBeenCalledWith('apollo11-landing')
})
