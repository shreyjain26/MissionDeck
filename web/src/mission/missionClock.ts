import { create } from 'zustand'
import { getMission } from './missions'

export type MissionClock = {
  missionId: string | null // null until a recording is opened
  seconds: number // into the recording
  playing: boolean
  sound: 'loading' | 'ready' | 'failed'
}

// The only place that knows what time it is in the mission. Only player.ts writes to it, and
// it takes the time from the sound itself. The messages, the scrub bar, the countdown and the
// lights all read it, so they can never drift apart.
export const useMissionClock = create<MissionClock>(() => ({
  missionId: null,
  seconds: 0,
  playing: false,
  sound: 'loading',
}))

const LIGHTS_LOW = 5 // seconds

/** The cockpit goes quiet for a moment when the crew says it has landed, like "The Eagle has landed." */
export function isLandedMoment({ missionId, seconds, playing }: MissionClock): boolean {
  const call = getMission(missionId)?.landed_call
  return playing && call !== undefined && seconds >= call && seconds < call + LIGHTS_LOW
}
