import { expect, test } from 'vitest'
import { styleFor, withoutSwoops } from '../src/ship/styles'
import { getDestination } from '../src/world/destinations'

const style = (id: string) => styleFor(getDestination(id))

test('Earth, the Moon, Mars and the Sun each have their own style', () => {
  const styles = ['earth', 'moon', 'mars', 'sun'].map((id) => JSON.stringify(style(id)))
  expect(new Set(styles).size).toBe(4)
})

test('barrel rolls are always whole, so the ship ends the right way up', () => {
  for (const id of ['earth', 'moon', 'mars', 'sun', 'betelgeuse', 'apollo11']) {
    expect(Number.isInteger(style(id).rolls)).toBe(true)
  }
})

test('the plain version keeps the colours but flies the planned path', () => {
  const plain = withoutSwoops(style('moon'))
  expect([plain.swing, plain.dive]).toEqual([0, 0])
  expect(plain.streaks).toBe(style('moon').streaks)
})
