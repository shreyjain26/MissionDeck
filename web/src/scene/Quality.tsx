import { PerformanceMonitor } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { QUALITY, fpsBounds, useDisplayStore } from './displayStore'

// For comparing screenshots: two pictures are only alike when they are equally sharp.
const isFixed = () => new URLSearchParams(window.location.search).has('fixed-quality')

const change = (step: number) =>
  useDisplayStore.setState(({ quality }) => ({
    quality: Math.min(Math.max(quality + step, 0), QUALITY.length - 1),
  }))

// Watches the frame rate. When it drops, the picture gets simpler, one step at a time. After
// going up and down three times it stops trying, so the picture doesn't keep changing.
export default function Quality() {
  const quality = useDisplayStore((state) => state.quality)
  const setDpr = useThree((state) => state.setDpr)

  useEffect(
    () => setDpr(Math.min(window.devicePixelRatio, QUALITY[quality].sharpness)),
    [quality, setDpr],
  )
  if (isFixed()) return null
  return (
    <PerformanceMonitor
      bounds={fpsBounds}
      flipflops={3}
      onDecline={() => change(1)}
      onIncline={() => change(-1)}
    />
  )
}
