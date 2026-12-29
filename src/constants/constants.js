// Value mappings for each preset level
export const FIREFLY_COUNT_LEVELS = [40, 80, 120]
export const SPEED_LEVELS = [0.5, 1, 2]
export const SIZE_LEVELS = [
  { min: 1, max: 3 },
  { min: 2, max: 6 },
  { min: 5, max: 8 },
]

// Color palette options
export const COLOR_OPTIONS = [
  { name: 'Yellow', value: '#e0ff14' },
  { name: 'Green', value: '#90ff74' },
  { name: 'Blue', value: '#94c8fc' },
]

export const DEFAULT_COLOR = COLOR_OPTIONS[0].value

// Breakpoints
export const BREAKPOINTS = {
  SM: 640,
  MD: 768,
}

// Logic Constants
export const FIREFLY_CONFIG = {
  MIN_ALPHA: 0, // Fireflies vanish for a moment between flashes
  MAX_ALPHA: 1,

  // Flash cycle: flare up, then fade away
  FLASH_PERIOD: [200, 300], // Frames at 60fps, so 3.3 to 5 seconds
  FLASH_FLARE: 0.35, // Share of the cycle spent brightening. The rest is fading.

  REDUCED_FLASH_DEPTH: 0.4, // How far fireflies dim for people who prefer reduced motion

  // Wandering: how far paths curve, and how long a curve lasts
  WANDER_TURN: 0.005, // Typical turn per frame, in radians
  WANDER_FRAMES: 120,

  SPEED_RANGE_X: [-0.5, 0.5],
  SPEED_RANGE_Y: [-0.5, 0.5],
  INTERACTION_RADIUS: 160,
  REPEL_FORCE: 3,
  REPEL_MULTIPLIER: 2,
  ATTRACTION_STRENGTH: 0.01,
}
