import { render } from '@testing-library/react'
import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import HeadingTape from '../src/cockpit/HeadingTape'
import { faceDirection } from '../src/ship/facing'
import { useShipStore } from '../src/ship/shipStore'

test('puts the number for where the ship points in the middle', () => {
  faceDirection(new Vector3(0, -1, 0), useShipStore.getState().orientation) // a heading of 90
  const { container, getAllByText } = render(<HeadingTape />)
  const placeOf = (element: Element) =>
    Number(element.getAttribute('transform')!.match(/-?[\d.]+/)![0])
  const scale = container.querySelector('g[transform]')!
  const number = getAllByText('090')[0].parentElement!
  expect(placeOf(scale) + placeOf(number)).toBeCloseTo(0, 0)
})
