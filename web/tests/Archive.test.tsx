import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import Archive from '../src/cockpit/Archive'
import { useSoundStore } from '../src/cockpit/soundStore'
import { useMissionClock } from '../src/mission/missionClock'
import { missionAt } from '../src/mission/missions'
import { openMission, seek } from '../src/mission/player'
import { useShipStore } from '../src/ship/shipStore'
import { stubSound } from './fakeAudio'

beforeEach(() => void stubSound())

test('flies to any of the six landings, and marks the open one', () => {
  render(<Archive />)
  const landings = screen.getAllByRole('button', { name: /^Fly to Apollo/ })
  expect(landings.map((button) => button.textContent)).toEqual(['11', '12', '14', '15', '16', '17'])
  fireEvent.click(screen.getByRole('button', { name: 'Fly to Apollo 17' }))
  expect(useShipStore.getState().trip?.destination.id).toBe('apollo17')

  act(() => openMission(missionAt('apollo17')!))
  expect(screen.getByRole('heading').textContent).toContain('Apollo 17 landing')
  const open = landings.filter((button) => button.getAttribute('aria-current') === 'true')
  expect(open.map((button) => button.textContent)).toEqual(['17'])
})

test('shows the mission time and the countdown, and the slider moves both', () => {
  render(<Archive />)
  act(() => openMission(missionAt('apollo11')!))
  expect(screen.getByText('102:27:50')).toBeTruthy()
  expect(screen.getByText('Landing in 17:50')).toBeTruthy()

  const slider = screen.getByRole('slider', { name: 'Mission time' })
  fireEvent.change(slider, { target: { value: '1094' } })
  expect(useMissionClock.getState().seconds).toBe(1_094)
  expect(slider.getAttribute('aria-valuetext')).toBe('102:46:04')
  expect(screen.getByText('Landed 0:24 ago')).toBeTruthy()
})

test('plays, pauses, and has a volume', async () => {
  render(<Archive />)
  act(() => openMission(missionAt('apollo11')!))
  fireEvent.click(await screen.findByRole('button', { name: 'Play mission audio' }))
  fireEvent.click(screen.getByRole('button', { name: 'Pause mission audio' }))
  expect(useMissionClock.getState().playing).toBe(false)

  const volume = screen.getByRole('slider', { name: 'Volume' }) as HTMLInputElement
  fireEvent.change(volume, { target: { value: '0.5' } })
  expect(useSoundStore.getState().volume).toBe(0.5)
  fireEvent.click(screen.getByRole('button', { name: 'Mute' }))
  expect(volume.value).toBe('0')
})

test('says so when the recording does not load', async () => {
  stubSound().mockResolvedValue(new Response('', { status: 404 }))
  render(<Archive />)
  act(() => openMission(missionAt('apollo11')!))
  await waitFor(() => expect(screen.getByRole('status').textContent).toContain("didn't load"))
  expect(screen.getByRole('button', { name: 'Try loading the audio again' })).toBeTruthy()
  act(() => seek(5))
})
