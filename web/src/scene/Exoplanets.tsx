import type { StarSystem } from '../world/systems'
import Exoplanet from './Exoplanet'

// The planets of the star system the ship is in. Its star is drawn by NearStar.
export default function Exoplanets({ system }: { system: StarSystem | null }) {
  return system?.planets.map((planet) => (
    <Exoplanet key={planet.id} planet={planet} system={system} />
  ))
}
