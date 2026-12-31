import { useEffect } from 'react'

/** Runs `update` before every frame. For instruments that must move as smoothly as the view. */
export function useEveryFrame(update: () => void): void {
  useEffect(() => {
    let frame = 0
    const next = () => {
      update()
      frame = requestAnimationFrame(next)
    }
    next()
    return () => cancelAnimationFrame(frame)
  }, [update])
}
