import { create } from 'zustand'

type MissionClock = {
  missionId: string | null // null until someone picks a moment
  seconds: number // into the recording
  jumpTo: (missionId: string, seconds: number) => void
}

// The only place that knows what time it is in the mission. The transcript follows it, and
// in Phase 6 the audio player will drive it.
export const useMissionClock = create<MissionClock>((set) => ({
  missionId: null,
  seconds: 0,
  jumpTo: (missionId, seconds) => set({ missionId, seconds }),
}))
