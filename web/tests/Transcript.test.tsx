import { act, render, screen, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { fetchMission, fetchUtterances } from '../src/api/client'
import type { Mission } from '../src/api/types'
import Transcript from '../src/cockpit/Transcript'
import { useMissionClock } from '../src/mission/missionClock'

vi.mock('../src/api/client')

test('shows the lines around the mission time, and scrolls to the current one', async () => {
  const scrolledTo: (string | null)[] = []
  // The pretend browser in these tests can't scroll.
  Element.prototype.scrollIntoView = function () {
    scrolledTo.push(this.textContent)
  }
  vi.mocked(fetchMission).mockResolvedValue({
    title: 'Apollo 11 landing',
    start: 3600,
    speakers: { CDR: { name: 'Neil Armstrong', role: 'Commander', side: 'crew' } },
  } as unknown as Mission)
  vi.mocked(fetchUtterances).mockImplementation(async (_, from) => [
    { time: from, speaker: 'CDR', text: 'Before' },
    { time: from + 30, speaker: 'CDR', text: 'Now' },
    { time: from + 40, speaker: 'CDR', text: 'After' },
  ])
  useMissionClock.getState().jumpTo('apollo11-landing', 100)
  render(<Transcript missionId="apollo11-landing" />)

  const lines = await screen.findAllByRole('listitem')
  expect(fetchUtterances).toHaveBeenLastCalledWith('apollo11-landing', 70, 190)
  expect(lines[0].textContent).toBe('1:01:10 · Neil ArmstrongBefore')
  expect(lines.map((line) => line.getAttribute('aria-current'))).toEqual([null, 'time', null])

  // React scrolls just after it has drawn the lines.
  await waitFor(() => expect(scrolledTo).toEqual(['1:01:40 · Neil ArmstrongNow']))

  // The clock is the only source of time: when it moves, the lines follow.
  await act(async () => useMissionClock.getState().jumpTo('apollo11-landing', 10))
  expect(fetchUtterances).toHaveBeenLastCalledWith('apollo11-landing', 0, 100)
})
