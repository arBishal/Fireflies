const RADIUS_STEP = 0.25 // Fireflies this close in size share their images
const HUE_STEP = 4 // Quantize subtle hue shifts to keep the image cache small
const GRADIENT_STEPS = 12
const MIN_VISIBLE = 0.004 // Anything dimmer is not worth drawing

// Kept low on purpose: the scene should feel calm
const BRIGHTNESS = 0.84 // Of the whole firefly
const HALO_STRENGTH = 0.21
const CORE_STRENGTH = 0.42 // The luminous inner center

const imageCache = new Map()

const clamp01 = (v) => Math.min(Math.max(v, 0), 1)

const parseHex = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

// Subtle hue rotation in RGB space so individual insects vary slightly in natural bioluminescence
const shiftHueRgb = ([r, g, b], degrees) => {
  if (!degrees) return `${r}, ${g}, ${b}`
  const rad = (degrees * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const lumR = 0.213
  const lumG = 0.715
  const lumB = 0.072

  const clampByte = (v) => Math.round(Math.min(255, Math.max(0, v)))
  const nr =
    r * (lumR + cos * (1 - lumR) - sin * lumR) +
    g * (lumG - cos * lumG - sin * lumG) +
    b * (lumB - cos * lumB + sin * (1 - lumB))
  const ng =
    r * (lumR - cos * lumR + sin * 0.143) +
    g * (lumG + cos * (1 - lumG) + sin * 0.14) +
    b * (lumB - cos * lumB - sin * 0.283)
  const nb =
    r * (lumR - cos * lumR - sin * (1 - lumR)) +
    g * (lumG - cos * lumG + sin * lumG) +
    b * (lumB + cos * (1 - lumB) + sin * lumB)

  return `${clampByte(nr)}, ${clampByte(ng)}, ${clampByte(nb)}`
}

// Warm-tinted pale center for yellow/green bioluminescence; cool-white for blue
const coreRgbFor = ([r, g, b]) => (b > r && b > g ? '240, 248, 255' : '255, 252, 224')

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

// A soft-edged body inside a wide atmospheric halo, both in the firefly's color
const createGlow = (rgb, radius, pixelRatio) => {
  const reach = radius * 4.5 + 8
  const bodyEdge = radius * 1.4
  const opacityAt = (d) => {
    const body = clamp01((bodyEdge - d) / radius)
    const halo = HALO_STRENGTH * clamp01(1 - d / reach) ** 2.8
    return Math.max(body, halo)
  }
  // Sample the small body and the wide halo separately, so both stay smooth
  const distances = [...steps(0, bodyEdge), ...steps(bodyEdge, reach)]
  return createLight(reach, rgb, distances, opacityAt, pixelRatio)
}

// The pale luminous center of a bright firefly
const createCore = (coreRgb, radius, pixelRatio) => {
  const coreRadius = radius * 1.15
  return createLight(
    coreRadius,
    coreRgb,
    steps(0, coreRadius),
    (d) => CORE_STRENGTH * clamp01(1 - d / coreRadius) ** 1.4,
    pixelRatio,
  )
}

/**
 * Renders a firefly's images once, so frames can reuse them.
 */
const getImages = (color, radius, hueShift, pixelRatio) => {
  const rounded = Math.max(Math.round(radius / RADIUS_STEP) * RADIUS_STEP, RADIUS_STEP)
  const qHue = Math.round((hueShift || 0) / HUE_STEP) * HUE_STEP
  const key = `${color}|${rounded}|${qHue}|${pixelRatio}`
  let images = imageCache.get(key)
  if (!images) {
    const baseRgb = parseHex(color)
    const rgb = shiftHueRgb(baseRgb, qHue)
    images = {
      rgb,
      glow: createGlow(rgb, rounded, pixelRatio),
      core: createCore(coreRgbFor(baseRgb), rounded, pixelRatio),
    }
    imageCache.set(key, images)
  }
  return images
}

const drawCentered = (ctx, image, x, y, pixelRatio) => {
  const size = image.width / pixelRatio
  ctx.drawImage(image, x - size / 2, y - size / 2, size, size)
}

const drawTrail = (ctx, f, rgb, apparentR, depthDim, opacity) => {
  const { trail } = f
  if (!trail || trail.length < 2) return

  const len = trail.length
  ctx.lineCap = 'round'
  for (let i = 1; i < len; i++) {
    const prev = trail[i - 1]
    const curr = trail[i]
    const age = i / len
    const segAlpha = curr.alpha * age * age * 0.22 * depthDim * opacity
    if (segAlpha < MIN_VISIBLE) continue

    ctx.strokeStyle = `rgba(${rgb}, ${segAlpha.toFixed(3)})`
    ctx.lineWidth = Math.max(0.75, apparentR * (0.45 + 0.55 * age))
    ctx.beginPath()
    ctx.moveTo(prev.x, prev.y)
    ctx.lineTo(curr.x, curr.y)
    ctx.stroke()
  }
}

/**
 * Draws every firefly. Overlapping glows add up, like real light.
 * @param {CanvasRenderingContext2D} ctx - Context scaled to CSS pixels
 * @param {Array} fireflies
 * @param {number} pixelRatio - Canvas pixels per CSS pixel
 * @param {number} [opacity] - Of all of them together, to fade a mode in or out
 * @param {Object} [options]
 * @param {boolean} [options.showTrails] - Draw whisper-soft afterglow trails
 * @param {number} [options.minDepth] - Inclusive minimum depth to draw
 * @param {number} [options.maxDepth] - Exclusive maximum depth to draw
 */
export const drawFireflies = (ctx, fireflies, pixelRatio, opacity = 1, options = {}) => {
  const { showTrails = false, minDepth = -Infinity, maxDepth = Infinity } = options
  ctx.globalCompositeOperation = 'lighter'

  for (const f of fireflies) {
    const depth = f.depth ?? 1
    if (depth < minDepth || depth >= maxDepth) continue

    const depthDim = f.depth !== undefined ? 0.52 + 0.48 * depth : 1
    if (f.alpha * depthDim * opacity < MIN_VISIBLE) continue

    const apparentR = f.depth !== undefined ? f.r * (0.62 + 0.52 * depth) : f.r
    const { rgb, glow, core } = getImages(f.color, apparentR, f.hueShift, pixelRatio)

    if (showTrails && f.alpha > 0.14) {
      drawTrail(ctx, f, rgb, apparentR, depthDim, opacity)
    }

    ctx.globalAlpha = f.alpha * BRIGHTNESS * depthDim * opacity
    drawCentered(ctx, glow, f.x, f.y, pixelRatio)

    // The center dims faster than the color, so fading fireflies glow instead of turning grey
    ctx.globalAlpha = clamp01(f.alpha) ** 2.6 * BRIGHTNESS * depthDim * opacity
    drawCentered(ctx, core, f.x, f.y, pixelRatio)
  }

  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}
