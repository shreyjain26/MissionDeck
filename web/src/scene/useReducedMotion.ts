import { useMemo } from 'react'

/** `.matches` is true when the visitor's device asks for less movement. */
export function useReducedMotion(): MediaQueryList {
  return useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)'), [])
}
