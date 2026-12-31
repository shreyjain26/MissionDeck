import { create } from 'zustand'

type SoundState = { alarmMuted: boolean; toggleAlarm: () => void }

// The warning banner and the speaker panel both have a button for the alarm.
export const useSoundStore = create<SoundState>((set) => ({
  alarmMuted: false,
  toggleAlarm: () => set((sound) => ({ alarmMuted: !sound.alarmMuted })),
}))
