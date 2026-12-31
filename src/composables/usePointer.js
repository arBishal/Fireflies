import { onMounted, onBeforeUnmount } from 'vue'

const SYNTHETIC_CLICK_MS = 500 // Browsers fire a click shortly after a tap

/**
 * Tracks the point fireflies are attracted to, and reports clicks and touch releases.
 * Cursor movement is tracked on the window. The returned handlers belong on the
 * canvas, so using the overlay UI doesn't disturb the fireflies.
 * @param {(x: number, y: number) => void} onRelease
 */
export function usePointer(onRelease) {
  // Deliberately not reactive: it is read every frame and never rendered
  const pointer = { x: null, y: null }
  let lastTouchEnd = -Infinity

  const setPointer = ({ clientX, clientY }) => {
    pointer.x = clientX
    pointer.y = clientY
  }

  const clearPointer = () => {
    pointer.x = null
    pointer.y = null
  }

  const handlePointerMove = (e) => {
    if (e.pointerType !== 'touch') setPointer(e)
  }

  // Touch start and move: holding attracts
  const handleTouch = (e) => {
    if (e.touches[0]) setPointer(e.touches[0])
  }

  // Releasing acts like a click
  const handleTouchEnd = () => {
    if (pointer.x !== null) onRelease(pointer.x, pointer.y)
    clearPointer()
    lastTouchEnd = performance.now()
  }

  const handleClick = (e) => {
    if (performance.now() - lastTouchEnd < SYNTHETIC_CLICK_MS) return
    onRelease(e.clientX, e.clientY)
  }

  onMounted(() => {
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointercancel', clearPointer)
    window.addEventListener('blur', clearPointer)
    document.addEventListener('mouseleave', clearPointer)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('pointermove', handlePointerMove)
    window.removeEventListener('pointercancel', clearPointer)
    window.removeEventListener('blur', clearPointer)
    document.removeEventListener('mouseleave', clearPointer)
  })

  return { pointer, clearPointer, handleTouch, handleTouchEnd, handleClick }
}
