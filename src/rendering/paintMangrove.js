import { DEPTH_CONFIG } from '../constants/constants.js'
import { addGrain } from './grain.js'

/*
 * A mangrove forest at night, modelled on the Sundarbans and seen by a firefly hovering at
 * mid-height. Painted once, from the farthest layer to the nearest.
 *
 * Everything is placed at random from a fixed seed, so a screen size always gets the same forest.
 * Leaves have a seed of their own: changing them never moves a tree. Changing anything that calls
 * `random` or `range` does.
 */
const TREE_SEED = 77231
const LEAF_SEED = 4099

// Colors, as [red, green, blue]
const MIST = [23, 38, 39]
const SHADE = [2, 4, 6]
const NEAR = [1, 2, 3]
const BRIGHTNESS = 0.95

const TAU = Math.PI * 2
const UP = -Math.PI / 2

/*
 * Farthest to nearest. All sizes are shares of the screen height.
 *   ground:   where the layer's ground starts, from the top. Past 1 it is below the screen, so
 *             the near trunks pass right through the view.
 *   trunk:    [thinnest, thickest]
 *   every:    average gap between trees
 *   tone:     0 is the color of the mist, 1 is almost black
 *   leaf:     leaf size
 *   canopy:   how far down the leaves overhead reach
 *   branches: per trunk
 *   shrubs, dates, nipas: [average gap, shortest, tallest]
 *   spikes:   height of the breathing roots
 *   depth:    starts a new see-through picture, at this depth among the fireflies
 */
const LAYERS = [
  {
    ground: 0.64,
    trunk: [0.004, 0.008],
    every: 0.011,
    tone: 0,
    leaf: 0.0026,
    canopy: 0.42,
    branches: 0,
    shrubs: [0.05, 0.08, 0.16],
    spikes: 0.012,
  },
  {
    ground: 0.685,
    trunk: [0.006, 0.013],
    every: 0.018,
    tone: 0.13,
    leaf: 0.003,
    canopy: 0.4,
    branches: 1,
    shrubs: [0.07, 0.1, 0.19],
    dates: [0.28, 0.1, 0.17],
    spikes: 0.017,
  },
  {
    ground: 0.76,
    trunk: [0.011, 0.02],
    every: 0.032,
    tone: 0.27,
    leaf: 0.0037,
    canopy: 0.37,
    branches: 2,
    shrubs: [0.11, 0.12, 0.22],
    dates: [0.4, 0.14, 0.21],
    nipas: [0.36, 0.17, 0.27],
    spikes: 0.025,
  },
  {
    ground: 0.89,
    trunk: [0.018, 0.03],
    every: 0.055,
    tone: 0.42,
    leaf: 0.0046,
    canopy: 0.3,
    branches: 2,
    hasBark: true,
    shrubs: [0.17, 0.15, 0.27],
    dates: [0.5, 0.18, 0.27],
    nipas: [0.42, 0.22, 0.34],
    spikes: 0.036,
  },
  {
    ground: 1.12,
    trunk: [0.024, 0.044],
    every: 0.085,
    tone: 0.6,
    leaf: 0.0054,
    canopy: 0.22,
    branches: 2,
    hasBark: true,
  },
  {
    depth: DEPTH_CONFIG.TREES[0],
    ground: 1.22,
    trunk: [0.036, 0.062],
    every: 0.145,
    tone: 0.79,
    leaf: 0.006,
    canopy: 0.15,
    branches: 2,
    hasBark: true,
  },
  {
    depth: DEPTH_CONFIG.TREES[1],
    ground: 1.35,
    trunk: [0.056, 0.096],
    every: 0.27,
    tone: 1,
    leaf: 0.0068,
    canopy: 0.1,
    branches: 3,
    hasBark: true,
  },
]

const seededRandom = (seed) => () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

const mix = (a, b, share) => a.map((value, i) => value + (b[i] - value) * share)

const css = (color, alpha = 1) =>
  `rgba(${color.map((value) => Math.round(value * BRIGHTNESS))},${alpha})`

// The far layers fade into the mist
const FAR = mix(MIST, SHADE, 0.35)
const toneOf = (layer, offset = 0) => mix(FAR, NEAR, Math.min(1, Math.max(0, layer.tone + offset)))

