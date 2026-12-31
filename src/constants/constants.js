// Value mappings for each preset level
export const FIREFLY_COUNT_LEVELS = [40, 80, 120]
export const SPEED_LEVELS = [0.5, 1, 2]
export const SIZE_LEVELS = [
  { min: 1, max: 3 },
  { min: 2, max: 6 },
  { min: 5, max: 8 },
]

// In Life, population sets how many shapes a board starts with: one per this many cells
export const LIFE_DENSITY_LEVELS = [260, 160, 100]

export const MODES = {
  DRIFT: 'drift', // Fireflies fly freely, each flashing on its own clock
  SYNC: 'sync', // Nearby fireflies gently nudge each other's flashes into waves
  LIFE: 'life', // Conway's Game of Life
}

export const BACKDROPS = {
  NIGHT: 'night', // Pure black night
  MEADOW: 'meadow', // Subtle twilight sky, distant treeline, and meadow grass
}

export const SOUNDS = {
  OFF: 'off',
  FIELD: 'field',
  POND: 'pond',
}

// Both are public domain (CC0). To remove one, delete it here, above and in SoundPanel.
export const SOUND_FILES = {
  [SOUNDS.FIELD]: '/sounds/field.mp3', // By sengjinn: https://freesound.org/s/175020
  [SOUNDS.POND]: '/sounds/pond.mp3', // By parret: https://freesound.org/s/481883
}

export const SOUND_CONFIG = {
  VOLUME: 5, // The recordings are very quiet, so this raises them
  FADE_SECONDS: 2,
  BLEND_SECONDS: 4, // Overlap that hides the point where a recording loops
}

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

  // Flash cycle: quick bioluminescent flare, long afterglow, then a dark pause
  FLASH_PERIOD: [220, 320], // Frames at 60fps, so 3.7 to 5.3 seconds
  FLASH_FLARE: 0.2, // Share of the cycle spent brightening
  FLASH_ACTIVE: 0.74, // Share of the cycle before resting dark until the next pulse
  FLASH_DECAY: 4.0, // Exponential tail steepness for the luciferin afterglow
  FLASH_LIFT: 0.14, // Gentle upward courtship swoop while glowing

  // Depth layers: distant fireflies appear smaller, slower, and dimmer
  DEPTH_RANGE: [0.25, 1],
  HUE_VARIATION: 8, // Subtle natural tint spread (degrees) around the chosen color

  // Motion afterglow trail (disabled under reduced motion)
  TRAIL_LENGTH: 5,
  TRAIL_STEP_FRAMES: 2, // Frames between trail samples

  // Synchronous mode: Kuramoto-style pulse coupling across nearby neighbors
  SYNC_RADIUS: 260,
  SYNC_STRENGTH: 0.0045, // Gentle phase nudge per frame toward glowing neighbors
  SYNC_POINTER_PULL: 0.006, // Soft phase nudge toward peak glow near the pointer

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

export const MODE_FADE_FRAMES = 90 // How long one mode takes to fade into the other

export const LIFE_CONFIG = {
  CELL_SIZE: 32,
  CELL_SIZE_SMALL: 24, // Below the sm breakpoint
  MARGIN: 2, // Extra cells beyond each edge of the screen

  GENERATION_FRAMES: 72, // 1.2 seconds
  FADE_FRAMES: 22, // How gradually fireflies light up and go dark
  REDUCED_SPEED: 0.5, // Pace for people who prefer reduced motion

  // Loosens the grid so it doesn't look mechanical, in CSS pixels
  JITTER: 6,
  SWAY: 4.5,
  SWAY_SPEED: [0.012, 0.022], // Radians per frame

  LEAN: 0.35, // How far fireflies lean towards the pointer
  LEAN_FRAMES: 25,

  // The shapes a board starts with. The rest pulse in place.
  MIN_SHAPES: 3,
  TRAVELLER_SHARE: 0.55,
  SPACESHIP_CHANCE: 0.25, // Of a traveller being a spaceship. The rest are gliders.
  SPROUT_SHARE: 0.2,

  // Every so many generations, a quiet board gets a new traveller
  CHECK_EVERY: 15,
  QUIET_SHARE: 0.06, // Quiet means fewer lit cells than this
}
