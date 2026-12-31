import { expect, test } from 'vitest'
import { useMissionClock } from '../src/mission/missionClock'

test('jumps to a moment', () => {
  expect(useMissionClock.getState().missionId).toBeNull()
  useMissionClock.getState().jumpTo('apollo11-landing', 1089)
  expect(useMissionClock.getState()).toMatchObject({ missionId: 'apollo11-landing', seconds: 1089 })
})
