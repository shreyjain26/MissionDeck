import { create } from 'zustand'

type CubeState = {
  spinning: boolean
  toggleSpin: () => void
}

// Shared state: the HTML button changes it and the 3D cube reads it.
// Practice for shipStore in Phase 3; delete it when the cube goes.
export const useCubeStore = create<CubeState>((set) => ({
  spinning: true,
  toggleSpin: () => set((state) => ({ spinning: !state.spinning })),
}))
