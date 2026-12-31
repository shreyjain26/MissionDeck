import { expect, test } from 'vitest'
import { styleFor, withoutSwoops } from '../src/ship/styles'
import { BODIES } from '../src/world/bodies'
import { DESTINATIONS, getDestination } from '../src/world/destinations'

const style = (id: string) => styleFor(getDestination(id))

test('every planet, the Moon and the Sun have their own style', () => {
  const styles = BODIES.map(({ id }) => id).map((id) => JSON.stringify(style(id)))
  expect(new Set(styles).size).toBe(BODIES.length)
})

test('barrel rolls are always whole, so the ship ends the right way up', () => {
  for (const destination of DESTINATIONS) {
    expect(Number.isInteger(styleFor(destination).rolls)).toBe(true)
  }
})

test('the plain version keeps the colours but flies the planned path', () => {
  const plain = withoutSwoops(style('moon'))
  expect([plain.swing, plain.dive]).toEqual([0, 0])
  expect(plain.streaks).toBe(style('moon').streaks)
})

test('planets of other stars fly in the style of their kind', () => {
  expect(style('hd-219134-b').streaks).not.toBe(style('trappist-1-e').streaks) // lava, ocean
  expect(style('hd-219134-b')).toEqual(style('kepler-90-b')) // both lava
})
