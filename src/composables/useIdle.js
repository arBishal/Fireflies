import { ref, onMounted, onBeforeUnmount } from 'vue'

const ACTIVITY_EVENTS = ['pointermove', 'pointerdown', 'keydown']

/**
 * Reports when the user has done nothing for a while.
 * @param {Object} options
 * @param {number} [options.delay] - Milliseconds without activity before going idle
 * @param {() => boolean} options.isHeld - While this returns true, never go idle
 */
export function useIdle({ delay = 4000, isHeld }) {
  const isIdle = ref(false)
  let timer = null

  const wake = () => {
    isIdle.value = false
    clearTimeout(timer)
    timer = setTimeout(goIdle, delay)
  }

  const goIdle = () => {
    if (isHeld()) wake()
    else isIdle.value = true
  }

  // Capture, so controls that stop propagation still count as activity
  onMounted(() => {
    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, wake, { capture: true }))
    wake()
  })

  onBeforeUnmount(() => {
    ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, wake, { capture: true }))
    clearTimeout(timer)
  })

  return { isIdle }
}
