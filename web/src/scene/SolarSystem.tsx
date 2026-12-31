import type { ComponentProps } from 'react'
import { type BodyId, getBody } from '../world/bodies'
import { KM_PER_UNIT } from '../world/coords'
import { SITES } from '../world/sites'
import Halo from './Halo'
import LandingSite from './LandingSite'
import Planet from './Planet'
import Rings from './Rings'
import SodiumTail from './SodiumTail'
import Sun from './Sun'
import WhenNear from './WhenNear'

const VENUS_CLOUD_HOURS = -96 // the clouds race around in 4 days; the ground takes 243
// The Great Red Spot drifts, so no map has it where it was in 1969. Show it on arrival.
const RED_SPOT_IN_VIEW = (110 / 180) * Math.PI

type PlanetHalo = { of: BodyId } & Pick<ComponentProps<typeof Halo>, 'kind' | 'color'>

function PlanetHalo({ of, kind, color }: PlanetHalo) {
  const { radiusKm, positionKm } = getBody(of)
  return <Halo kind={kind} color={color} radius={radiusKm / KM_PER_UNIT} bodyKm={positionKm} />
}

// The Sun, all eight planets and the Moon. Each planet has something of its own.
export default function SolarSystem() {
  const [mercury, venus, earth, moon] = (['mercury', 'venus', 'earth', 'moon'] as const).map(getBody)
  const [mars, jupiter, saturn] = (['mars', 'jupiter', 'saturn'] as const).map(getBody)
  const [uranus, neptune] = (['uranus', 'neptune'] as const).map(getBody)
  return (
    <>
      <ambientLight intensity={0.12} /> {/* so night sides aren't completely black */}
      <Sun />
      <WhenNear world={mercury}>
        <Planet body={mercury} spins>
          <SodiumTail body={mercury} />
        </Planet>
      </WhenNear>
      <WhenNear world={venus}>
        <Planet body={venus} spins spinHours={VENUS_CLOUD_HOURS}>
          <PlanetHalo of="venus" kind="venus" />
        </Planet>
      </WhenNear>
      <WhenNear world={earth}>
        <Planet body={earth} spins>
          <PlanetHalo of="earth" kind="earth" />
        </Planet>
      </WhenNear>
      <WhenNear world={moon}>
        {/* The Moon doesn't spin: it always shows Earth the same side. */}
        <Planet body={moon}>
          {SITES.map((site) => (
            <LandingSite key={site.id} site={site} />
          ))}
        </Planet>
      </WhenNear>
      <WhenNear world={mars}>
        <Planet body={mars} spins>
          <PlanetHalo of="mars" kind="mars" />
        </Planet>
      </WhenNear>
      <WhenNear world={jupiter}>
        <Planet body={jupiter} spins startsTurned={RED_SPOT_IN_VIEW}>
          <PlanetHalo of="jupiter" kind="jupiter" />
        </Planet>
      </WhenNear>
      <WhenNear world={saturn}>
        <Planet body={saturn} spins>
          <PlanetHalo of="saturn" kind="air" color="#ffe6b8" />
          <Rings body={saturn} innerKm={74_500} outerKm={140_220} />
        </Planet>
      </WhenNear>
      <WhenNear world={uranus}>
        <Planet body={uranus} spins>
          <PlanetHalo of="uranus" kind="air" color="#a8f0f0" />
          <Rings body={uranus} innerKm={41_000} outerKm={52_000} />
        </Planet>
      </WhenNear>
      <WhenNear world={neptune}>
        <Planet body={neptune} spins>
          <PlanetHalo of="neptune" kind="neptune" />
        </Planet>
      </WhenNear>
    </>
  )
}
