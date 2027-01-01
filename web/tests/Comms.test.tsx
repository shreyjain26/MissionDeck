import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { searchTranscripts } from '../src/api/client'
import { fetchHealth } from '../src/api/health'
import Comms from '../src/cockpit/Comms'
import { useSoundStore } from '../src/cockpit/soundStore'
import { missionAt } from '../src/mission/missions'
import { openMission } from '../src/mission/player'
import { stubSound } from './fakeAudio'

vi.mock('../src/api/client')
vi.mock('../src/api/health')
beforeEach(() => {
  stubSound()
  vi.mocked(fetchHealth).mockReturnValue(new Promise(() => {}))
  vi.mocked(searchTranscripts).mockReturnValue(new Promise(() => {}))
  render(<Comms />)
})

test('shows the messages and the glossary once a recording is open, but not during a search', () => {
  const messages = () => screen.queryByRole('list', { name: 'Messages' })
  expect(messages()).toBeNull()
  act(() => openMission(missionAt('apollo11')!))
  expect(messages()).toBeTruthy()
  expect(screen.getByText('Radio words')).toBeTruthy()
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'eagle' } })
  expect(messages()).toBeNull()
})

test('the switch turns the proximity alarm off and on', () => {
  const alarm = screen.getByRole('switch', { name: 'Proximity alert' })
  expect(alarm.getAttribute('aria-checked')).toBe('true')
  fireEvent.click(alarm)
  expect(useSoundStore.getState().alarmMuted).toBe(true)
  expect(alarm.getAttribute('aria-checked')).toBe('false')
})

test('the credits open on top of the page, and close again', async () => {
  // jsdom knows <dialog>, but not how to open it over the page.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  fireEvent.click(screen.getByRole('button', { name: 'Credits' }))
  const dialog = await screen.findByRole('dialog', { name: 'Credits' })
  expect(dialog.textContent).toContain('HYG')
  fireEvent(dialog, new Event('close'))
  expect(screen.queryByRole('dialog')).toBeNull()
})
