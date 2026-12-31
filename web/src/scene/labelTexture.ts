import { CanvasTexture, SRGBColorSpace } from 'three'

const SHARPNESS = 2 // draw at double size, for high-resolution screens
export const LABEL_HEIGHT_PX = 24

/** Draws a name onto a small picture that Three.js can show in the scene. */
export function labelTexture(text: string): { texture: CanvasTexture; widthPx: number } {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')!
  const font = '500 14px system-ui, sans-serif'
  context.font = font
  const widthPx = Math.ceil(context.measureText(text).width) + 8

  canvas.width = widthPx * SHARPNESS
  canvas.height = LABEL_HEIGHT_PX * SHARPNESS
  context.scale(SHARPNESS, SHARPNESS)
  context.font = font // changing the size resets it
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillStyle = 'white'
  context.fillText(text, widthPx / 2, LABEL_HEIGHT_PX / 2)

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return { texture, widthPx }
}
