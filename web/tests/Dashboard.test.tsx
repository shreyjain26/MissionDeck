import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import Dashboard from '../src/cockpit/Dashboard'
import { useShipStore } from '../src/ship/shipStore'

const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement

test('the lamp switches the cabin lights', () => {
  render(<Dashboard />)
  fireEvent.click(button('Cabin lights'))
  expect(useShipStore.getState().cabinLights).toBe(true)
  expect(button('Cabin lights').getAttribute('aria-pressed')).toBe('true')
})

test('the arrow shows and hides the buttons for flying by hand', () => {
  render(<Dashboard />)
  expect(screen.queryByRole('button', { name: 'Accelerate' })).toBeNull()
  fireEvent.click(button('Flight controls'))
  expect(button('Accelerate')).toBeTruthy()
  fireEvent.click(button('Flight controls'))
  expect(screen.queryByRole('button', { name: 'Accelerate' })).toBeNull()
})

test('the manoeuvres work only at a body, and show which one is active', () => {
  render(<Dashboard />)
  expect(button('Orbit').getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(button('Rendezvous'))
  expect(button('Rendezvous').getAttribute('aria-pressed')).toBe('true')
  expect(button('Orbit').getAttribute('aria-pressed')).toBe('false')

  act(() => useShipStore.getState().takeControl())
  expect(button('Approach').disabled).toBe(true)
  expect(button('Orbit').getAttribute('aria-pressed')).toBe('false')
})
