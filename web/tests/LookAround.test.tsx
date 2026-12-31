import { useThree } from '@react-three/fiber'
import { act, create } from '@react-three/test-renderer'
import { type Camera, Vector3 } from 'three'
import { expect, test } from 'vitest'
import LookAround from '../src/scene/LookAround'
import { useShipStore } from '../src/ship/shipStore'

async function renderCamera() {
  let camera!: Camera
  let canvas!: HTMLCanvasElement
  const Spy = () => {
    camera = useThree((state) => state.camera)
    canvas = useThree((state) => state.gl.domElement)
    return null
  }
  await create(
    <>
      <Spy />
      <LookAround />
    </>,
  )
  camera.position.set(0, 0, 0) // as in Scene.tsx; the test camera starts elsewhere
  return { camera, canvas }
}

test('faces the target after a jump, with north up', async () => {
  const { camera } = await renderCamera()
  await act(async () => useShipStore.setState({ positionKm: [0, 0, 0], lookAtKm: [9_000, 0, 0] }))

  const facing = camera.getWorldDirection(new Vector3())
  expect(facing.x).toBeCloseTo(1)
  const up = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion)
  expect(up.z).toBeCloseTo(1)
})

test('dragging turns the camera but never moves it', async () => {
  const { camera, canvas } = await renderCamera()
  await act(async () => useShipStore.setState({ positionKm: [0, 0, 0], lookAtKm: [0, 9_000, 0], targetRadiusKm: null }))
  Object.defineProperty(canvas, 'clientHeight', { value: 500, configurable: true })
  const before = camera.position.clone()

  const drag = (buttons: number) => {
    const event = new MouseEvent('pointermove', { buttons })
    Object.defineProperties(event, { movementX: { value: 50 }, movementY: { value: 0 } })
    canvas.dispatchEvent(event)
  }
  drag(0) // no button held: nothing happens
  expect(camera.getWorldDirection(new Vector3()).x).toBeCloseTo(0)

  drag(1) // dragging right turns the view left, as if pulling the sky along
  expect(camera.getWorldDirection(new Vector3()).x).toBeLessThan(-0.05)
  expect(camera.position.equals(before)).toBe(true)
})

test('facing a body: dragging circles it and scrolling goes closer', async () => {
  const { camera, canvas } = await renderCamera()
  await act(async () =>
    useShipStore.setState({ positionKm: [0, 0, 0], lookAtKm: [9_000, 0, 0], targetRadiusKm: 1_000 }),
  )
  Object.defineProperty(canvas, 'clientHeight', { value: 500, configurable: true })
  const event = new MouseEvent('pointermove', { buttons: 1 })
  Object.defineProperties(event, { movementX: { value: 50 }, movementY: { value: 0 } })
  await act(async () => void canvas.dispatchEvent(event))

  // Dragging right brings the left side into view: seen from here, the ship moves to +y.
  expect(useShipStore.getState().positionKm[1]).toBeGreaterThan(0)
  const facing = camera.getWorldDirection(new Vector3())
  expect(facing.y).toBeLessThan(0) // still pointing at the body

  const distance = () => {
    const [x, y, z] = useShipStore.getState().positionKm
    return Math.hypot(x - 9_000, y, z)
  }
  expect(distance()).toBeCloseTo(9_000)
  await act(async () => void canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -200 })))
  expect(distance()).toBeLessThan(8_000)
})
