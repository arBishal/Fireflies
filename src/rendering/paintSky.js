import { addGrain } from './grain.js'

// From the top of the screen to the bottom
const SHADES = [
  [0, 'rgb(2, 3, 6)'],
  [0.4, 'rgb(3, 5, 8)'],
  [0.7, 'rgb(5, 8, 13)'],
  [1, 'rgb(7, 12, 18)'],
]

/**
 * Paints a plain night sky, a little lighter towards the bottom.
 * @param {() => HTMLCanvasElement|OffscreenCanvas} newCanvas
 */
export const paintSky = (newCanvas) => {
  const canvas = newCanvas()
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height)
  for (const [stop, color] of SHADES) sky.addColorStop(stop, color)

  ctx.fillStyle = sky
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  addGrain(ctx)
  return [{ canvas, depth: 0 }]
}
