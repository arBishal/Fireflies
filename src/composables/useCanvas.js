import { ref, onMounted, onBeforeUnmount } from 'vue'

// Higher ratios cost a lot of fill time for little visible gain
const MAX_PIXEL_RATIO = 2

/**
 * Manages the canvas element resizing and dimensions.
 * Width and height are in CSS pixels. The backing store is scaled by pixelRatio.
 * @returns {Object} Canvas, width, height, and pixelRatio refs
 */
export function useCanvas() {
    const canvas = ref(null)
    const width = ref(window.innerWidth)
    const height = ref(window.innerHeight)
    const pixelRatio = ref(1)

    const handleResize = () => {
        if (canvas.value) {
            const el = canvas.value
            const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)

            width.value = window.innerWidth
            height.value = window.innerHeight
            pixelRatio.value = ratio

            el.style.width = `${width.value}px`
            el.style.height = `${height.value}px`
            el.width = Math.round(width.value * ratio)
            el.height = Math.round(height.value * ratio)

            // Resizing resets the transform, so reapply it to keep drawing in CSS pixels
            el.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0)
        }
    }

    onMounted(() => {
        window.addEventListener('resize', handleResize)
        // Initial size set
        handleResize()
    })

    onBeforeUnmount(() => {
        window.removeEventListener('resize', handleResize)
    })

    return {
        canvas,
        width,
        height,
        pixelRatio,
    }
}
