import { BACKGROUNDS } from '../constants/constants.js'
import { paintMangrove } from './paintMangrove.js'
import { paintSky } from './paintSky.js'

const PAINTERS = {
  [BACKGROUNDS.MANGROVE]: paintMangrove,
  [BACKGROUNDS.SKY]: paintSky,
}

/**
 * Sizes a canvas and paints a background on it.
 * @param {HTMLCanvasElement|OffscreenCanvas} canvas
 * @param {{background: string, width: number, height: number, pixelRatio: number}} scene - Size in CSS pixels
 */
export const paintBackground = (canvas, { background, width, height, pixelRatio }) => {
  canvas.width = Math.round(width * pixelRatio)
  canvas.height = Math.round(height * pixelRatio)
  PAINTERS[background](canvas, width, height, pixelRatio)
}
