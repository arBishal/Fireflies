import { DEPTH_CONFIG } from '../constants/constants.js'
import { TAU, addLeaf, mix, paintLimb, seededRandom } from './brush.js'
import { addGrain } from './grain.js'

/*
 * Treetops at night, seen by someone lying on the forest floor. Painted once, from the highest
 * leaves to the lowest.
 *
 * Looking straight up, every trunk points at the same spot overhead, and gets wider towards the
 * edge of the screen as it comes down to us. Crowns overlap, so only traces of sky show.
 *
 * Everything is placed at random from a fixed seed, so a screen size always gets the same trees.
 * Leaves have a seed of their own: changing them never moves a tree.
 */
const TREE_SEED = 51817
const LEAF_SEED = 2903

// Colors, as [red, green, blue]
const SKY = [20, 37, 33]
const SKY_EDGE = [4, 9, 8]
const NEAR = [1, 2, 2]

// The spot right overhead, as shares of the screen. Off center, so it looks less arranged.
const OVERHEAD = [0.53, 0.46]

/*
 * Highest to lowest. Sizes are shares of `unit`, which is about the screen height.
 *   every:  average distance between treetops
 *   open:   no treetops closer than this to the spot overhead
 *   crown:  size of a crown. At 1, neighbors just touch.
 *   trunk:  width where it meets the crown
 *   tone:   0 is the color of the sky, 1 is almost black
 *   leaf:   leaf size
 *   fill:   how densely leaves cover a crown
 *   bushes: extra clumps of leaves per crown. Few up close, so the view stays open.
 *   depth:  starts a new see-through picture, at this depth among the fireflies
 */
const LAYERS = [
  {
    every: 0.11,
    open: 0,
    crown: 1.25,
    trunk: 0.004,
    tone: 0.22,
    leaf: 0.0026,
    fill: 1.5,
    bushes: 12,
  },
  {
    every: 0.19,
    open: 0,
    crown: 1.15,
    trunk: 0.011,
    tone: 0.45,
    leaf: 0.0034,
    fill: 1.5,
    bushes: 15,
  },
  {
    every: 0.28,
    open: 0.16,
    crown: 1.1,
    trunk: 0.022,
    tone: 0.66,
    leaf: 0.0045,
    fill: 1.45,
    bushes: 15,
  },
  {
    depth: DEPTH_CONFIG.TREES[0],
    every: 0.36,
    open: 0.25,
    crown: 1.05,
    trunk: 0.042,
    tone: 0.86,
    leaf: 0.006,
    fill: 0.95,
    bushes: 4,
  },
  {
    depth: DEPTH_CONFIG.TREES[1],
    every: 0.48,
    open: 0.42,
    crown: 1,
    trunk: 0.075,
    tone: 0.95,
    leaf: 0.0085,
    fill: 0.75,
    bushes: 1,
  },
]

const css = (color, alpha = 1) => `rgba(${color.map(Math.round)},${alpha})`

/**
 * Paints the treetops. This takes a second or more, so keep it off the main thread.
 * @param {() => HTMLCanvasElement|OffscreenCanvas} newCanvas
 * @param {number} w - Width in CSS pixels
 * @param {number} h - Height in CSS pixels
 * @param {number} pixelRatio
 */
