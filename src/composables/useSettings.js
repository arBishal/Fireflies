import { reactive, watch } from 'vue'
import {
  BACKDROPS,
  COLOR_OPTIONS,
  DEFAULT_COLOR,
  FIREFLY_COUNT_LEVELS,
  MODES,
  SIZE_LEVELS,
  SOUNDS,
  SPEED_LEVELS,
} from '../constants/constants.js'
import { readStored, writeStored } from '../utils/storage.js'

const STORAGE_KEY = 'fireflies:settings'

const DEFAULTS = {
  mode: MODES.DRIFT,
  backdrop: BACKDROPS.MEADOW,
  countLevel: 1,
  speedLevel: 1,
  sizeLevel: 1,
  color: DEFAULT_COLOR,
  sound: SOUNDS.OFF,
}

const isIndexOf = (levels) => (v) => Number.isInteger(v) && v >= 0 && v < levels.length

const VALIDATORS = {
  mode: (v) => Object.values(MODES).includes(v),
  backdrop: (v) => Object.values(BACKDROPS).includes(v),
  countLevel: isIndexOf(FIREFLY_COUNT_LEVELS),
  speedLevel: isIndexOf(SPEED_LEVELS),
  sizeLevel: isIndexOf(SIZE_LEVELS),
  color: (v) => COLOR_OPTIONS.some((option) => option.value === v),
  sound: (v) => Object.values(SOUNDS).includes(v),
}

/**
 * The user's settings, remembered between visits.
 * Stored values that are missing or no longer valid fall back to the defaults.
 */
export function useSettings() {
  const raw = readStored(STORAGE_KEY)
  const stored = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const settings = reactive({ ...DEFAULTS })

  for (const [key, isValid] of Object.entries(VALIDATORS)) {
    if (isValid(stored[key])) settings[key] = stored[key]
  }

  watch(settings, () => writeStored(STORAGE_KEY, settings))

  return settings
}
