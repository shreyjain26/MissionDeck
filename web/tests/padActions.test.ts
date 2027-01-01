import { expect, test } from 'vitest'
import { padActions } from '../src/cockpit/padActions'

test('the middle of the pad does nothing', () => {
  expect(padActions(0, 0)).toEqual([])
  expect(padActions(0.2, -0.1)).toEqual([])
})

test('a thumb near an arrow turns one way, and in between two ways', () => {
  expect(padActions(-0.8, 0.1)).toEqual(['yawLeft'])
  expect(padActions(0.8, -0.1)).toEqual(['yawRight'])
  expect(padActions(0.1, -0.8)).toEqual(['pitchUp']) // y points down on a screen
  expect(padActions(-0.1, 0.8)).toEqual(['pitchDown'])
  expect(padActions(0.6, -0.6)).toEqual(['yawRight', 'pitchUp'])
})
