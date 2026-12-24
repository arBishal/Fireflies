const GLOW_BLUR = 8 // CSS pixels
const GLOW_PADDING = GLOW_BLUR * 2 // Room for the blur to fade out
const RADIUS_STEP = 0.25 // Fireflies this close in size share a glow image

const glowCache = new Map()

/**
 * Renders the soft glow around a firefly once, so frames can reuse the image
 * instead of blurring every firefly every time.
 */
const createGlow = (color, radius, pixelRatio) => {
  const size = Math.ceil((radius + GLOW_PADDING) * 2 * pixelRatio)
  const image = document.createElement('canvas')
  image.width = image.height = size

  // Draw the circle outside the image so only its shadow lands inside
  const ctx = image.getContext('2d')
  ctx.shadowColor = color
  ctx.shadowBlur = GLOW_BLUR * pixelRatio
  ctx.shadowOffsetX = size * 2
  ctx.arc(size / 2 - size * 2, size / 2, radius * pixelRatio, 0, Math.PI * 2)
  ctx.fill()
  return image
}

const getGlow = (color, radius, pixelRatio) => {
  const rounded = Math.round(radius / RADIUS_STEP) * RADIUS_STEP
  const key = `${color}|${rounded}|${pixelRatio}`
  let glow = glowCache.get(key)
  if (!glow) {
    glow = createGlow(color, rounded, pixelRatio)
    glowCache.set(key, glow)
  }
  return glow
}

/**
 * Draws every firefly as a glow with a solid circle on top.
 * @param {CanvasRenderingContext2D} ctx - Context scaled to CSS pixels
 * @param {Array} fireflies
 * @param {number} pixelRatio - Canvas pixels per CSS pixel
 */
export const drawFireflies = (ctx, fireflies, pixelRatio) => {
  for (const f of fireflies) {
    const glow = getGlow(f.color, f.r, pixelRatio)
    const size = glow.width / pixelRatio

    // Squared so the glow fades faster than the body, leaving dim fireflies crisp
    ctx.globalAlpha = f.alpha * f.alpha
    ctx.drawImage(glow, f.x - size / 2, f.y - size / 2, size, size)

    ctx.globalAlpha = f.alpha
    ctx.fillStyle = f.color
    ctx.beginPath()
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}
