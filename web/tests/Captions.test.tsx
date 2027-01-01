import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import Captions from '../src/cockpit/Captions'
import { usePanelStore } from '../src/cockpit/panelStore'
import { missionAt } from '../src/mission/missions'
import { openMission, seek } from '../src/mission/player'
import { useShipStore } from '../src/ship/shipStore'
import { getDestination } from '../src/world/destinations'
import { stubSound } from './fakeAudio'

beforeEach(() => void stubSound())

test('offers the recording at its landing site, and nowhere else', async () => {
  render(<Captions />)
  act(() => openMission(missionAt('apollo11')!))
  expect(screen.queryByRole('button')).toBeNull() // still at Earth
  act(() => useShipStore.setState({ orbiting: getDestination('apollo11') }))
  expect((await screen.findByRole('button', { name: 'Play mission audio' })).textContent).toContain('Play')
})

test('shows what is said while the Comms panel is closed', async () => {
  const { container } = render(<Captions />)
  act(() => useShipStore.setState({ orbiting: getDestination('apollo11') }))
  act(() => openMission(missionAt('apollo11')!))
  fireEvent.click(await screen.findByRole('button', { name: 'Play mission audio' }))
  act(() => seek(1_094))
  expect(container.textContent).toBe('') // the panel has the messages
  act(() => usePanelStore.setState({ open: { navigation: false, comms: false } }))
  expect(container.textContent).toBe('Neil Armstrong The Eagle has landed.')
  act(() => seek(1_145)) // nobody has said anything for a while
  expect(container.textContent).toBe('')
})
