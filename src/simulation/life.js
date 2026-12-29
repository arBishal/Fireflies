import { FIREFLY_CONFIG, LIFE_CONFIG } from '../constants/constants.js'
import { randomBetween } from '../utils/random.js'

// Conway's Game of Life on a hidden grid, with one firefly per cell. A dead firefly goes
// dark but stays where it is. No Vue, no canvas. Times (dt) are in 60fps frames.

const shape = (...rows) =>
  rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === 'O' ? [[x, y]] : [])))

const GLIDER = shape('.O.', '..O', 'OOO') // Travels diagonally
const SPACESHIP = shape('.O..O', 'O....', 'O...O', 'OOOO.') // Travels straight
const BLINKER = shape('OOO') // Pulses in place
const TOAD = shape('.OOO', 'OOO.') // Pulses in place
const SPROUT = shape('.OO', 'OO.', '.O.') // The R-pentomino: grows for a long time

const randomInt = (max) => Math.floor(Math.random() * max)
const coinFlip = () => Math.random() < 0.5
const wrap = (i, length) => ((i % length) + length) % length

const cellAt = (life, col, row) =>
  life.cells[wrap(row, life.rows) * life.cols + wrap(col, life.cols)]

const createCell = (col, row, cellSize) => {
  const { MARGIN, JITTER } = LIFE_CONFIG
  return {
    // Where the firefly belongs, and where it is now
    homeX: (col - MARGIN + 0.5) * cellSize + randomBetween(-JITTER, JITTER),
    homeY: (row - MARGIN + 0.5) * cellSize + randomBetween(-JITTER, JITTER),
    x: 0,
    y: 0,
    leanX: 0, // Towards the pointer
    leanY: 0,

    // Swaying, each at its own pace
    swayX: randomBetween(0, Math.PI * 2),
    swayY: randomBetween(0, Math.PI * 2),
    swaySpeed: randomBetween(...LIFE_CONFIG.SWAY_SPEED),

    lit: false,
    wasLit: false, // One generation ago
    alpha: 0, // Eases towards lit
    r: 0, // Size and color are set by the caller
    color: null,
  }
}

/**
 * Creates a dark board that covers the screen. The edges wrap around.
 * @param {number} width - World width
 * @param {number} height - World height
 * @param {number} cellSize - In CSS pixels
 */
export const createLife = (width, height, cellSize) => {
  const cols = Math.ceil(width / cellSize) + LIFE_CONFIG.MARGIN * 2
  const rows = Math.ceil(height / cellSize) + LIFE_CONFIG.MARGIN * 2
  const cells = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) cells.push(createCell(col, row, cellSize))
  }
  return { cells, cols, rows, cellSize, generation: 0, clock: 0, time: 0 }
}

/**
 * Carries living cells over to a board of another size, such as after a window resize.
 */
export const copyLife = (from, to) => {
  for (let row = 0; row < Math.min(from.rows, to.rows); row++) {
    for (let col = 0; col < Math.min(from.cols, to.cols); col++) {
      const cell = cellAt(from, col, row)
      const { lit, wasLit, alpha } = cell
      // At the same cell size, keep the very same firefly so nothing jumps
      if (from.cellSize === to.cellSize) to.cells[row * to.cols + col] = cell
      else Object.assign(cellAt(to, col, row), { lit, wasLit, alpha })
    }
  }
  to.generation = from.generation
  to.clock = from.clock
  to.time = from.time
}

// Lights a shape around a cell, facing a random way
const place = (life, shapeCells, col, row) => {
  const cells = coinFlip() ? shapeCells.map(([x, y]) => [y, x]) : shapeCells
  const flipX = coinFlip()
  const flipY = coinFlip()
  const maxX = Math.max(...cells.map(([x]) => x))
  const maxY = Math.max(...cells.map(([, y]) => y))
  const left = col - Math.floor(maxX / 2)
  const top = row - Math.floor(maxY / 2)
  for (const [x, y] of cells) {
    cellAt(life, left + (flipX ? maxX - x : x), top + (flipY ? maxY - y : y)).lit = true
  }
}

const randomTraveller = () => (Math.random() < LIFE_CONFIG.SPACESHIP_CHANCE ? SPACESHIP : GLIDER)

const randomShape = () => {
  const { TRAVELLER_SHARE, SPROUT_SHARE } = LIFE_CONFIG
  const pick = Math.random()
  if (pick < TRAVELLER_SHARE) return randomTraveller()
  if (pick < TRAVELLER_SHARE + SPROUT_SHARE) return SPROUT
  return coinFlip() ? BLINKER : TOAD
}

/**
 * Starts over with a few small shapes and dark space between them.
 * @param {Object} life
 * @param {number} cellsPerShape - Lower is more crowded
 */
