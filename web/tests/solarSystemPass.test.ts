import { PerspectiveCamera, Scene } from 'three'
import { expect, test } from 'vitest'
import { solarSystemPass } from '../src/scene/solarSystemPass'

test('keeps the stars but clears the depth', () => {
  const { clearPass } = solarSystemPass(new Scene(), new PerspectiveCamera())
  expect([clearPass.color, clearPass.depth]).toEqual([false, true])
})
