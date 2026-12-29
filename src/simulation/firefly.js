import { FIREFLY_CONFIG } from '../constants/constants.js'

// Plain simulation logic: no Vue, no canvas. Times (dt) are in 60fps frames.

const randomBetween = (min, max) => Math.random() * (max - min) + min

/**
 * Picks a random radius within a size level.
 * @param {{min: number, max: number}} sizeRange
 */
export const randomRadius = (sizeRange) => randomBetween(sizeRange.min, sizeRange.max)

/**
 * Brightness at a point in the flash cycle: a soft flare, then a longer fade.
 * @param {number} phase - Position in the cycle, 0 to 1
 * @returns {number} 0 (dimmest) to 1 (brightest)
 */
export const flashBrightness = (phase) => {
  const flare = FIREFLY_CONFIG.FLASH_FLARE
  // Straight up and down, so fireflies linger neither at full brightness nor in the dark
  return phase < flare ? phase / flare : (1 - phase) / (1 - flare)
}

// flashDepth is how far a firefly dims between flashes: 1 is all the way, 0 not at all
const alphaAt = (phase, flashDepth = 1) => {
  const { MIN_ALPHA, MAX_ALPHA } = FIREFLY_CONFIG
  return MAX_ALPHA - (MAX_ALPHA - MIN_ALPHA) * (1 - flashBrightness(phase)) * flashDepth
}

/**
 * Creates a firefly with randomized position, size, drift and flash timing.
 * @param {number} width - World width
 * @param {number} height - World height
 * @param {{min: number, max: number}} sizeRange - Radius range
 * @param {string} color - Hex color code
 */
export const createFirefly = (width, height, sizeRange, color) => {
  const phase = Math.random()

  return {
    x: randomBetween(0, width),
    y: randomBetween(0, height),
    r: randomRadius(sizeRange),

    // Drift. The direction wanders, the speed stays the same.
    dx: randomBetween(...FIREFLY_CONFIG.SPEED_RANGE_X),
    dy: randomBetween(...FIREFLY_CONFIG.SPEED_RANGE_Y),
    turn: 0, // Current turn per frame, in radians

    // Flash cycle. Each firefly has its own rhythm.
    phase,
    period: randomBetween(...FIREFLY_CONFIG.FLASH_PERIOD),
    alpha: alphaAt(phase),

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
 * @param {Array} fireflies
 * @param {number} x
 * @param {number} y
 */
export const repelFireflies = (fireflies, x, y) => {
  const speed = FIREFLY_CONFIG.REPEL_FORCE * FIREFLY_CONFIG.REPEL_MULTIPLIER

  for (const f of fireflies) {
    const dx = f.x - x
    const dy = f.y - y
    const dist = Math.hypot(dx, dy)
    if (dist >= FIREFLY_CONFIG.INTERACTION_RADIUS) continue

    // A point dead on the firefly gives no direction, so pick a random one
    const angle = dist > 0 ? Math.atan2(dy, dx) : randomBetween(0, Math.PI * 2)
    f.vx = Math.cos(angle) * speed
    f.vy = Math.sin(angle) * speed

    f.repelled = true
    f.repelStartX = f.x
    f.repelStartY = f.y
  }
}

const flash = (f, flashDepth, dt) => {
  f.phase = (f.phase + dt / f.period) % 1
  f.alpha = alphaAt(f.phase, flashDepth)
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
  if (f.y < 0) f.y = height
  else if (f.y > height) f.y = 0
}

/**
 * Advances every firefly by one step.
 * @param {Array} fireflies
 * @param {Object} world
 * @param {number} world.width
 * @param {number} world.height
 * @param {number} world.speed - Drift speed multiplier
 * @param {number} [world.flashDepth] - How far fireflies dim between flashes, 0 to 1
 * @param {{x: ?number, y: ?number}} world.pointer - Attraction point, null when absent
 * @param {number} dt - Elapsed time in 60fps frames (1 = 1/60s)
 */
export const updateFireflies = (fireflies, world, dt) => {
  const { width, height, speed, flashDepth, pointer } = world

  for (const f of fireflies) {
    flash(f, flashDepth, dt)
    applyScatter(f, dt)
    attract(f, pointer, dt)
    wander(f, dt * speed) // Scaled by speed so faster fireflies follow the same curves
    f.x += f.dx * speed * dt
    f.y += f.dy * speed * dt
    keepInside(f, width, height)
  }
}
