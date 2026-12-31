import { FIREFLY_CONFIG } from '../constants/constants.js'
import { randomBetween } from '../utils/random.js'

// Plain simulation logic: no Vue, no canvas. Times (dt) are in 60fps frames.

const DECAY_FLOOR = Math.exp(-FIREFLY_CONFIG.FLASH_DECAY)
const DECAY_SCALE = 1 - DECAY_FLOOR
const TWO_PI = Math.PI * 2
const PEAK_PHASE = FIREFLY_CONFIG.FLASH_FLARE

const wrapPhase = (phase) => ((phase % 1) + 1) % 1

/**
 * Picks a random radius within a size level.
 * @param {{min: number, max: number}} sizeRange
 */
export const randomRadius = (sizeRange) => randomBetween(sizeRange.min, sizeRange.max)

/**
 * Brightness at a point in the flash cycle:
 * quick bioluminescent ignition, long exponential afterglow, then a dark pause.
 * @param {number} phase - Position in the cycle, 0 to 1
 * @returns {number} 0 (dimmest) to 1 (brightest)
 */
export const flashBrightness = (phase) => {
  const { FLASH_FLARE, FLASH_ACTIVE, FLASH_DECAY } = FIREFLY_CONFIG
  if (phase < FLASH_FLARE) {
    return Math.max(0, Math.sin((phase / FLASH_FLARE) * (Math.PI / 2))) ** 1.3
  }
  if (phase < FLASH_ACTIVE) {
    const t = (phase - FLASH_FLARE) / (FLASH_ACTIVE - FLASH_FLARE)
    return (Math.exp(-FLASH_DECAY * t) - DECAY_FLOOR) / DECAY_SCALE
  }
  return 0
}

// flashDepth is how far a firefly dims between flashes: 1 is all the way, 0 not at all
const alphaAt = (phase, flashDepth = 1) => {
  const { MIN_ALPHA, MAX_ALPHA } = FIREFLY_CONFIG
  return MAX_ALPHA - (MAX_ALPHA - MIN_ALPHA) * (1 - flashBrightness(phase)) * flashDepth
}

/**
 * Creates a firefly with randomized position, depth, size, drift and flash timing.
 * @param {number} width - World width
 * @param {number} height - World height
 * @param {{min: number, max: number}} sizeRange - Radius range
 * @param {string} color - Hex color code
 */
export const createFirefly = (width, height, sizeRange, color) => {
  const phase = Math.random()
  const { DEPTH_RANGE, HUE_VARIATION } = FIREFLY_CONFIG

  return {
    x: randomBetween(0, width),
    y: randomBetween(0, height),
    depth: randomBetween(...DEPTH_RANGE),
    r: randomRadius(sizeRange),
    hueShift: randomBetween(-HUE_VARIATION, HUE_VARIATION),

    // Drift. The direction wanders, the speed stays the same.
    dx: randomBetween(...FIREFLY_CONFIG.SPEED_RANGE_X),
    dy: randomBetween(...FIREFLY_CONFIG.SPEED_RANGE_Y),
    turn: 0, // Current turn per frame, in radians

    // Flash cycle. Each firefly has its own rhythm.
    phase,
    period: randomBetween(...FIREFLY_CONFIG.FLASH_PERIOD),
    alpha: alphaAt(phase),

    // Short afterglow trail of recent positions
    trail: [],
    trailClock: 0,

    // Scatter velocity, decays to 0
    vx: 0,
    vy: 0,
    repelled: false,
    repelStartX: 0,
    repelStartY: 0,

    color,
  }
}

/**
 * Pushes every firefly within the interaction radius away from a point.
 * In Sync mode, also triggers an outward flash wave so the swarm re-synchronizes organically.
 * @param {Array} fireflies
 * @param {number} x
 * @param {number} y
 * @param {{ripple?: boolean}} [options]
 */
