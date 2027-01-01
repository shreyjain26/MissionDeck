import { afterEach, beforeEach, expect, test } from 'vitest'
import {
  axis,
  isHeld,
  listenToKeyboard,
  press,
  release,
  releaseAll,
  wantsControl,
} from '../src/ship/input'

let stop: () => void
beforeEach(() => {
  stop = listenToKeyboard()
})
afterEach(() => stop())

const key = (type: 'keydown' | 'keyup', code: string, more: KeyboardEventInit = {}, on: EventTarget = window) =>
  on.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true, ...more }))

test('a key counts as held until it is let go', () => {
  key('keydown', 'KeyW')
  expect(isHeld('forward')).toBe(true)
  key('keyup', 'KeyW')
  expect(isHeld('forward')).toBe(false)
})

test('opposite actions cancel out', () => {
  key('keydown', 'KeyA')
  expect(axis('yawLeft', 'yawRight')).toBe(1)
  key('keydown', 'KeyD')
  expect(axis('yawLeft', 'yawRight')).toBe(0)
})

test('a button and a key can hold the same action', () => {
  key('keydown', 'KeyW')
  press('button', 'forward')
  key('keyup', 'KeyW')
  expect(isHeld('forward')).toBe(true)
  release('button')
  expect(isHeld('forward')).toBe(false)
})

test('boost alone does not take over from the autopilot', () => {
  key('keydown', 'ShiftLeft')
  expect(wantsControl()).toBe(false)
  key('keydown', 'KeyS')
  expect(wantsControl()).toBe(true)
})

test('leaves browser shortcuts and menus alone', () => {
  key('keydown', 'KeyS', { metaKey: true })
  expect(isHeld('back')).toBe(false)

  const menu = document.body.appendChild(document.createElement('select'))
  key('keydown', 'ArrowUp', {}, menu)
  expect(isHeld('pitchUp')).toBe(false)
  menu.remove()
})

test('no key stays stuck when the window loses focus', () => {
  key('keydown', 'KeyW')
  window.dispatchEvent(new Event('blur'))
  expect(isHeld('forward')).toBe(false)
  releaseAll()
})

test('on a slider, only the arrow keys belong to the slider', () => {
  const slider = document.body.appendChild(document.createElement('input'))
  slider.type = 'range'
  key('keydown', 'ArrowRight', {}, slider)
  expect(isHeld('yawRight')).toBe(false)
  key('keydown', 'KeyW', {}, slider)
  expect(isHeld('forward')).toBe(true)
  slider.remove()
})
