// Cached night-meadow backdrop: calm twilight sky, distant treeline, and soft grass silhouettes.
// Rebuilt only when the viewport size or pixel ratio changes, so per-frame cost is two drawImage calls.

let cacheKey = ''
let cachedBackdrop = null
let cachedForeground = null

// Deterministic PRNG so stars, trees, and grass stay stable across resizes
const mulberry32 = (seed) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const makeCanvas = (width, height, pixelRatio) => {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * pixelRatio))
  canvas.height = Math.max(1, Math.round(height * pixelRatio))
  const ctx = canvas.getContext('2d')
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  return { canvas, ctx }
}

const drawHill = (ctx, width, height, baseY, amp1, amp2, freq1, freq2, phase, fill) => {
  ctx.beginPath()
  ctx.moveTo(0, height)
  const step = Math.max(6, Math.floor(width / 180))
  for (let x = 0; x <= width + step; x += step) {
    const t = x / Math.max(width, 1)
    const y =
      baseY +
      Math.sin(t * Math.PI * freq1 + phase) * amp1 +
      Math.sin(t * Math.PI * freq2 + phase * 1.7) * amp2
    ctx.lineTo(x, y)
  }
  ctx.lineTo(width, height)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
}

const buildLayers = (width, height, pixelRatio) => {
  const rand = mulberry32(20250628)

  // --- Layer 1: Twilight sky, distant stars, rolling wooded hills, and faint valley mist ---
  const { canvas: bg, ctx } = makeCanvas(width, height, pixelRatio)

  const sky = ctx.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, '#020308')
  sky.addColorStop(0.45, '#040812')
  sky.addColorStop(0.76, '#071118')
  sky.addColorStop(0.92, '#040908')
  sky.addColorStop(1, '#020504')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)

  // Whisper-soft moonlit haze behind the far ridge (kept dim so fireflies stay dominant)
  const glowX = width * 0.72
  const glowY = height * 0.74
  const glowR = Math.max(width, height) * 0.45
  const horizonGlow = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowR)
  horizonGlow.addColorStop(0, 'rgba(38, 66, 86, 0.14)')
  horizonGlow.addColorStop(0.45, 'rgba(18, 36, 52, 0.06)')
  horizonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = horizonGlow
  ctx.fillRect(0, 0, width, height)

  // Faint pinpoint stars high in the night sky
  const starCount = Math.min(75, Math.max(28, Math.floor((width * height) / 22000)))
  for (let i = 0; i < starCount; i++) {
    const sx = rand() * width
    const sy = rand() * height * 0.6
    const fade = 1 - sy / (height * 0.64)
    const alpha = (0.08 + rand() * 0.28) * fade
    const r = 0.45 + rand() * 0.8
    ctx.fillStyle = `rgba(218, 232, 255, ${alpha.toFixed(3)})`
    ctx.beginPath()
    ctx.arc(sx, sy, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Far rolling hills
  drawHill(
    ctx,
    width,
    height,
    height * 0.79,
    height * 0.032,
    height * 0.014,
    1.8,
    4.3,
    0.9,
    '#04090e',
  )

  // Distant treeline canopy
  const nearHillBase = height * 0.845
  drawHill(
    ctx,
    width,
    height,
    nearHillBase,
    height * 0.022,
    height * 0.01,
    2.5,
    6.2,
    2.1,
    '#030709',
  )

  // Layered woodland canopy silhouettes along the horizon ridge
  const canopyScale = Math.min(1.2, Math.max(0.65, height / 800))
  const ridgeAt = (x) => {
    const t = x / Math.max(width, 1)
    return (
      nearHillBase +
      Math.sin(t * Math.PI * 2.5 + 2.1) * height * 0.022 +
      Math.sin(t * Math.PI * 6.2 + 3.57) * height * 0.01
    )
  }
  const clusterCount = Math.max(26, Math.floor(width / 34))
  ctx.fillStyle = '#030709'
  for (let i = 0; i < clusterCount; i++) {
    const cx = (i / clusterCount) * width + (rand() - 0.5) * 28
    const baseY = ridgeAt(cx)
    const canopyR = (10 + rand() * 14) * canopyScale
    // Soft overlapping broadleaf puffs plus occasional gentle conifer taper
    const puffs = 2 + Math.floor(rand() * 3)
    for (let p = 0; p < puffs; p++) {
      const ox = (p - (puffs - 1) / 2) * canopyR * 0.65 + (rand() - 0.5) * 4
      const oy = -canopyR * (0.25 + rand() * 0.45)
      const rx = canopyR * (0.75 + rand() * 0.5)
      const ry = canopyR * (0.55 + rand() * 0.4)
      ctx.beginPath()
      ctx.ellipse(cx + ox, baseY + oy, rx, ry, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Faint low-lying valley mist separating the treeline from the foreground meadow
  const mist = ctx.createLinearGradient(0, height * 0.74, 0, height * 0.96)
  mist.addColorStop(0, 'rgba(20, 42, 42, 0)')
  mist.addColorStop(0.55, 'rgba(24, 48, 46, 0.085)')
  mist.addColorStop(1, 'rgba(6, 12, 10, 0)')
  ctx.fillStyle = mist
  ctx.fillRect(0, height * 0.74, width, height * 0.24)

  // --- Layer 2: Delicate foreground meadow grass silhouettes (drawn between far and near fireflies) ---
  const { canvas: fg, ctx: fgCtx } = makeCanvas(width, height, pixelRatio)

  // Ground anchor shadow along the bottom edge
  const floor = fgCtx.createLinearGradient(0, height * 0.91, 0, height)
  floor.addColorStop(0, 'rgba(2, 5, 4, 0)')
  floor.addColorStop(0.7, 'rgba(2, 5, 4, 0.55)')
  floor.addColorStop(1, 'rgba(1, 3, 2, 0.92)')
  fgCtx.fillStyle = floor
  fgCtx.fillRect(0, height * 0.91, width, height * 0.09)

  // Slender curved meadow blades & reeds
  const bladeCount = Math.min(150, Math.max(48, Math.floor(width / 10)))
  fgCtx.lineCap = 'round'
  for (let i = 0; i < bladeCount; i++) {
    const bx = rand() * width
    const tall = rand() < 0.2
    const bladeH =
      (tall ? 42 + rand() * 58 : 14 + rand() * 34) * Math.min(1.25, Math.max(0.65, height / 820))
    const sway = (rand() - 0.5) * bladeH * 0.55
    const alpha = tall ? 0.55 + rand() * 0.25 : 0.4 + rand() * 0.35

    fgCtx.strokeStyle = `rgba(3, 7, 5, ${alpha.toFixed(2)})`
    fgCtx.lineWidth = tall ? 1.1 + rand() * 1.1 : 0.8 + rand() * 1.1
    fgCtx.beginPath()
    fgCtx.moveTo(bx, height + 2)
    fgCtx.quadraticCurveTo(bx + sway * 0.35, height - bladeH * 0.55, bx + sway, height - bladeH)
    fgCtx.stroke()
  }

  cachedBackdrop = bg
  cachedForeground = fg
  cacheKey = `${width}|${height}|${pixelRatio}`
}

const ensureLayers = (width, height, pixelRatio) => {
  const key = `${width}|${height}|${pixelRatio}`
  if (key !== cacheKey || !cachedBackdrop || !cachedForeground) {
    buildLayers(width, height, pixelRatio)
  }
}

/**
 * Draws the calm night-meadow sky, stars, and distant treeline.
 */
export const drawMeadowBackdrop = (ctx, width, height, pixelRatio, opacity = 1) => {
  if (opacity <= 0.004 || width <= 0 || height <= 0) return
  ensureLayers(width, height, pixelRatio)
  ctx.save()
  ctx.globalAlpha = opacity
  ctx.drawImage(cachedBackdrop, 0, 0, width, height)
  ctx.restore()
}

/**
 * Draws subtle foreground grass blades so distant fireflies glow behind them and close ones weave in front.
 */
export const drawMeadowForeground = (ctx, width, height, pixelRatio, opacity = 1) => {
  if (opacity <= 0.004 || width <= 0 || height <= 0) return
  ensureLayers(width, height, pixelRatio)
  ctx.save()
  ctx.globalAlpha = opacity
  ctx.drawImage(cachedForeground, 0, 0, width, height)
  ctx.restore()
}
