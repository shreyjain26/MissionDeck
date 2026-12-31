import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { fetchDestinations } from '../src/api/client'
import type { Destination } from '../src/api/types'
import Destinations from '../src/cockpit/Destinations'
import { useDisplayStore } from '../src/scene/displayStore'
import { useShipStore } from '../src/ship/shipStore'
import { DESTINATIONS } from '../src/world/destinations'
import { setLoadedStars } from '../src/world/stars'
import { fakeStars } from './fakeStars'

vi.mock('../src/api/client')
beforeEach(() => void vi.mocked(fetchDestinations).mockRejectedValue(new Error('offline')))

const place = (name: string) => screen.getByText(name, { selector: 'button' })
const headings = () => screen.getAllByText(/./, { selector: 'summary' }).map((h) => h.textContent)
const find = (words: string) =>
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: words } })

test('lists every place and constellation without the API, the main groups first', () => {
  const { container } = render(<Destinations />)
  expect(container.querySelectorAll('li')).toHaveLength(DESTINATIONS.length + 88)
  expect(headings().slice(0, 4)).toEqual([
    'Solar system',
    'Apollo landing sites',
    'Constellations',
    'Stars',
  ])
})

test('choosing a place starts a trip and highlights it', () => {
  render(<Destinations />)
  expect(place('Earth').getAttribute('aria-current')).toBe('true') // the ship starts here
  fireEvent.click(place('Saturn'))
  expect(useShipStore.getState().trip?.destination.id).toBe('saturn')
  expect(place('Saturn').getAttribute('aria-current')).toBe('true')
  expect(place('Earth').getAttribute('aria-current')).toBeNull()
})

test('choosing a constellation turns the ship and shows only that one', async () => {
  setLoadedStars(fakeStars(...Array.from({ length: 9_100 }, () => [0, 100, 0, 1, 1e6])))
  render(<Destinations />)
  fireEvent.click(place('Orion'))
  expect(useDisplayStore.getState().constellations).toBe('Ori')
  expect(place('Orion').getAttribute('aria-current')).toBe('true')
  await waitFor(() => expect(useShipStore.getState().trip?.destination.name).toBe('Orion'))
})

test('the far view of Orion hides the other constellations', () => {
  render(<Destinations />)
  fireEvent.click(place('Orion from 50 parsecs away'))
  expect(useDisplayStore.getState().constellations).toBe('Ori')
})

test('finds a place by its name or its group, and opens its heading', () => {
  render(<Destinations />)
  find('jup')
  expect(headings()).toEqual(['Solar system'])
  expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Jupiter'])

  find('trappist')
  const group = screen.getByText('TRAPPIST-1', { selector: 'summary' }).parentElement!
  expect((group as HTMLDetailsElement).open).toBe(true)
  expect(within(group).getAllByRole('button')).toHaveLength(8)

  find('landing') // only in the name of the group
  expect(screen.getAllByRole('button')).toHaveLength(6)

  find('nowhere')
  expect(screen.getByRole('status').textContent).toBe('No place called “nowhere”.')
})

test('shows the list from the API once it arrives', async () => {
  const newPlace: Destination = {
    id: 'new',
    kind: 'body',
    group: 'New group',
    name: 'New place',
    fact: 'From the API.',
    arrival_km: [9e9, 0, 0],
    look_at_km: [9e9, 1e5, 0],
    radius_km: 100,
    constellation: null,
  }
  vi.mocked(fetchDestinations).mockResolvedValue([newPlace])
  render(<Destinations />)
  fireEvent.click(await screen.findByText('New place'))
  expect(useShipStore.getState().trip?.destination.arrivalKm).toEqual([9e9, 0, 0])
})
