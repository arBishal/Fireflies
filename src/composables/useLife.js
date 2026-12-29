import { watch } from 'vue'
import {
  BREAKPOINTS,
  LIFE_CONFIG,
  LIFE_DENSITY_LEVELS,
  SIZE_LEVELS,
} from '../constants/constants.js'
import { copyLife, createLife, releaseTraveller, seedLife, updateLife } from '../simulation/life.js'
import { randomBetween } from '../utils/random.js'

/**
 * Manages the Game of Life board and its reactions to settings and window size.
 * @param {Object} props - Component props (countLevel, sizeLevel, selectedColors)
 * @param {Ref<number>} width - Reactive canvas width
 * @param {Ref<number>} height - Reactive canvas height
 */
export function useLife(props, width, height) {
  let life = null // Deliberately not reactive, and only created once it is needed

  const updateColors = () => {
    const colors = props.selectedColors
    life?.cells.forEach((cell, i) => (cell.color = colors[i % colors.length]))
  }

  const updateSizes = () => {
    // Stay near the middle of the range: shapes are hard to read when sizes vary a lot
    const { min, max } = SIZE_LEVELS[props.sizeLevel]
    const inset = (max - min) / 4
    life?.cells.forEach((cell) => (cell.r = randomBetween(min + inset, max - inset)))
  }

  const build = () => {
    const isSmall = width.value < BREAKPOINTS.SM
    const cellSize = isSmall ? LIFE_CONFIG.CELL_SIZE_SMALL : LIFE_CONFIG.CELL_SIZE
    const previous = life
    life = createLife(width.value, height.value, cellSize)
    if (previous) copyLife(previous, life)
    updateColors()
    updateSizes()
  }

  /** Starts a new board. The old one fades out as the new one fades in. */
  const restart = () => {
    if (!life) build()
    seedLife(life, LIFE_DENSITY_LEVELS[props.countLevel])
  }

  watch([width, height], () => life && build())
  watch(
    () => props.countLevel,
    () => life && restart(),
  )
  watch(() => props.sizeLevel, updateSizes)
  watch(() => props.selectedColors, updateColors, { deep: true })

  return {
    restart,
    update: (world, dt) => updateLife(life, world, dt),
    release: (x, y) => releaseTraveller(life, x, y),
    getCells: () => life?.cells ?? [],
  }
}
