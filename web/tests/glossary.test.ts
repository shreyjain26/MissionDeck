import { expect, test } from 'vitest'
import { GLOSSARY, splitTerms, termsSaid } from '../src/mission/glossary'
import { MISSIONS, missionAt } from '../src/mission/missions'

test('cuts out the words that it can explain, and only whole words', () => {
  expect(splitTerms("Roger. 1201 alarm. We're GO.")).toEqual([
    'Roger. ', '1201', " alarm. We're ", 'GO', '.',
  ])
  expect(splitTerms('GOING to 12020')).toEqual(['GOING to 12020'])
})

test('every explained word is really said during a landing', () => {
  const said = termsSaid(MISSIONS.flatMap(({ utterances }) => utterances))
  expect(said.map(([term]) => term)).toEqual(Object.keys(GLOSSARY))
})

test('explains only the words of one landing', () => {
  const words = (site: string) => termsSaid(missionAt(site)!.utterances).map(([term]) => term)
  expect(words('apollo11')).toContain('1202')
  expect(words('apollo11')).not.toContain('IFR')
  expect(words('apollo12')).toContain('IFR')
  expect(words('apollo12')).not.toContain('1202')
})
