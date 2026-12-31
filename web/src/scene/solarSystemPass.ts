import { RenderPass } from 'postprocessing'
import type { Camera, Scene } from 'three'

/** Draws the solar system over the stars that are already there. */
export function solarSystemPass(scene: Scene, camera: Camera): RenderPass {
  const pass = new RenderPass(scene, camera)
  // Keep the colours (the stars), but forget the depth, so planets cover them.
  pass.clearPass.setClearFlags(false, true, false)
  return pass
}
