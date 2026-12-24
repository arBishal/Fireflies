import { watch } from 'vue'
import { FIREFLY_COUNT_LEVELS, SIZE_LEVELS, BREAKPOINTS } from '../constants/constants.js'
import { createFirefly, randomRadius } from '../simulation/firefly.js'

/**
 * Manages the population of fireflies.
 * Handles creating, removing, and updating firefly properties based on configuration.
 * 
 * @param {Object} props - Component props containing configuration (countLevel, sizeLevel, colors)
 * @param {Ref<number>} width - Reactive canvas width
 * @param {Ref<number>} height - Reactive canvas height
 * @returns {Object} Firefly state and update methods
 */
export function useFireflies(props, width, height) {
    // Deliberately not reactive: it changes every frame and is only read by the canvas
    const fireflies = []

    /**
     * Calculates a multiplier for firefly count based on screen size.
     * Prevents overcrowding on small mobile screens.
     * @returns {number} Multiplier (0.5 to 1.0)
     */
    const getScreenSizeMultiplier = () => {
        const w = window.innerWidth
        if (w < BREAKPOINTS.SM) return 0.5
        if (w < BREAKPOINTS.MD) return 0.75
        return 1
    }

    /**
     * Calculates the actual number of fireflies to spawn.
     * @param {number} baseCount - The base count from configuration
     * @returns {number} The effective count adjusted for screen size
     */
    const getEffectiveCount = (baseCount) => {
        return Math.floor(baseCount * getScreenSizeMultiplier())
    }

    /**
     * Updates the firefly array to match the target count.
     * Adds or removes fireflies as needed without resetting the entire array.
     */
    const updatePopulation = () => {
        const targetCount = getEffectiveCount(FIREFLY_COUNT_LEVELS[props.countLevel])
        const defaultColor = props.selectedColors[0]

        // Add new fireflies if we have too few
        if (fireflies.length < targetCount) {
            const toAdd = targetCount - fireflies.length
            const newFireflies = Array.from({ length: toAdd }).map(() =>
                createFirefly(width.value, height.value, SIZE_LEVELS[props.sizeLevel], defaultColor)
            )
            fireflies.push(...newFireflies)
        }
        // Remove excess fireflies if we have too many
        else if (fireflies.length > targetCount) {
            fireflies.splice(targetCount)
        }
    }

    /**
     * Gives every firefly a new random size within the selected range.
     */
    const updateSizes = () => {
        const sizeRange = SIZE_LEVELS[props.sizeLevel]
        fireflies.forEach(f => {
            f.r = randomRadius(sizeRange)
        })
    }

    /**
     * Redistributes selected colors evenly across the firefly population.
     * e.g., if colors are [Yellow, Green], 50% become Yellow, 50% Green.
     */
    const redistributeColors = () => {
        const colors = props.selectedColors
        if (!colors.length) return

        const perColor = Math.floor(fireflies.length / colors.length)
        let index = 0

        colors.forEach((color, colorIndex) => {
            // For the last color, take all remaining fireflies (handles uneven division)
            const count = colorIndex === colors.length - 1
                ? fireflies.length - index
                : perColor

            for (let i = 0; i < count; i++) {
                if (fireflies[index]) {
                    fireflies[index].color = color
                    index++
                }
            }
        })
    }

    // --- Watchers ---

    // Watch for window resize to scale positions
    watch(
        () => [width.value, height.value],
        ([newW, newH], [oldW, oldH]) => {
            if (oldW && oldH) {
                // Scale firefly positions proportionally so they maintain relative position
                const scaleX = newW / oldW
                const scaleY = newH / oldH
                fireflies.forEach(f => {
                    f.x *= scaleX
                    f.y *= scaleY
                })
            }
            // Recalculate count for new screen size
            updatePopulation()
        }
    )

    // Watch for config changes
    watch(() => props.countLevel, updatePopulation)
    watch(() => props.sizeLevel, updateSizes)

    // Watch for color changes
    watch(() => props.selectedColors, redistributeColors, { deep: true })

    return {
        fireflies,
        updatePopulation, // Exposed for initial setup
        redistributeColors
    }
}
