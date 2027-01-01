import { expect, test } from 'vitest'
import { MISSIONS, getMission, linesSaid, missionAt, searchLines } from '../src/mission/missions'
import { DESTINATIONS } from '../src/world/destinations'

const mission = missionAt('apollo11')!

test('every landing site has a recording', () => {
  expect(getMission('apollo11-landing')).toBe(mission)
  const sites = DESTINATIONS.filter(({ kind }) => kind === 'site').map(({ id }) => id)
  expect(sites).toHaveLength(6)
  expect(MISSIONS.map(({ site }) => site)).toEqual(sites)
  expect(missionAt('mars')).toBeUndefined()
  expect(missionAt(undefined)).toBeUndefined()
})

test('counts the lines that have been said', () => {
  expect(linesSaid(mission, 3.9)).toBe(0) // the first line is at 4 seconds
  expect(linesSaid(mission, 4)).toBe(1)
  expect(linesSaid(mission, mission.duration)).toBe(mission.utterances.length)
  const landed = mission.utterances[linesSaid(mission, mission.landed_call) - 1]
  expect(landed.text).toBe('The Eagle has landed.')
})

test('searching without the API finds lines with every word, also half typed', () => {
  expect(searchLines('eagle LAND').map(({ snippet }) => snippet)).toContain('The Eagle has landed.')
  expect(searchLines('tranq base')).toEqual([
    {
      mission: 'apollo11-landing',
      mission_title: 'Apollo 11 landing',
      site: 'apollo11',
      time: 1_089,
      mission_time: 369_959,
      speaker_name: 'Neil Armstrong',
      snippet: 'Houston, Tranquility Base here.',
    },
  ])
  expect(searchLines('plain at hadley')[0].mission).toBe('apollo15-landing')
  expect(searchLines('xylophone')).toEqual([])
  expect(searchLines(' ?! ')).toEqual([])
  expect(searchLines('roger')).toHaveLength(20)
})
