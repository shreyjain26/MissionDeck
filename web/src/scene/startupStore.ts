import { create } from 'zustand'

/** Which parts of the universe have arrived. The scene sets these; the start screen reads them. */
export const useStartup = create<{ stars: boolean; planets: boolean }>(() => ({
  stars: false,
  planets: false,
}))
