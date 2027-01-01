import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import Messages from '../src/cockpit/Messages'
import { useMissionClock } from '../src/mission/missionClock'
import { missionAt } from '../src/mission/missions'
import { openMission, seek } from '../src/mission/player'
import { stubSound } from './fakeAudio'

const mission = missionAt('apollo11')!
beforeEach(() => {
  stubSound()
  openMission(mission)
  render(<Messages mission={mission} />)
})
const bubbles = () => screen.queryAllByRole('button')

test('a message appears when the clock reaches it', () => {
  expect(bubbles()).toHaveLength(0)
  act(() => seek(17.9))
  expect(bubbles()).toHaveLength(1)
  act(() => seek(18))
  expect(bubbles()).toHaveLength(2)
  expect(bubbles()[1].textContent).toContain('Charlie Duke 102:28:08')
  act(() => seek(5)) // and goes away again when you jump back
  expect(bubbles()).toHaveLength(1)
})

test('Houston is on one side and the crew on the other', () => {
  act(() => seek(1_096))
  const sides = screen.getAllByRole('listitem').slice(-3).map((line) => line.dataset)
  expect(sides.map(({ speaker, side }) => [speaker, side])).toEqual([
    ['CDR', 'crew'],
    ['CDR', 'crew'],
    ['CC', 'ground'],
  ])
})

test('clicking a message jumps to it', () => {
  act(() => seek(1_096))
  fireEvent.click(screen.getByRole('button', { name: /Houston, Tranquility Base here/ }))
  expect(useMissionClock.getState().seconds).toBe(1_089)
  expect(bubbles().at(-1)!.textContent).toContain('Tranquility Base')
})

test('explains radio words', () => {
  act(() => seek(650))
  expect(screen.getAllByText('1202')[0].title).toContain('too much to do')
})

test('follows the newest message, but not while you read older ones', () => {
  const list = screen.getByRole('list', { name: 'Messages' })
  Object.defineProperty(list, 'scrollHeight', { value: 1_000 })
  Object.defineProperty(list, 'clientHeight', { value: 200 })
  act(() => seek(18))
  expect(list.scrollTop).toBe(1_000)
  list.scrollTop = 300
  fireEvent.scroll(list)
  act(() => seek(28)) // one line further
  expect(list.scrollTop).toBe(300)
  act(() => seek(600)) // a jump: show where we are now
  expect(list.scrollTop).toBe(1_000)
})
