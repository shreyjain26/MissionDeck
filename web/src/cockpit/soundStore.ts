import { create } from 'zustand'

type SoundState = {
  alarmMuted: boolean
  volume: number // of the mission recording, 0 to 1
  recordingMuted: boolean
  toggleAlarm: () => void
  setVolume: (volume: number) => void
  toggleRecording: () => void
}

// What should be heard. The warning banner and the Comms panel both have a button for the alarm.
export const useSoundStore = create<SoundState>((set) => ({
  alarmMuted: false,
  volume: 0.8,
  recordingMuted: false,
  toggleAlarm: () => set((sound) => ({ alarmMuted: !sound.alarmMuted })),
  setVolume: (volume) => set({ volume, recordingMuted: false }),
  toggleRecording: () => set((sound) => ({ recordingMuted: !sound.recordingMuted })),
}))