export const repelFireflies = (fireflies, x, y, options = {}) => {
  const speed = FIREFLY_CONFIG.REPEL_FORCE * FIREFLY_CONFIG.REPEL_MULTIPLIER
  const radius = options.ripple ? FIREFLY_CONFIG.SYNC_RADIUS : FIREFLY_CONFIG.INTERACTION_RADIUS

  for (const f of fireflies) {
    const dx = f.x - x
    const dy = f.y - y
    const dist = Math.hypot(dx, dy)
    if (dist >= radius) continue

    if (dist < FIREFLY_CONFIG.INTERACTION_RADIUS) {
      // A point dead on the firefly gives no direction, so pick a random one
      const angle = dist > 0 ? Math.atan2(dy, dx) : randomBetween(0, TWO_PI)
      f.vx = Math.cos(angle) * speed
      f.vy = Math.sin(angle) * speed

      f.repelled = true
      f.repelStartX = f.x
      f.repelStartY = f.y
    }

    if (options.ripple) {
      // Inner fireflies ignite immediately; outer ones lag slightly to form a travelling ring
      const lag = (dist / radius) * 0.24
      f.phase = wrapPhase(PEAK_PHASE - lag)
    }
  }
}

const flash = (f, flashDepth, dt) => {
  f.phase = wrapPhase(f.phase + dt / f.period)
  f.alpha = alphaAt(f.phase, flashDepth)
}

// Kuramoto-style pulse coupling: glowing neighbors gently nudge nearby fireflies' clocks
// so independent flashers gradually self-organize into meadow-wide waves and choruses.
const coupleFlashes = (fireflies, pointer, dt) => {
  const { SYNC_RADIUS, SYNC_STRENGTH, SYNC_POINTER_PULL, INTERACTION_RADIUS } = FIREFLY_CONFIG
  const radiusSq = SYNC_RADIUS * SYNC_RADIUS
  const n = fireflies.length
  const nudges = new Float64Array(n)

  for (let i = 0; i < n; i++) {
    const f = fireflies[i]
    let sum = 0
    let weightSum = 0

    for (let j = 0; j < n; j++) {
      if (i === j) continue
      const other = fireflies[j]
      const dx = other.x - f.x
      const dy = other.y - f.y
      const distSq = dx * dx + dy * dy
      if (distSq >= radiusSq) continue

      const proximity = 1 - Math.sqrt(distSq) / SYNC_RADIUS
      // Brightly glowing neighbors exert stronger visual influence
      const glow = 0.2 + 0.8 * other.alpha
      const weight = proximity * glow
      sum += weight * Math.sin(TWO_PI * (other.phase - f.phase))
      weightSum += weight
    }

    if (weightSum > 0) {
      nudges[i] = (sum / weightSum) * SYNC_STRENGTH * dt
    }

    // Holding the pointer acts like a soft lantern, gently coaxing nearby fireflies to answer
    if (pointer.x !== null && !f.repelled) {
      const dist = Math.hypot(pointer.x - f.x, pointer.y - f.y)
      if (dist < INTERACTION_RADIUS) {
        const pull = (1 - dist / INTERACTION_RADIUS) * SYNC_POINTER_PULL * dt
        nudges[i] += Math.sin(TWO_PI * (PEAK_PHASE - f.phase)) * pull
      }
    }
  }

  for (let i = 0; i < n; i++) {
    if (nudges[i]) fireflies[i].phase = wrapPhase(fireflies[i].phase + nudges[i])
  }
}

// Turns the drift direction smoothly, so paths curve instead of running straight.
// The turn rate changes at random but is always pulled back towards zero.
const wander = (f, dt) => {
  const { WANDER_TURN, WANDER_FRAMES } = FIREFLY_CONFIG
  const keep = Math.exp(-dt / WANDER_FRAMES)
  const noise = randomBetween(-1, 1) * Math.sqrt(3 * (1 - keep * keep))
  f.turn = f.turn * keep + WANDER_TURN * noise

  const angle = f.turn * dt
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const { dx, dy } = f
  f.dx = dx * cos - dy * sin
  f.dy = dx * sin + dy * cos
}

