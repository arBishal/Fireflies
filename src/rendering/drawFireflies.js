const RADIUS_STEP = 0.25 // Fireflies this close in size share their images
const GRADIENT_STEPS = 12
const MIN_VISIBLE = 0.004 // Anything dimmer is not worth drawing

// Kept low on purpose: the scene should feel calm
const BRIGHTNESS = 0.8 // Of the whole firefly
const HALO_STRENGTH = 0.18
const CORE_STRENGTH = 0.35 // The white center

const imageCache = new Map()

const clamp01 = (v) => Math.min(Math.max(v, 0), 1)

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')

/**
 * Renders a round light to an off-screen canvas.
 * @param {number} reach - Radius of the light in CSS pixels
 * @param {string} rgb - Comma-separated color channels
 * @param {number[]} distances - Where to sample the light, from 0 to reach
 * @param {(distance: number) => number} opacityAt
 */
const createLight = (reach, rgb, distances, opacityAt, pixelRatio) => {
  const size = Math.ceil(reach * 2 * pixelRatio)
  const image = document.createElement('canvas')
  image.width = image.height = size

  const ctx = image.getContext('2d')
  const center = size / 2
  const gradient = ctx.createRadialGradient(center, center, 0, center, center, center)
  for (const d of distances) {
    // Clamped because rounding errors can land just outside 0 to 1, which throws
    gradient.addColorStop(clamp01(d / reach), `rgba(${rgb}, ${clamp01(opacityAt(d))})`)
  }
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  return image
}

const steps = (from, to) =>
  Array.from({ length: GRADIENT_STEPS + 1 }, (_, i) => from + ((to - from) * i) / GRADIENT_STEPS)

// A soft-edged body inside a wide halo, both in the firefly's color
const createGlow = (color, radius, pixelRatio) => {
  const reach = radius * 4 + 6
  const bodyEdge = radius * 1.4
  const opacityAt = (d) => {
    const body = clamp01((bodyEdge - d) / radius)
    const halo = HALO_STRENGTH * (1 - d / reach) ** 3
    return Math.max(body, halo)
  }
  // Sample the small body and the wide halo separately, so both stay smooth
  const distances = [...steps(0, bodyEdge), ...steps(bodyEdge, reach)]
  return createLight(reach, hexToRgb(color), distances, opacityAt, pixelRatio)
}

// The pale center of a bright firefly
const createCore = (radius, pixelRatio) =>
  createLight(
    radius,
    '255, 255, 255',
    steps(0, radius),
    (d) => CORE_STRENGTH * (1 - d / radius),
    pixelRatio,
  )

/**
 * Renders a firefly's images once, so frames can reuse them.
 */
const getImages = (color, radius, pixelRatio) => {
  const rounded = Math.max(Math.round(radius / RADIUS_STEP) * RADIUS_STEP, RADIUS_STEP)
  const key = `${color}|${rounded}|${pixelRatio}`
  let images = imageCache.get(key)
  if (!images) {
    images = {
      glow: createGlow(color, rounded, pixelRatio),
      core: createCore(rounded, pixelRatio),
    }
    imageCache.set(key, images)
  }
  return images
}

const drawCentered = (ctx, image, x, y, pixelRatio) => {
  const size = image.width / pixelRatio
  ctx.drawImage(image, x - size / 2, y - size / 2, size, size)
}

/**
 * Draws every firefly. Overlapping glows add up, like real light.
 * @param {CanvasRenderingContext2D} ctx - Context scaled to CSS pixels
 * @param {Array} fireflies
 * @param {number} pixelRatio - Canvas pixels per CSS pixel
 * @param {number} opacity - Of all of them together, to fade a mode in or out
 * @param {{x: number, y: number}} [view] - From createView. Shifts near fireflies more than far ones.
 */
export const drawFireflies = (ctx, fireflies, pixelRatio, opacity, view) => {
  ctx.globalCompositeOperation = 'lighter'
  for (const f of fireflies) {
    const strength = BRIGHTNESS * opacity * (f.light ?? 1)
    if (f.alpha * strength < MIN_VISIBLE) continue
    const { glow, core } = getImages(f.color, f.r, pixelRatio)
    const x = view ? f.x + view.x * f.depth : f.x
    const y = view ? f.y + view.y * f.depth : f.y

    ctx.globalAlpha = f.alpha * strength
    drawCentered(ctx, glow, x, y, pixelRatio)

    // The center dims faster than the color, so fading fireflies glow instead of turning grey
    ctx.globalAlpha = f.alpha ** 3 * strength
    drawCentered(ctx, core, x, y, pixelRatio)
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}
