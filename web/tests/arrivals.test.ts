import { afterEach, beforeEach, expect, test } from 'vitest'
import { startArrivals } from '../src/mission/arrivals'
import { useMissionClock } from '../src/mission/missionClock'
import { seek } from '../src/mission/player'
import { useShipStore } from '../src/ship/shipStore'
import { stepShip } from '../src/ship/stepShip'
import { getDestination } from '../src/world/destinations'
import { stubSound } from './fakeAudio'

let stop = () => {}
beforeEach(() => {
  stubSound()
  stop = startArrivals()
})
afterEach(() => stop())

const arriveAt = (id: string) => {
  useShipStore.getState().flyTo(getDestination(id))
  useShipStore.getState().skipTrip()
  stepShip(0.016, 0, false)
}

test('arriving at Apollo 11 opens its recording, and coming back keeps your place', () => {
  arriveAt('moon')
  arriveAt('mars')
  expect(useMissionClock.getState().missionId).toBeNull()
  arriveAt('apollo11')
  expect(useMissionClock.getState()).toMatchObject({ missionId: 'apollo11-landing', seconds: 0 })
  seek(700)
  arriveAt('moon')
  arriveAt('apollo11')
  expect(useMissionClock.getState().seconds).toBe(700)
})

test('arriving at another landing site opens the recording from there', () => {
  arriveAt('apollo11')
  seek(700)
  arriveAt('apollo17')
  expect(useMissionClock.getState()).toMatchObject({ missionId: 'apollo17-landing', seconds: 0 })
})