export const seedLife = (life, cellsPerShape) => {
  const { cells, cols, rows } = life
  for (const cell of cells) {
    cell.lit = false
    cell.wasLit = false
  }

  const spots = []
  const distance = (a, b) => {
    const x = Math.abs(a[0] - b[0])
    const y = Math.abs(a[1] - b[1])
    return Math.hypot(Math.min(x, cols - x), Math.min(y, rows - y)) // Edges wrap
  }
  const space = (spot) => Math.min(...spots.map((other) => distance(spot, other)))

  const count = Math.max(Math.round(cells.length / cellsPerShape), LIFE_CONFIG.MIN_SHAPES)
  for (let i = 0; i < count; i++) {
    // Of several random spots, take the one furthest from other shapes
    const candidates = Array.from({ length: 12 }, () => [randomInt(cols), randomInt(rows)])
    const spot = candidates.reduce((best, next) => (space(next) > space(best) ? next : best))
    spots.push(spot)
    place(life, i === 0 ? randomTraveller() : randomShape(), ...spot) // Always at least one traveller
  }

  life.generation = 0
  life.clock = 0
}

/**
 * Releases a glider or spaceship at a point on the screen.
 */
export const releaseTraveller = (life, x, y) => {
  const toCell = (v) => Math.floor(v / life.cellSize) + LIFE_CONFIG.MARGIN
  place(life, randomTraveller(), toCell(x), toCell(y))
}

const countLitNeighbors = (life, col, row) => {
  let count = 0
  for (let y = -1; y <= 1; y++) {
    for (let x = -1; x <= 1; x++) {
      if ((x || y) && cellAt(life, col + x, row + y).lit) count++
    }
  }
  return count
}

/**
 * Advances the board by one generation, using Conway's rules.
 */
export const stepLife = (life) => {
  const { cells, cols } = life
  const next = cells.map((cell, i) => {
    const neighbors = countLitNeighbors(life, i % cols, Math.floor(i / cols))
    return neighbors === 3 || (cell.lit && neighbors === 2)
  })

  let litCount = 0
  let isStuck = true // Frozen, or only blinking between two states
  cells.forEach((cell, i) => {
    if (next[i] !== cell.wasLit) isStuck = false
    if (next[i]) litCount++
    cell.wasLit = cell.lit
    cell.lit = next[i]
  })

  // Left alone, a board slowly settles down, so send in a traveller when it gets quiet
  life.generation++
  const isQuiet = litCount < cells.length * LIFE_CONFIG.QUIET_SHARE
  if (life.generation % LIFE_CONFIG.CHECK_EVERY === 0 && (isQuiet || isStuck)) {
    place(life, randomTraveller(), randomInt(cols), randomInt(life.rows))
  }
}

const lean = (cell, pointer, dt) => {
  const { INTERACTION_RADIUS } = FIREFLY_CONFIG
  let targetX = 0
  let targetY = 0
  if (pointer.x !== null) {
    const dx = pointer.x - cell.homeX
    const dy = pointer.y - cell.homeY
    const dist = Math.hypot(dx, dy)
    if (dist < INTERACTION_RADIUS) {
      const pull = LIFE_CONFIG.LEAN * (1 - dist / INTERACTION_RADIUS)
      targetX = dx * pull
      targetY = dy * pull
    }
  }
  const strength = 1 - Math.exp(-dt / LIFE_CONFIG.LEAN_FRAMES)
  cell.leanX += (targetX - cell.leanX) * strength
  cell.leanY += (targetY - cell.leanY) * strength
}

// A slow, wide bend of the whole grid. Neighbors move together, so rows curve but shapes survive.
const moveCell = (cell, time) => {
  const { homeX, homeY, leanX, leanY, swayX, swayY, swaySpeed } = cell
  const { SWAY } = LIFE_CONFIG
  const bendX = Math.sin(homeY / 95 + time / 700) * 11 + Math.sin(homeX / 170 - time / 900) * 9
  const bendY = Math.sin(homeX / 110 - time / 800) * 11 + Math.sin(homeY / 150 + time / 1000) * 9
  cell.x = homeX + leanX + bendX + Math.sin(time * swaySpeed + swayX) * SWAY
  cell.y = homeY + leanY + bendY + Math.cos(time * swaySpeed * 0.8 + swayY) * SWAY
}

/**
 * Advances the board by one frame.
 * @param {Object} life
 * @param {Object} world
 * @param {number} world.speed - Multiplier for how fast generations pass
 * @param {{x: ?number, y: ?number}} world.pointer - Point to lean towards, null when absent
 * @param {number} dt - Elapsed time in 60fps frames (1 = 1/60s)
 */
export const updateLife = (life, { speed, pointer }, dt) => {
  const { GENERATION_FRAMES, FADE_FRAMES } = LIFE_CONFIG

  life.time += dt
  life.clock += dt * speed
  if (life.clock >= GENERATION_FRAMES) {
    life.clock -= GENERATION_FRAMES
    stepLife(life)
  }

  const fade = 1 - Math.exp((-dt * speed) / FADE_FRAMES)
  for (const cell of life.cells) {
    cell.alpha += ((cell.lit ? 1 : 0) - cell.alpha) * fade
    lean(cell, pointer, dt)
    moveCell(cell, life.time)
  }
}
