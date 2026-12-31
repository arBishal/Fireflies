<script setup>
import { onMounted, onBeforeUnmount, watch } from 'vue'
import {
  BACKDROPS,
  DEFAULT_COLOR,
  FIREFLY_CONFIG,
  FIREFLY_COUNT_LEVELS,
  LIFE_CONFIG,
  MODE_FADE_FRAMES,
  MODES,
  SIZE_LEVELS,
  SPEED_LEVELS,
} from '../constants/constants.js'
import { useCanvas } from '../composables/useCanvas.js'
import { useFireflies } from '../composables/useFireflies.js'
import { useLife } from '../composables/useLife.js'
import { usePointer } from '../composables/usePointer.js'
import { repelFireflies, updateFireflies } from '../simulation/firefly.js'
import { drawMeadowBackdrop, drawMeadowForeground } from '../rendering/drawBackdrop.js'
import { drawFireflies } from '../rendering/drawFireflies.js'
import { prefersReducedMotion } from '../utils/media.js'

const props = defineProps({
  mode: {
    type: String,
    default: MODES.DRIFT,
    validator: (v) => Object.values(MODES).includes(v),
  },
  backdrop: {
    type: String,
    default: BACKDROPS.MEADOW,
    validator: (v) => Object.values(BACKDROPS).includes(v),
  },
  speedLevel: {
    type: Number,
    default: 1,
    validator: (v) => v >= 0 && v < SPEED_LEVELS.length,
  },
  countLevel: {
    type: Number,
    default: 1,
    validator: (v) => v >= 0 && v < FIREFLY_COUNT_LEVELS.length,
  },
  sizeLevel: {
    type: Number,
    default: 1,
    validator: (v) => v >= 0 && v < SIZE_LEVELS.length,
  },
  selectedColors: {
    type: Array,
    default: () => [DEFAULT_COLOR],
    validator: (v) => v.length > 0 && v.every((c) => /^#[0-9A-F]{6}$/i.test(c)),
  },
})

const emit = defineEmits(['interact'])

const { canvas, width, height, pixelRatio } = useCanvas()
const { fireflies, updatePopulation } = useFireflies(props, width, height)
const life = useLife(props, width, height)
const { pointer, clearPointer, handleTouch, handleTouchEnd, handleClick } = usePointer((x, y) => {
  if (props.mode === MODES.LIFE) life.release(x, y)
  else repelFireflies(fireflies, x, y, { ripple: props.mode === MODES.SYNC })
  emit('interact')
})

const FRAME_MS = 1000 / 60 // Speeds are tuned in 60fps frames
const MAX_FRAME_STEP = 3 // Avoids a jump after returning to a background tab
const GRASS_DEPTH_SPLIT = 0.55 // Distant fireflies glow behind the grass; closer ones weave in front

let animationFrameId
let lastFrameTime = null

// How much of Life is showing: 0 is all free-flying (Drift/Sync), 1 is all Life
let lifeShare = props.mode === MODES.LIFE ? 1 : 0
let meadowShare = props.backdrop === BACKDROPS.MEADOW ? 1 : 0

const startLife = () => {
  if (props.mode === MODES.LIFE) life.restart()
}
watch(() => props.mode, startLife)

const flashDepth = prefersReducedMotion ? FIREFLY_CONFIG.REDUCED_FLASH_DEPTH : 1
const showTrails = !prefersReducedMotion

/**
 * The Main Animation Loop.
 * Runs at the display's refresh rate using requestAnimationFrame.
 * @param {number} now - Frame timestamp in milliseconds
 */
const animate = (now) => {
  const ctx = canvas.value?.getContext('2d')
  if (!ctx) return

  // Measure elapsed time in 60fps frames so speed doesn't depend on the display
  const dt = lastFrameTime === null ? 1 : Math.min((now - lastFrameTime) / FRAME_MS, MAX_FRAME_STEP)
  lastFrameTime = now

  const target = props.mode === MODES.LIFE ? 1 : 0
  const fade = dt / MODE_FADE_FRAMES
  lifeShare += Math.min(Math.max(target - lifeShare, -fade), fade)

  const meadowTarget = props.backdrop === BACKDROPS.MEADOW ? 1 : 0
  meadowShare += Math.min(Math.max(meadowTarget - meadowShare, -fade), fade)

  const speed = SPEED_LEVELS[props.speedLevel]
  const world = {
    width: width.value,
    height: height.value,
    speed,
    flashDepth,
    sync: props.mode === MODES.SYNC,
    pointer,
  }

  ctx.clearRect(0, 0, width.value, height.value)
  if (meadowShare > 0) {
    drawMeadowBackdrop(ctx, width.value, height.value, pixelRatio.value, meadowShare)
  }

  if (lifeShare < 1) {
    updateFireflies(fireflies, world, dt)
    if (meadowShare > 0) {
      drawFireflies(ctx, fireflies, pixelRatio.value, 1 - lifeShare, {
        showTrails,
        maxDepth: GRASS_DEPTH_SPLIT,
      })
    }
  }

  if (meadowShare > 0) {
    drawMeadowForeground(ctx, width.value, height.value, pixelRatio.value, meadowShare)
  }

  if (lifeShare < 1) {
    drawFireflies(
      ctx,
      fireflies,
      pixelRatio.value,
      1 - lifeShare,
      meadowShare > 0 ? { showTrails, minDepth: GRASS_DEPTH_SPLIT } : { showTrails },
    )
  }

  if (lifeShare > 0) {
    const pace = prefersReducedMotion ? speed * LIFE_CONFIG.REDUCED_SPEED : speed
    life.update({ speed: pace, pointer }, dt)
    drawFireflies(ctx, life.getCells(), pixelRatio.value, lifeShare)
  }

  animationFrameId = requestAnimationFrame(animate)
}

onMounted(() => {
  updatePopulation()
  startLife()
  animationFrameId = requestAnimationFrame(animate)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(animationFrameId)
})
</script>

<template>
  <canvas
    ref="canvas"
    class="fixed inset-0 pointer-events-auto touch-pinch-zoom bg-black"
    @click="handleClick"
    @touchstart.passive="handleTouch"
    @touchmove.passive="handleTouch"
    @touchend="handleTouchEnd"
    @touchcancel="clearPointer"
  ></canvas>
</template>
