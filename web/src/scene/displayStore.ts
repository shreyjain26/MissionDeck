import { create } from 'zustand'

type DisplayState = {
  showConstellations: boolean
  starBrightness: number // 1 = normal
  bloom: number // strength of the glow around bright things
  toggleConstellations: () => void
}

// How the universe is shown. The buttons and the debug panel change it; the scene reads it.
export const useDisplayStore = create<DisplayState>((set) => ({
  showConstellations: true,
  starBrightness: 1,
  bloom: 0.8,
  toggleConstellations: () =>
    set((state) => ({ showConstellations: !state.showConstellations })),
}))
