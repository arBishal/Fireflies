import { FIREFLY_CONFIG } from '../constants/constants.js'

// Plain simulation logic: no Vue, no canvas. Times (dt) are in 60fps frames.

const randomBetween = (min, max) => Math.random() * (max - min) + min

/**
 * Picks a random radius within a size level.
 * @param {{min: number, max: number}} sizeRange
 */
export const randomRadius = (sizeRange) => randomBetween(sizeRange.min, sizeRange.max)

/**
 * Creates a firefly with randomized position, size, drift and brightness.
 * @param {number} width - World width
 * @param {number} height - World height
 * @param {{min: number, max: number}} sizeRange - Radius range
 * @param {string} color - Hex color code
 */
export const createFirefly = (width, height, sizeRange, color) => ({
  x: randomBetween(0, width),
  y: randomBetween(0, height),
  r: randomRadius(sizeRange),

  // Constant drift
  dx: randomBetween(...FIREFLY_CONFIG.SPEED_RANGE_X),
  dy: randomBetween(...FIREFLY_CONFIG.SPEED_RANGE_Y),

  // Brightness and pulse direction
  alpha: randomBetween(FIREFLY_CONFIG.MIN_ALPHA, FIREFLY_CONFIG.MAX_ALPHA),
  pulseDir: Math.random() > 0.5 ? 1 : -1,

  // Scatter velocity, decays to 0
  vx: 0,
  vy: 0,
  repelled: false,
  repelStartX: 0,
  repelStartY: 0,

  color,
})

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

const pulse = (f, dt) => {
  f.alpha += f.pulseDir * FIREFLY_CONFIG.PULSE_SPEED * dt
  if (f.alpha >= FIREFLY_CONFIG.MAX_ALPHA) {
    f.alpha = FIREFLY_CONFIG.MAX_ALPHA
    f.pulseDir = -1
  } else if (f.alpha <= FIREFLY_CONFIG.MIN_ALPHA) {
    f.alpha = FIREFLY_CONFIG.MIN_ALPHA
    f.pulseDir = 1
  }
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
 * @param {{x: ?number, y: ?number}} world.pointer - Attraction point, null when absent
 * @param {number} dt - Elapsed time in 60fps frames (1 = 1/60s)
 */
export const updateFireflies = (fireflies, { width, height, speed, pointer }, dt) => {
  for (const f of fireflies) {
    pulse(f, dt)
    applyScatter(f, dt)
    attract(f, pointer, dt)
    f.x += f.dx * speed * dt
    f.y += f.dy * speed * dt
    keepInside(f, width, height)
  }
}
