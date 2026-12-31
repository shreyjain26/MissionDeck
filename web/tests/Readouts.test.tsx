import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import Readouts from '../src/cockpit/Readouts'
import { useShipStore } from '../src/ship/shipStore'
import { stepShip } from '../src/ship/stepShip'
import { getDestination } from '../src/world/destinations'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())
const values = () => screen.getAllByRole('definition').map((value) => value.textContent)
const wait = () => act(() => vi.advanceTimersByTime(250))

test('shows the mode, the speed, and how far the target is', () => {
  render(<Readouts />)
  expect(values()).toEqual(['Orbit', 'Not moving', '16,600 km'])

  useShipStore.getState().flyTo(getDestination('mars'))
  wait()
  expect(screen.getByText('Range · Mars')).toBeTruthy()
  expect(values()[0]).toBe('Autopilot')
  expect(values()[2]).toMatch(/million km$/)

  useShipStore.getState().skipTrip()
  stepShip(0.016, 0.001, false)
  useShipStore.getState().takeControl()
  wait()
  expect(values()[0]).toBe('Manual')
  expect(screen.getByText('Range · Mars')).toBeTruthy() // now because it is the nearest

  useShipStore.setState({ mode: 'rebound' })
  wait()
  expect(values()[0]).toBe('Safety')
})

test('above a landing site it shows the height above the ground there', () => {
  render(<Readouts />)
  useShipStore.getState().flyTo(getDestination('apollo11'))
  useShipStore.getState().skipTrip()
  stepShip(0.016, 0.001, false)
  wait()
  expect(screen.getByText('Range · Apollo 11')).toBeTruthy()
  expect(values()[2]).toMatch(/^[\d,.]+ km$/)
})
