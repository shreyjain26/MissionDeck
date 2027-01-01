import { expect, test } from 'vitest'
import { CREDITS, parseCredits, splitLinks } from '../src/cockpit/creditList'

test('reads the title, source, licence and credit of each section', () => {
  const markdown = '# Top\n\n## Map\n\n- **Used for:** x\n- **Source:** NASA\n- **Licence:** free\n\n## Notes\n\nText.\n'
  expect(parseCredits(markdown)).toEqual([{ title: 'Map', source: 'NASA', licence: 'free', credit: '' }])
})

test('the real list names every source that asks for a credit', () => {
  const all = CREDITS.map(({ title, credit }) => `${title} ${credit}`).join('\n')
  for (const name of ['HYG', 'Exoplanet Archive', 'Solar System Scope', 'Apollo Lunar Surface Journal', 'Honeysuckle Creek']) {
    expect(all).toContain(name)
  }
  expect(CREDITS.every(({ licence }) => licence)).toBe(true)
})

test('links become links, and other signs disappear', () => {
  expect(splitLinks('From [NASA](https://nasa.gov), file `a.jpg` **now**')).toEqual([
    { text: 'From ' },
    { text: 'NASA', url: 'https://nasa.gov' },
    { text: ', file a.jpg now' },
  ])
})