const applyScatter = (f, dt) => {
  if (Math.hypot(f.vx, f.vy) <= 0.1) {
    f.repelled = false
    return
  }

  // Friction: glide further while repelled (0.95), stop quickly otherwise (0.9)
  const decay = f.repelled ? 0.95 : 0.9
  const remaining = decay ** dt

  // Distance covered while slowing down over dt (exactly 1x velocity when dt = 1)
  const travel = (1 - remaining) / (1 - decay)
  f.x += f.vx * travel
  f.y += f.vy * travel
  f.vx *= remaining
  f.vy *= remaining

  const traveled = Math.hypot(f.x - f.repelStartX, f.y - f.repelStartY)
  if (traveled > FIREFLY_CONFIG.INTERACTION_RADIUS + f.r) f.repelled = false
}

const attract = (f, pointer, dt) => {
  if (f.repelled || pointer.x === null) return

  const dx = pointer.x - f.x
  const dy = pointer.y - f.y
  if (Math.hypot(dx, dy) >= FIREFLY_CONFIG.INTERACTION_RADIUS) return

  const strength = 1 - (1 - FIREFLY_CONFIG.ATTRACTION_STRENGTH) ** dt
  f.x += dx * strength
  f.y += dy * strength
}

const recordTrail = (f, dt) => {
  f.trailClock += dt
  if (f.trailClock < FIREFLY_CONFIG.TRAIL_STEP_FRAMES) return
  f.trailClock %= FIREFLY_CONFIG.TRAIL_STEP_FRAMES

  f.trail.push({ x: f.x, y: f.y, alpha: f.alpha })
  if (f.trail.length > FIREFLY_CONFIG.TRAIL_LENGTH) {
    f.trail.shift()
  }
}

// Bounce off the left and right edges, wrap around top and bottom
const keepInside = (f, width, height) => {
  if (f.x < 0) {
    f.x = 0
    f.dx = Math.abs(f.dx)
    f.vx = Math.abs(f.vx)
  } else if (f.x > width) {
    f.x = width
    f.dx = -Math.abs(f.dx)
    f.vx = -Math.abs(f.vx)
  }
  if (f.y < 0) {
    f.y = height
    f.trail.length = 0
  } else if (f.y > height) {
    f.y = 0
    f.trail.length = 0
  }
}

/**
 * Advances every firefly by one step.
 * @param {Array} fireflies
 * @param {Object} world
 * @param {number} world.width
 * @param {number} world.height
 * @param {number} world.speed - Drift speed multiplier
 * @param {number} [world.flashDepth] - How far fireflies dim between flashes, 0 to 1
 * @param {boolean} [world.sync] - Whether nearby fireflies couple their flash phases
 * @param {{x: ?number, y: ?number}} world.pointer - Attraction point, null when absent
 * @param {number} dt - Elapsed time in 60fps frames (1 = 1/60s)
 */
export const updateFireflies = (fireflies, world, dt) => {
  const { width, height, speed, flashDepth, sync, pointer } = world

  if (sync) coupleFlashes(fireflies, pointer, dt)

  for (const f of fireflies) {
    flash(f, flashDepth, dt)
    applyScatter(f, dt)
    attract(f, pointer, dt)
    // Closer fireflies move slightly faster for natural meadow parallax
    const parallax = 0.55 + 0.6 * f.depth
    wander(f, dt * speed) // Scaled by speed so faster fireflies follow the same curves
    f.x += f.dx * speed * parallax * dt
    // Real male fireflies rise gently while flashing (a soft upward "J-swoop")
    const lift = -FIREFLY_CONFIG.FLASH_LIFT * f.alpha * f.depth
    f.y += (f.dy * parallax + lift) * speed * dt
    keepInside(f, width, height)
    recordTrail(f, dt)
  }
}
