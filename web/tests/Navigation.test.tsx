import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import Navigation from '../src/cockpit/Navigation'

vi.mock('../src/cockpit/Destinations', () => ({ default: () => null }))
vi.mock('../src/cockpit/StarMap', () => ({ default: () => null }))

test('shows the list with the map, or only the map', () => {
  render(<Navigation />)
  const regions = () => screen.getAllByRole('region').map((one) => one.getAttribute('aria-label'))
  expect(regions()).toEqual(['Destinations', 'Star map'])
  fireEvent.click(screen.getByRole('button', { name: 'Show only the star map' }))
  expect(regions()).toEqual(['Star map'])
  fireEvent.click(screen.getByRole('button', { name: 'Show destinations' }))
  expect(regions()).toEqual(['Destinations', 'Star map'])
})