/**
 * Paints the forest. This takes a second or more, so keep it off the main thread.
 * @param {() => HTMLCanvasElement|OffscreenCanvas} newCanvas
 * @param {number} w - Width in CSS pixels
 * @param {number} h - Height in CSS pixels
 * @param {number} pixelRatio
 */
export const paintMangrove = (newCanvas, w, h, pixelRatio) => {
  const pictures = []
  let ctx // Of the picture being painted

  const startPicture = (depth) => {
    const canvas = newCanvas()
    // willReadFrequently paints on the CPU. This many shapes can crash the graphics process.
    ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    ctx.lineCap = 'round'
    pictures.push({ canvas, depth })
  }

  const random = seededRandom(TREE_SEED)
  const range = (min, max) => min + random() * (max - min)
  const leafRandom = seededRandom(LEAF_SEED)
  const leafRange = (min, max) => min + leafRandom() * (max - min)

  // Calls place(x) across the screen, about every `gap`
  const scatter = (gap, place) => {
    const step = gap * h
    for (let x = range(-0.3, 0.7) * step; x < w + step * 0.2; x += step * range(0.45, 1.55)) {
      place(x)
    }
  }

  // --- Leaves ---

  // An oval leaf growing from (x, y). Adds to the current path.
  const addLeaf = (x, y, size, angle) => {
    const length = size * 3.6
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const midX = x + cos * length * 0.5
    const midY = y + sin * length * 0.5
    const bulgeX = -sin * size * 1.15
    const bulgeY = cos * size * 1.15
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(midX + bulgeX, midY + bulgeY, x + cos * length, y + sin * length)
    ctx.quadraticCurveTo(midX - bulgeX, midY - bulgeY, x, y)
  }

  // A few leaves fanning out from the end of a twig
  const addTuft = (x, y, size) => {
    const count = 5 + Math.floor(leafRandom() * 4)
    const facing = leafRange(-0.5, Math.PI + 0.5)
    for (let i = 0; i < count; i++) {
      addLeaf(
        x + leafRange(-2, 2) * size,
        y + leafRange(-2, 2) * size,
        size * leafRange(0.55, 1.3),
        facing + leafRange(-1.3, 1.3),
      )
    }
  }

  const addTufts = (x, y, radius, size, count) => {
    for (let i = 0; i < count; i++) {
      const angle = leafRandom() * TAU
      const distance = radius * Math.sqrt(leafRandom())
      addTuft(x + Math.cos(angle) * distance * 1.3, y + Math.sin(angle) * distance * 0.7, size)
    }
  }

  // Each clump catches a little more or less light, or they would merge into one dark mass
  const leafColor = (layer) => css(mix(toneOf(layer), MIST, 0.03 + 0.27 * leafRandom() ** 1.5))

  const paintClump = (layer, x, y, radius, count) => {
    ctx.fillStyle = leafColor(layer)
    ctx.beginPath()
    addTufts(x, y, radius, layer.leaf * h, count)
    ctx.fill()
  }

  // --- Wood ---

  // A limb that tapers along its points
  const paintLimb = (points, startWidth, endWidth) => {
    const last = points.length - 1
    const addEdge = (i, side) => {
      const [ax, ay] = points[Math.max(i - 1, 0)]
      const [bx, by] = points[Math.min(i + 1, last)]
      const length = Math.hypot(bx - ax, by - ay) || 1
      const radius = (startWidth + (endWidth - startWidth) * (i / last)) / 2
      ctx.lineTo(
        points[i][0] - ((by - ay) / length) * radius * side,
        points[i][1] + ((bx - ax) / length) * radius * side,
      )
    }
    ctx.beginPath()
    for (let i = 0; i <= last; i++) addEdge(i, 1)
    for (let i = last; i >= 0; i--) addEdge(i, -1)
    ctx.fill()
  }

  // Splits into thinner branches `depth` times. Adds [x, y, length] to tips wherever leaves grow.
  const paintBranch = (x, y, angle, length, width, depth, tips) => {
    const bent = angle + range(-0.45, 0.45)
    const midX = x + Math.cos(angle) * length * 0.5
    const midY = y + Math.sin(angle) * length * 0.5
    const endX = midX + Math.cos(bent) * length * 0.5
    const endY = midY + Math.sin(bent) * length * 0.5

    ctx.lineWidth = Math.max(width, 0.5)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(midX, midY, endX, endY)
    ctx.stroke()

    if (depth === 0) {
      tips.push([endX, endY, length])
      return
    }
    if (depth < 2) tips.push([midX, midY, length * 0.7])

    const count = random() < 0.4 ? 3 : 2
    for (let i = 0; i < count; i++) {
      paintBranch(
        i ? endX : midX,
        i ? endY : midY,
        bent + range(0.25, 0.8) * (i % 2 ? 1 : -1),
        length * range(0.58, 0.8),
        width * 0.6,
        depth - 1,
        tips,
      )
    }
  }

  // Roots leave the foot of a trunk and snake outwards over the mud
  const paintRoots = (x, y, width) => {
    const count = 6 + Math.floor(random() * 3)
    for (let i = 0; i < count; i++) {
      const side = (i / (count - 1)) * 2 - 1
      const reach = width * range(1.5, 4) * (0.35 + Math.abs(side))
      const wiggle = random() * TAU
      const points = Array.from({ length: 13 }, (_, k) => {
        const t = k / 12
        const spread = reach * t ** 1.5 * Math.min(1, Math.abs(side) + 0.25)
        const out = side * width * 0.28 + Math.sign(side || 1) * spread
        return [
          x + out + Math.sin(t * 7 + wiggle) * width * 0.09 * t,
          y - width * 1.25 * (1 - t) ** 3 + width * (0.2 + 0.4 * (1 - Math.abs(side))) * t,
        ]
      })
      paintLimb(points, width * 0.42, width * 0.05)
    }
  }

  // Broken grooves, lighter on the side that faces the mist
  const paintBark = (layer, x, width, trunkAt) => {
    const litSide = x < w * 0.56 ? 1 : -1
    const base = mix(NEAR, MIST, 0.06 + (1 - layer.tone) * 0.2)
    for (let i = 0; i < 90; i++) {
      const t = random() * 0.92
      const across = range(-0.42, 0.42)
      const [ax, ay] = trunkAt(t)
      const [bx, by] = trunkAt(t + range(0.015, 0.05))
      const offset = across * width * (1 - 0.5 * t)
      ctx.strokeStyle = css(mix(base, MIST, Math.max(0, across * litSide) ** 2 * 1.6), 0.7)
      ctx.lineWidth = range(0.5, 1.4)
      ctx.beginPath()
      ctx.moveTo(ax + offset, ay)
      ctx.lineTo(bx + offset, by)
      ctx.stroke()
    }
  }

  // Extra leafy twigs along a near trunk, more of them towards the top
  const paintSprays = (layer, width, color, trunkAt) => {
    for (let i = 0; i < 8; i++) {
      let [x, y] = trunkAt(0.3 + 0.62 * leafRandom() ** 0.7)
      const side = leafRandom() < 0.5 ? -1 : 1
      const angle = UP + side * leafRange(0.7, 1.7)
      const length = h * leafRange(0.05, 0.12)
      const bend = side * leafRange(0.2, 0.9)
      const points = [[x, y]]

      ctx.fillStyle = leafColor(layer)
      ctx.beginPath()
      for (let k = 1; k <= 9; k++) {
        const heading = angle + (bend * k) / 9
        x += (Math.cos(heading) * length) / 9
        y += (Math.sin(heading) * length) / 9
        points.push([x, y])
        if (k > 1) addTufts(x, y, h * 0.018, layer.leaf * h, k % 2 ? 2 : 1)
      }
      ctx.fill()

      ctx.fillStyle = color
      paintLimb(points, width * 0.12 + 0.6, 0.6)
    }
  }

  // Every branch tip splits into short twigs, each with its own leaves
  const paintFoliage = (layer, width, tips, isNear) => {
    ctx.lineWidth = Math.max(0.6, width * 0.035)
    for (const [x, y, length] of tips) {
      const reach = Math.max(length * 0.9, h * 0.016)
      const ends = [[x, y]]
      ctx.beginPath()
      for (let i = 0; i < (isNear ? 3 : 1); i++) {
        const angle = leafRandom() * TAU
        const endX = x + Math.cos(angle) * reach * leafRange(0.6, 1.2)
        const endY = y + Math.sin(angle) * reach * leafRange(0.4, 0.85)
        ctx.moveTo(x, y)
        ctx.quadraticCurveTo((x + endX) / 2, (y + endY) / 2 - reach * 0.15, endX, endY)
        ends.push([endX, endY])
      }
      ctx.stroke()

      const radius = Math.max(length * 0.5, h * 0.011)
      for (const [endX, endY] of ends) paintClump(layer, endX, endY, radius, isNear ? 2 : 3)
    }
  }

  // --- Plants ---

  // Sundari: a tall, leaning tree. Some grow two trunks, and most fork.
  const paintTree = (layer, x, y, width, color, hasRoots) => {
    const isNear = layer.ground > 1
    const tips = []
    const trunks = random() < 0.24 ? 2 : 1
    let firstTrunkAt

    ctx.fillStyle = color
    ctx.strokeStyle = color

    for (let i = 0; i < trunks; i++) {
      const trunkWidth = width * (trunks > 1 ? 0.72 : 1)
      const lean = (trunks > 1 ? (i ? 1 : -1) * range(0.06, 0.2) : range(-0.15, 0.15)) * h
      const bow = range(-0.05, 0.05) * h
      const wobble = random() * TAU
      // Position along the trunk, from 0 at the foot to 1 just above the screen
      const trunkAt = (t) => [
        x +
          lean * t ** 1.3 +
          bow * Math.sin(t * Math.PI) +
          Math.sin(t * 8 + wobble) * trunkWidth * 0.22 * Math.min(1, t * 5),
        y - (y + h * 0.06) * t,
      ]
      firstTrunkAt ??= trunkAt
      paintLimb(
        Array.from({ length: 31 }, (_, k) => trunkAt(k / 30)),
        trunkWidth,
        trunkWidth * 0.5,
      )

      if (random() < 0.75) {
        const [forkX, forkY] = trunkAt(range(0.3, 0.6))
        const side = lean > 0 ? -1 : 1
        const out = side * range(0.09, 0.22) * h
        const forkWobble = random() * TAU
        const fork = Array.from({ length: 19 }, (_, k) => {
          const t = k / 18
          return [
            forkX + out * t ** 0.8 + Math.sin(t * 6 + forkWobble) * trunkWidth * 0.2 * t,
            forkY - (forkY + h * 0.05) * t,
          ]
        })
        paintLimb(fork, trunkWidth * 0.6, trunkWidth * 0.25)
        if (layer.branches > 1) {
          const angle = UP + side * range(0.5, 1.1)
          paintBranch(...fork[6], angle, h * range(0.06, 0.1), trunkWidth * 0.18, 2, tips)
        }
      }

      if (layer.hasBark) {
        paintBark(layer, x, trunkWidth, trunkAt)
        ctx.strokeStyle = color
      }

      for (let k = 0; k < layer.branches; k++) {
        // Near branches sit mostly high up, with an occasional low one
        const isLow = isNear && random() < 0.3
        const t = isLow ? range(0.25, 0.5) : range(isNear ? 0.6 : 0.4, 0.88)
        const side = random() < 0.5 ? -1 : 1
        const angle = UP + side * range(0.5, 1.3)
        const length = h * range(0.05, 0.1) * (0.8 + layer.tone * 0.4)
        paintBranch(...trunkAt(t), angle, length, trunkWidth * range(0.16, 0.26), 2, tips)
      }
    }

    if (hasRoots) paintRoots(x, y, width)
    paintFoliage(layer, width, tips, isNear)
    if (isNear) paintSprays(layer, width, color, firstTrunkAt)
  }

  // Goran: a leafy shrub
  const paintShrub = (layer, x, y, size) => {
    const tips = []
    const stems = 3 + Math.floor(random() * 3)
    for (let i = 0; i < stems; i++) {
      const foot = x + range(-0.06, 0.06) * size
      const angle = UP + range(-0.65, 0.65)
      paintBranch(foot, y, angle, size * range(0.32, 0.5), size * 0.024, 2, tips)
    }
    ctx.beginPath()
    for (const [tipX, tipY, length] of tips) {
      addTufts(tipX, tipY, Math.max(length * 0.95, h * 0.012), layer.leaf * h * 0.85, 2)
    }
    ctx.fill()
  }

  // A feathery palm leaf that arches over under its own weight
  const paintFrond = (x, y, angle, length, droop, leaflet) => {
    const steps = Math.max(12, Math.min(34, Math.round(length / 7)))
    const side = Math.cos(angle) >= 0 ? 1 : -1
    const base = Math.max(0.7, length * 0.011)
    const spine = [[x, y]]

    ctx.beginPath()
    for (let i = 1; i <= steps; i++) {
      const t = i / steps
      const heading = angle + side * droop * t * t
      const cos = Math.cos(heading)
      const sin = Math.sin(heading)
      x += (cos * length) / steps
      y += (sin * length) / steps
      spine.push([x, y])
      if (t < 0.2) continue // Bare stalk

      const swell = Math.sin(Math.PI * Math.min(0.22 + t * 0.72, 1))
      const reach = length * leaflet * swell * range(0.8, 1.15) + 1
      for (const k of [-1, 1]) {
        const out = heading + k * (0.95 - t * 0.45)
        const outX = Math.cos(out) * reach
        const outY = Math.sin(out) * reach
        ctx.moveTo(x - cos * base, y - sin * base)
        ctx.quadraticCurveTo(x + outX * 0.55, y + outY * 0.55, x + outX, y + outY + reach * 0.28)
        ctx.quadraticCurveTo(
          x + outX * 0.5 + base,
          y + outY * 0.5 + base,
          x + cos * base,
          y + sin * base,
        )
      }
    }
    ctx.fill()
    paintLimb(spine, Math.max(1, length * 0.022), 0.5)
  }

  // Golpata, the nipa palm: long fronds straight out of the mud
  const paintNipa = (layer, x, y, size) => {
    const count = 6 + Math.floor(random() * 6)
    const tilt = range(-0.3, 0.3)
    for (let i = 0; i < count; i++) {
      const side = (i / (count - 1)) * 2 - 1
      const angle = UP + tilt + side * 0.72 + range(-0.2, 0.2)
      const length = size * range(0.55, 1.15)
      paintFrond(x + side * size * 0.07, y, angle, length, range(0.5, 1.5), 0.17)
    }
  }

  // Hental, the mangrove date palm: short palms in a cluster
  const paintDate = (layer, x, y, size) => {
    const count = 2 + Math.floor(random() * 3)
    for (let i = 0; i < count; i++) {
      const top = y - size * range(0.45, 0.85)
      const topX = x + range(-0.3, 0.3) * size
      const footX = x + range(-0.1, 0.1) * size
      const middle = [(footX + topX) / 2 + size * 0.02, (y + top) / 2]
      paintLimb([[footX, y], middle, [topX, top]], size * 0.05, size * 0.045)
      for (let k = 0; k < 11; k++) {
        const angle = UP + ((k / 10) * 2 - 1) * 1.75 + range(-0.12, 0.12)
        paintFrond(topX, top, angle, size * range(0.36, 0.52), range(0.7, 1.3), 0.24)
      }
    }
  }

  // A breathing root, standing up from the mud. Adds to the current path.
  const addSpike = (x, y, height) => {
    const base = Math.max(0.6, height * 0.1)
    const lean = range(-0.3, 0.3) * height
    const top = y - height
    const midY = y - height * 0.6
    ctx.moveTo(x - base, y)
    ctx.quadraticCurveTo(x - base * 0.7 + lean * 0.4, midY, x + lean - base * 0.35, top)
    ctx.quadraticCurveTo(x + lean, top - base * 0.6, x + lean + base * 0.35, top)
    ctx.quadraticCurveTo(x + base * 0.7 + lean * 0.4, midY, x + base, y)
  }

  // --- The scene ---

  // Mist glowing softly between the trees, a little right of center
  const paintMist = () => {
    const { canvas } = ctx
    const image = ctx.createImageData(canvas.width, canvas.height)
    const pixels = image.data
    let i = 0
    for (let y = 0; y < canvas.height; y++) {
      const v = y / canvas.height - 0.48
      for (let x = 0; x < canvas.width; x++) {
        const u = (x / canvas.width - 0.56) * Math.min(w / h, 1.6) * 0.95
        const glow = Math.exp(-(u * u * 1.8 + v * v * 6))
        for (let k = 0; k < 3; k++) {
          pixels[i++] = (SHADE[k] + (MIST[k] - SHADE[k]) * glow) * BRIGHTNESS
        }
        pixels[i++] = 255
      }
    }
    ctx.putImageData(image, 0, 0)
  }

  // A touch lighter than what stands on it, so roots and spikes show
  const paintGround = (layer, n, ground, nextGround) => {
    const tone = toneOf(layer)
    const mud = ctx.createLinearGradient(0, ground, 0, nextGround + h * 0.02)
    mud.addColorStop(0, css(mix(tone, MIST, 0.2 + n * 0.022)))
    mud.addColorStop(1, css(mix(tone, MIST, 0.1 + n * 0.012)))

    ctx.fillStyle = mud
    ctx.beginPath()
    ctx.moveTo(0, h)
    for (let x = 0; x <= w + 6; x += 6) {
      const hills = Math.sin(x / (h * 0.21) + n * 2) * 0.007 + Math.sin(x / (h * 0.08) + n) * 0.003
      ctx.lineTo(x, ground - hills * h)
    }
    ctx.lineTo(w + 6, h)
    ctx.fill()
  }

  const paintCanopy = (layer, n) => {
    const count = Math.round((w / (h * 0.03)) * (3 - n * 0.26))
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = leafColor(layer)
      ctx.beginPath()
      addTufts(
        leafRandom() * w,
        leafRandom() ** 1.5 * layer.canopy * h * 1.45,
        h * leafRange(0.02, 0.055),
        layer.leaf * h,
        7,
      )
      ctx.fill()
    }
  }

  // The nearest trees frame the view: one at each edge, the rest unevenly between them
  const placeNearest = (every) => {
    const gaps = Math.max(1, Math.round(w / (h * every)))
    return Array.from({ length: gaps + 1 }, (_, i) => {
      const isEdge = i % gaps === 0
      return w * (0.05 + (0.9 * i) / gaps) + (isEdge ? 0 : range(-0.28, 0.28) * every * h)
    })
  }

  const paintSpikes = (layer, n, ground, depth) => {
    const height = layer.spikes * h
    ctx.beginPath()
    for (let x = 0; x < w; x += height * range(0.08, 0.42)) {
      // They gather in patches
      const patch = Math.sin(x / (h * 0.13) + n * 1.7) + Math.sin(x / (h * 0.05) + n) * 0.5
      if (patch < range(-1.5, 0.3)) continue
      const t = random()
      addSpike(x, ground + depth * t + 1, height * range(0.45, 1.1) * (0.75 + t * 0.4))
    }
    ctx.fill()
  }

  // Low mist in front of a layer sets it apart from the next one
  const paintVeil = (n, ground) => {
    const alpha = Math.max(0.05, 0.2 - n * 0.03)
    const top = ground - h * 0.2
    const veil = ctx.createLinearGradient(0, top, 0, ground + h * 0.05)
    veil.addColorStop(0, css(MIST, 0))
    veil.addColorStop(0.75, css(MIST, alpha))
    veil.addColorStop(1, css(MIST, alpha * 0.35))
    ctx.fillStyle = veil
    ctx.fillRect(0, top, w, h * 0.25)
  }

  startPicture(0)
  paintMist()

  LAYERS.forEach((layer, n) => {
    if (layer.depth) startPicture(layer.depth)

    const isNearest = n === LAYERS.length - 1
    const ground = layer.ground * h
    const nextGround = (isNearest ? 1.03 : LAYERS[n + 1].ground) * h
    const depth = nextGround - ground
    const color = css(toneOf(layer))

    paintGround(layer, n, ground, nextGround)
    paintCanopy(layer, n)

    let trees = []
    if (isNearest) trees = placeNearest(layer.every)
    else scatter(layer.every, (x) => trees.push(x))

    const hasRoots = n > 0 && layer.ground < 1 // On the farthest trees they would be too small to see
    for (const x of trees) {
      const y = ground + depth * range(0.1, 0.6)
      const width = h * range(...layer.trunk)
      paintTree(layer, x, y, width, css(toneOf(layer, range(-0.09, 0.09))), hasRoots)
    }

    ctx.fillStyle = color
    ctx.strokeStyle = color
    const undergrowth = [
      [layer.shrubs, paintShrub],
      [layer.dates, paintDate],
      [layer.nipas, paintNipa],
    ]
    for (const [sizes, paintPlant] of undergrowth) {
      if (!sizes) continue
      const [gap, shortest, tallest] = sizes
      scatter(gap, (x) => {
        const y = ground + depth * range(0.15, 0.7)
        paintPlant(layer, x, y, h * range(shortest, tallest))
      })
    }
    if (layer.spikes) paintSpikes(layer, n, ground, depth)
    if (!isNearest) paintVeil(n, ground)
  })

  pictures.forEach(({ canvas }) => addGrain(canvas.getContext('2d')))
  return pictures
}
