<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import { SPEED_LEVELS, FIREFLY_COUNT_LEVELS, SIZE_LEVELS, DEFAULT_COLOR } from '../constants/constants.js'
import { useCanvas } from '../composables/useCanvas.js'
import { useFireflyPhysics } from '../composables/useFireflyPhysics.js'
import { useFireflies } from '../composables/useFireflies.js'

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

// Composables
const { canvas, width, height, pixelRatio } = useCanvas()
const { 
  mouse, 
  handlePointerMove, 
  handleTouchMove, 
  repelFireflies, 
  updateFirefly, 
  drawFirefly 
} = useFireflyPhysics()

// Pass props to useFireflies
const { fireflies, updateFireflies } = useFireflies(props, width, height)

// Lifecycle
let animationFrameId
let lastFrameTime = null
let lastTouchEnd = -Infinity

const FRAME_MS = 1000 / 60 // Speeds are tuned in 60fps frames
const MAX_FRAME_STEP = 3 // Avoids a jump after returning to a background tab
const SYNTHETIC_CLICK_MS = 500 // Browsers fire a click shortly after a tap

// --- Event Handlers ---

/**
 * Clears mouse position when the cursor leaves the window,
 * preventing fireflies from attracting to a stale position.
 */
const handleMouseLeave = () => {
  mouse.x = null
  mouse.y = null
}

/**
 * Handles click interactions to repel fireflies.
 * Guarded against synthetic click events fired by the browser after touch.
 */
const handleClick = (e) => {
  if (performance.now() - lastTouchEnd < SYNTHETIC_CLICK_MS) return
  repelFireflies(fireflies.value, e.clientX, e.clientY)
}

/**
 * Handles touch start interactions.
 * Only updates mouse position so the attraction logic takes effect.
 * @param {TouchEvent} e - Touch event
 */
const handleTouchStart = (e) => {
  const touch = e.touches[0]
  if (touch) {
    mouse.x = touch.clientX
    mouse.y = touch.clientY
  }
}

/**
 * Handles touch end interactions.
 * Repels fireflies from the last known touch position and clears the mouse.
 */
const handleTouchEnd = () => {
  if (mouse.x !== null && mouse.y !== null) {
    repelFireflies(fireflies.value, mouse.x, mouse.y)
  }
  handleMouseLeave()
  lastTouchEnd = performance.now()
}

/**
 * The Main Animation Loop.
 * Runs at the display's refresh rate using requestAnimationFrame.
 * @param {number} now - Frame timestamp in milliseconds
 */
const animate = (now) => {
  const ctx = canvas.value?.getContext('2d')
  if (!ctx) return

  // 1. Clear the canvas for the new frame
  ctx.clearRect(0, 0, width.value, height.value)
  
  // 2. Determine current speed multiplier
  const speedMultiplier = SPEED_LEVELS[props.speedLevel]

  // 3. Measure elapsed time in 60fps frames so speed doesn't depend on the display
  const dt = lastFrameTime === null ? 1 : Math.min((now - lastFrameTime) / FRAME_MS, MAX_FRAME_STEP)
  lastFrameTime = now

  // 4. Update and draw each firefly
  for (let f of fireflies.value) {
    updateFirefly(f, width.value, height.value, speedMultiplier, dt)
    drawFirefly(ctx, f, pixelRatio.value)
  }

  // 5. Request the next frame
  animationFrameId = requestAnimationFrame(animate)
}

onMounted(() => {
  // Initialize fireflies based on default props
  updateFireflies()
  
  // Start the animation loop
  animationFrameId = requestAnimationFrame(animate)

  // --- Interaction Listeners ---
  // Cursor movement is tracked on the window. Clicks and touches are bound to the
  // canvas in the template, so using the overlay UI doesn't disturb the fireflies.
  window.addEventListener('pointermove', handlePointerMove)
  document.addEventListener('mouseleave', handleMouseLeave)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(animationFrameId)
  window.removeEventListener('pointermove', handlePointerMove)
  document.removeEventListener('mouseleave', handleMouseLeave)
})
</script>

<template>
  <canvas
    ref="canvas"
    class="fixed inset-0 pointer-events-auto touch-pinch-zoom bg-black"
    @click="handleClick"
    @touchstart.passive="handleTouchStart"
    @touchmove.passive="handleTouchMove"
    @touchend="handleTouchEnd"
    @touchcancel="handleMouseLeave"
  ></canvas>
</template>
