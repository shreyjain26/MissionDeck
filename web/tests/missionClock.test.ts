import { expect, test } from 'vitest'
import { isLandedMoment } from '../src/mission/missionClock'
import { missionAt } from '../src/mission/missions'

test('the lights go low for a moment after "The Eagle has landed", and only while playing', () => {
  const at = (seconds: number, playing = true) =>
    isLandedMoment({ missionId: 'apollo11-landing', seconds, playing, sound: 'ready' })
  expect([1_093, 1_094, 1_098, 1_100].map((time) => at(time))).toEqual([false, true, true, false])
  expect(at(1_095, false)).toBe(false)
  expect(isLandedMoment({ missionId: null, seconds: 1_095, playing: true, sound: 'ready' })).toBe(false)
})

test('each landing has its own moment', () => {
  const { start, landed_call } = missionAt('apollo17')!
  expect(start + landed_call).toBe(110 * 3_600 + 22 * 60 + 12) // "The Challenger has landed!"
  const clock = { missionId: 'apollo17-landing', playing: true, sound: 'ready' as const }
  expect(isLandedMoment({ ...clock, seconds: landed_call })).toBe(true)
  expect(isLandedMoment({ ...clock, seconds: landed_call - 1 })).toBe(false)
})