export const paintCanopy = (newCanvas, w, h, pixelRatio) => {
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

  const centerX = w * OVERHEAD[0]
  const centerY = h * OVERHEAD[1]
  const unit = Math.hypot(w, h) * 0.53 // Suits both wide and tall screens
  const edge = Math.hypot(w, h) * 0.62 // Past every corner

  // --- Leaves ---

  // Each clump catches a little more or less light, or they would merge into one dark mass
  const leafColor = (layer) =>
    css(mix(mix(SKY, NEAR, layer.tone), SKY, 0.07 + 0.36 * leafRandom() ** 2))

  // Seen from below, leaves point every way. Adds to the current path.
  const addTuft = (x, y, size) => {
    const count = 6 + Math.floor(leafRandom() * 4)
    for (let i = 0; i < count; i++) {
      addLeaf(
        ctx,
        x + leafRange(-2.4, 2.4) * size,
        y + leafRange(-2.4, 2.4) * size,
        size * leafRange(0.6, 1.3),
        leafRandom() * TAU,
      )
    }
  }

  const paintClump = (layer, x, y, radius) => {
    const size = layer.leaf * unit
    const count = Math.ceil(((radius / size) ** 2 / 14) * layer.fill)
    ctx.fillStyle = leafColor(layer)
    ctx.beginPath()
    for (let i = 0; i < count; i++) {
      const angle = leafRandom() * TAU
      const distance = radius * Math.sqrt(leafRandom())
      addTuft(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, size)
    }
    ctx.fill()
  }

  // --- Wood ---

  const woodColor = (layer) => css(mix(SKY, NEAR, Math.min(1, layer.tone + 0.2)))

  // Zigzags outwards, dropping a twig at every bend. Adds [x, y] to tips wherever leaves grow.
  const paintBranch = (x, y, angle, length, width, tips) => {
    const points = [[x, y]]
    const steps = 6
    let side = random() < 0.5 ? 1 : -1
    let heading = angle
    for (let i = 1; i <= steps; i++) {
      heading = angle + side * range(0.05, 0.35)
      side = -side
      x += (Math.cos(heading) * length) / steps
      y += (Math.sin(heading) * length) / steps
      points.push([x, y])
      if (i < 2) continue

      const twigAngle = heading + side * range(0.5, 1)
      const twigLength = length * range(0.2, 0.42) * (1.15 - (i / steps) * 0.6)
      const twig = [
        [x, y],
        [x + Math.cos(twigAngle) * twigLength * 0.5, y + Math.sin(twigAngle) * twigLength * 0.5],
        [
          x + Math.cos(twigAngle - side * 0.35) * twigLength,
          y + Math.sin(twigAngle - side * 0.35) * twigLength,
        ],
      ]
      paintLimb(ctx, twig, Math.max(0.7, width * 0.4), 0.5)
      tips.push(twig[2])
    }
    tips.push([x, y])
    paintLimb(ctx, points, Math.max(1, width), 0.6)
  }

  // Lines running up the trunk, lighter on one side
  const paintBark = (layer, trunkAt, widthAt) => {
    const base = mix(SKY, NEAR, layer.tone)
    for (let i = 0; i < 130; i++) {
      const across = range(-0.46, 0.46)
      const from = random() ** 0.7
      const to = from + range(0.02, 0.09)
      const light = 0.04 + Math.max(0, across) ** 2 * 1.5
      ctx.strokeStyle = css(mix(base, SKY, light), 0.7)
      ctx.beginPath()
      for (let k = 0; k <= 4; k++) {
        const t = from + ((to - from) * k) / 4
        const [x, y, angle] = trunkAt(t)
        const offset = across * widthAt(t)
        const px = x - Math.sin(angle) * offset
        const py = y + Math.cos(angle) * offset
        if (k) ctx.lineTo(px, py)
        else ctx.moveTo(px, py)
      }
      ctx.lineWidth = Math.max(0.5, widthAt(from) * range(0.008, 0.025))
      ctx.stroke()
    }
  }

  // --- Trees ---

  // Treetops spread unevenly, but never crowded. Each crown reaches towards its neighbors.
  const placeTrees = (layer) => {
    const gap = layer.every * unit
    const margin = gap * 0.3
    const trees = []
    const tries = Math.ceil(((w * h) / gap ** 2) * 30)
    for (let i = 0; i < tries; i++) {
      const x = range(-margin, w + margin)
      const y = range(-margin, h + margin)
      const distance = Math.hypot(x - centerX, y - centerY)
      if (distance < Math.max(layer.open, 0.05) * unit) continue
      if (trees.some((tree) => Math.hypot(tree.x - x, tree.y - y) < gap * 0.8)) continue
      trees.push({ x, y, distance, angle: Math.atan2(y - centerY, x - centerX) })
    }
    for (const tree of trees) {
      const gaps = trees.map((other) => Math.hypot(other.x - tree.x, other.y - tree.y) || Infinity)
      tree.radius = Math.min(Math.min(...gaps) * 0.56, gap * 0.62) * layer.crown
    }
    return trees
  }

  // The trunk runs on into its crown, thinning as it goes
  const paintTrunk = (layer, { distance, angle, radius }) => {
    const bend = range(-0.05, 0.05)
    const wobble = random() * TAU
    const start = Math.max(distance - radius * 0.45, unit * 0.02)
    const length = edge - start
    if (length <= 0) return

    // From 0 at the very top to 1 past the edge of the screen
    const trunkAt = (t) => {
      const reach = start + length * t
      const a = angle + bend * (t - (distance - start) / length) + Math.sin(t * 9 + wobble) * 0.012
      return [centerX + Math.cos(a) * reach, centerY + Math.sin(a) * reach, a]
    }
    // Perspective: twice as far from the center is twice as close to us
    const widthAt = (t) => {
      const reach = start + length * t
      const taper = Math.min(1, 0.15 + (0.85 * (reach - start)) / (radius * 1.1))
      return layer.trunk * unit * Math.min(reach / distance, 5) * taper
    }

    const sides = [[], []]
    for (let k = 0; k <= 40; k++) {
      const t = k / 40
      const [x, y, a] = trunkAt(t)
      const half = widthAt(t) / 2
      sides[0].push([x - Math.sin(a) * half, y + Math.cos(a) * half])
      sides[1].unshift([x + Math.sin(a) * half, y - Math.cos(a) * half])
    }
    ctx.fillStyle = woodColor(layer)
    ctx.beginPath()
    for (const point of sides.flat()) ctx.lineTo(...point)
    ctx.fill()
    if (layer.trunk > 0.01) paintBark(layer, trunkAt, widthAt)
  }

  const paintCrown = (layer, { x, y, angle, radius }) => {
    // Bushy leaves behind the branches
    for (let i = 0; i < layer.bushes; i++) {
      const turn = leafRandom() * TAU
      const out = radius * 0.8 * Math.sqrt(leafRandom())
      const size = radius * leafRange(0.18, 0.32)
      paintClump(layer, x + Math.cos(turn) * out, y + Math.sin(turn) * out, size)
    }

    const tips = []
    const count = 9 + Math.floor(random() * 3)
    let side = random() < 0.5 ? 1 : -1

    ctx.fillStyle = woodColor(layer)
    for (let i = 0; i < count; i++) {
      // Staggered up the trunk, turning from sideways to straight ahead near the top
      const t = i / (count - 1)
      const along = radius * (0.6 - t + range(-0.06, 0.06))
      const heading = angle + Math.PI + side * (range(1.2, 2.1) - t * 1.1)
      const length = radius * range(0.7, 1) * (1 - t * 0.35)
      const width = layer.trunk * unit * range(0.28, 0.42) * (1 - t * 0.6)
      paintBranch(
        x + Math.cos(angle) * along,
        y + Math.sin(angle) * along,
        heading,
        length,
        width,
        tips,
      )
      side = -side
    }
    for (const [tipX, tipY] of tips) {
      paintClump(layer, tipX, tipY, radius * leafRange(0.1, 0.24))
    }
  }

  const paintTop = (layer, { x, y, angle, radius }) => {
    for (let i = 0; i < 4; i++) {
      const along = radius * leafRange(-0.5, 0.05)
      const aside = radius * leafRange(-0.2, 0.2)
      paintClump(
        layer,
        x + Math.cos(angle) * along - Math.sin(angle) * aside,
        y + Math.sin(angle) * along + Math.cos(angle) * aside,
        radius * leafRange(0.12, 0.22),
      )
    }
  }

  // --- The scene ---

  const paintNight = () => {
    ctx.fillStyle = css(SKY_EDGE)
    ctx.fillRect(0, 0, w, h)
    const glow = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, edge)
    for (let i = 0; i <= 10; i++) {
      const t = i / 10
      glow.addColorStop(t, css(mix(SKY_EDGE, SKY, Math.exp(-t * t * 4.5))))
    }
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, h)
  }

  startPicture(0)
  paintNight()
  for (const layer of LAYERS) {
    if (layer.depth) startPicture(layer.depth)
    const trees = placeTrees(layer)
    // From below, a trunk is nearer than the leaves around it. Only its own top is hidden.
    for (const tree of trees) paintCrown(layer, tree)
    for (const tree of trees) paintTrunk(layer, tree)
    for (const tree of trees) paintTop(layer, tree)
  }

  pictures.forEach(({ canvas }) => addGrain(canvas.getContext('2d')))
  return pictures
}
