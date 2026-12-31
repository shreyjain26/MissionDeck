import { create } from 'zustand'

type DisplayState = {
  constellations: string // 'all', 'none', or the id of the only one to show, such as 'Ori'
  starBrightness: number // 1 = normal
  bloom: number // strength of the glow around bright things
}

// How the universe is shown. The controls and the debug panel change it; the scene reads it.
export const useDisplayStore = create<DisplayState>(() => ({
  constellations: 'all',
  starBrightness: 1,
  bloom: 0.8,
}))
