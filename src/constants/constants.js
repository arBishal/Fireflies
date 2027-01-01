// Value mappings for each preset level
export const FIREFLY_COUNT_LEVELS = [70, 140, 210]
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
  LIFE: 'life', // Conway's Game of Life
}

export const BACKGROUNDS = {
  NONE: 'none', // Plain black
  SKY: 'sky', // A plain night sky
  MANGROVE: 'mangrove', // A forest modelled on the Sundarbans
  CANOPY: 'canopy', // Treetops, seen lying on the forest floor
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

// Drift has depth: 0 is the farthest firefly, 1 the nearest. Pairs are [farthest, nearest].
export const DEPTH_CONFIG = {
  // Where they are: far, middle and near. Shares add up to 1.
  BANDS: [
    { share: 0.4, range: [0, 0.3] },
    { share: 0.47, range: [0.3, 0.7] },
    { share: 0.13, range: [0.7, 1] },
  ],
  SIZE: [0.6, 1.3], // Of the smallest and largest size in the chosen level
  SPEED: [0.45, 1.5],
  LIGHT: [0.65, 1],

  TREES: [0.2, 0.45], // Where a forest's two nearest layers stand

  // Parallax: how far the nearest fireflies shift as the view moves, in CSS pixels
  LEAN: 60, // Towards the pointer
  LEAN_FRAMES: 40,
  SWAY: 14, // On its own
  SWAY_FRAMES: 1500, // 25 seconds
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
