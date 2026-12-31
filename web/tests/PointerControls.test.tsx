import { useThree } from '@react-three/fiber'
import { create } from '@react-three/test-renderer'
import type { PerspectiveCamera } from 'three'
import { beforeEach, expect, test, vi } from 'vitest'
import PointerControls from '../src/scene/PointerControls'
import { pointer, releaseAll } from '../src/ship/input'
import { useShipStore } from '../src/ship/shipStore'

let canvas: HTMLCanvasElement

beforeEach(async () => {
  releaseAll()
  let camera!: PerspectiveCamera
  const Spy = () => {
    camera = useThree((state) => state.camera) as PerspectiveCamera
    canvas = useThree((state) => state.gl.domElement)
    return null
  }
  await create(
    <>
      <Spy />
      <PointerControls />
    </>,
  )
  camera.position.set(0, 0, 0)
  camera.quaternion.copy(useShipStore.getState().orientation) // facing Earth
  camera.updateMatrixWorld()
  canvas.setPointerCapture = () => {}
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 }) as DOMRect
})

function point(type: string, x: number, y: number, pointerId = 1) {
  const event = new MouseEvent(type, { clientX: x, clientY: y, button: 0 })
  Object.defineProperty(event, 'pointerId', { value: pointerId })
  canvas.dispatchEvent(event)
}

test('dragging and scrolling are passed on to the ship', () => {
  point('pointermove', 10, 10) // no button held: ignored
  point('pointerdown', 100, 100)
  point('pointermove', 130, 90)
  expect([pointer.dragX, pointer.dragY]).toEqual([30, -10])

  canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -100 }))
  expect(pointer.zoom).toBeGreaterThan(0) // scrolling up flies forward
})

test('moving two fingers apart flies forward and does not turn', () => {
  point('pointerdown', 100, 100, 1)
  point('pointerdown', 200, 100, 2)
  point('pointermove', 260, 100, 2)
  expect(pointer.zoom).toBeGreaterThan(0)
  expect(pointer.dragX).toBe(0)
})

test('a click on Earth flies there, but the end of a drag does not', async () => {
  const flyTo = vi.fn()
  useShipStore.setState({ flyTo })
  point('pointerdown', 400, 300)
  point('pointermove', 460, 300)
  point('pointerup', 460, 300)
  expect(flyTo).not.toHaveBeenCalled()

  point('pointerdown', 400, 300)
  point('pointerup', 400, 300)
  expect(flyTo.mock.lastCall![0].id).toBe('earth')
})
