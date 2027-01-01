import { create } from 'zustand'

/** From the best picture to the fastest. Sharpness: dots drawn for each point of the screen. */
export const QUALITY = [
  { sharpness: 2, glow: true },
  { sharpness: 1.5, glow: true },
  { sharpness: 1, glow: true },
  { sharpness: 1, glow: false },
  { sharpness: 0.75, glow: false },
]

/** What counts as too slow, and as fast enough to try more, in frames per second. */
export const fpsBounds = (screenHz: number): [number, number] =>
  screenHz > 100 ? [55, 90] : [45, 57]

type DisplayState = {
  constellations: string // 'all', 'none', or the id of the only one to show, such as 'Ori'
  starBrightness: number // 1 = normal
  bloom: number // strength of the glow around bright things
  quality: number // the place in QUALITY; Quality.tsx changes it when the frame rate drops
}

// How the universe is shown. The controls and the debug panel change it; the scene reads it.
export const useDisplayStore = create<DisplayState>(() => ({
  constellations: 'all',
  starBrightness: 1,
  bloom: 0.8,
  quality: 0,
}))
