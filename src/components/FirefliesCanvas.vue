<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import {
  DEFAULT_COLOR,
  FIREFLY_CONFIG,
  FIREFLY_COUNT_LEVELS,
  SIZE_LEVELS,
  SPEED_LEVELS,
} from '../constants/constants.js'
import { useCanvas } from '../composables/useCanvas.js'
import { useFireflies } from '../composables/useFireflies.js'
import { usePointer } from '../composables/usePointer.js'
import { repelFireflies, updateFireflies } from '../simulation/firefly.js'
import { drawFireflies } from '../rendering/drawFireflies.js'
import { prefersReducedMotion } from '../utils/media.js'

const props = defineProps({
  speedLevel: { 
    type: Number, 
    default: 1,
    validator: (v) => v >= 0 && v < SPEED_LEVELS.length 
  },
  countLevel: { 
    type: Number, 
    default: 1,
    validator: (v) => v >= 0 && v < FIREFLY_COUNT_LEVELS.length
  },
  sizeLevel: { 
    type: Number, 
    default: 1,
    validator: (v) => v >= 0 && v < SIZE_LEVELS.length
  },
  selectedColors: { 
    type: Array, 
    default: () => [DEFAULT_COLOR],
    validator: (v) => v.length > 0 && v.every(c => /^#[0-9A-F]{6}$/i.test(c))
  },
})

const emit = defineEmits(['scatter'])

const { canvas, width, height, pixelRatio } = useCanvas()
const { fireflies, updatePopulation } = useFireflies(props, width, height)
const { pointer, clearPointer, handleTouch, handleTouchEnd, handleClick } = usePointer((x, y) => {
  repelFireflies(fireflies, x, y)
  emit('scatter')
})

const FRAME_MS = 1000 / 60 // Speeds are tuned in 60fps frames
const MAX_FRAME_STEP = 3 // Avoids a jump after returning to a background tab

let animationFrameId
let lastFrameTime = null

const flashDepth = prefersReducedMotion ? FIREFLY_CONFIG.REDUCED_FLASH_DEPTH : 1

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

  const world = {
    width: width.value,
    height: height.value,
    speed: SPEED_LEVELS[props.speedLevel],
    flashDepth,
    pointer,
  }
  updateFireflies(fireflies, world, dt)

  ctx.clearRect(0, 0, width.value, height.value)
  drawFireflies(ctx, fireflies, pixelRatio.value)

  animationFrameId = requestAnimationFrame(animate)
}

onMounted(() => {
  updatePopulation()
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
