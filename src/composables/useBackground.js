import { onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { paintBackground } from '../rendering/paintBackground.js'

const MAX_PIXEL_RATIO = 2
const RESIZE_DELAY = 250 // Wait until a resize settles, in milliseconds
// Phones change height as their toolbars come and go. That isn't worth a new picture.
const IGNORED_HEIGHT_CHANGE = 120

/**
 * Paints the chosen background, and again when the window changes size.
 * @param {() => string} getBackground - One of BACKGROUNDS
 * @returns {import('vue').ShallowRef} The finished picture, or null until the first one is ready
 */
export function useBackground(getBackground) {
  const picture = shallowRef(null)
  let worker = null
  let resizeTimer
  let requested = null

  const stopWorker = () => {
    worker?.terminate()
    worker = null
  }

  const paintHere = (scene) => {
    const canvas = document.createElement('canvas')
    paintBackground(canvas, scene)
    picture.value = canvas
  }

  const paint = () => {
    const scene = {
      background: getBackground(),
      width: window.innerWidth,
      height: window.innerHeight,
      pixelRatio: Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO),
    }
    requested = scene
    stopWorker() // Drops a picture that is no longer wanted

    // Older browsers can't paint in a worker
    if (typeof OffscreenCanvas === 'undefined') {
      paintHere(scene)
      return
    }
    worker = new Worker(new URL('../rendering/backgroundWorker.js', import.meta.url), {
      type: 'module',
    })
    worker.onmessage = ({ data }) => {
      picture.value = data
      stopWorker()
    }
    worker.onerror = () => {
      stopWorker()
      paintHere(scene)
    }
    worker.postMessage(scene)
  }

  const handleResize = () => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => {
      const isSameWidth = window.innerWidth === requested.width
      const heightChange = Math.abs(window.innerHeight - requested.height)
      if (isSameWidth && heightChange < IGNORED_HEIGHT_CHANGE) return
      paint()
    }, RESIZE_DELAY)
  }

  watch(getBackground, paint)

  onMounted(() => {
    window.addEventListener('resize', handleResize)
    paint()
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', handleResize)
    clearTimeout(resizeTimer)
    stopWorker()
  })

  return picture
}
