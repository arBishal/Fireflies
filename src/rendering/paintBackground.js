import { BACKGROUNDS, DEPTH_CONFIG } from '../constants/constants.js'
import { paintCanopy } from './paintCanopy.js'
import { paintMangrove } from './paintMangrove.js'
import { paintNone } from './paintNone.js'
import { paintSky } from './paintSky.js'

const PAINTERS = {
  [BACKGROUNDS.NONE]: paintNone,
  [BACKGROUNDS.SKY]: paintSky,
  [BACKGROUNDS.MANGROVE]: paintMangrove,
  [BACKGROUNDS.CANOPY]: paintCanopy,
}

// Pictures reach this far past every edge of the screen, in CSS pixels, so they have room to
// slide with the view
export const OVERSCAN = Math.ceil(
  (DEPTH_CONFIG.LEAN + DEPTH_CONFIG.SWAY) * Math.max(...DEPTH_CONFIG.TREES),
)

/**
 * Paints a background as one or more pictures, from back to front.
 * The first is solid. The others are see-through, for fireflies to pass behind.
 * @param {{background: string, width: number, height: number, pixelRatio: number}} scene - Screen size in CSS pixels
 * @param {(width: number, height: number) => HTMLCanvasElement|OffscreenCanvas} createCanvas
 * @returns {{canvas: HTMLCanvasElement|OffscreenCanvas, depth: number}[]}
 */
export const paintBackground = ({ background, width, height, pixelRatio }, createCanvas) => {
  const w = width + OVERSCAN * 2
  const h = height + OVERSCAN * 2
  const newCanvas = () => createCanvas(Math.round(w * pixelRatio), Math.round(h * pixelRatio))
  return PAINTERS[background](newCanvas, w, h, pixelRatio)
}
