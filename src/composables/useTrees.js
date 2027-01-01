import { watch } from 'vue'
import { OVERSCAN } from '../rendering/paintBackground.js'

const FADE_FRAMES = 90 // Matches the fade in BackgroundCanvas

// Pictures from the worker are slow to draw every frame until they are on a canvas
const toCanvas = (image) => {
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  canvas.getContext('2d').drawImage(image, 0, 0)
  image.close?.()
  return canvas
}

/**
 * The background's nearest trees, which fireflies can pass behind.
 * @param {() => {image: CanvasImageSource, depth: number}[]} getTrees
 */
export function useTrees(getTrees) {
  // Deliberately not reactive: read every frame and never rendered by Vue.
  // Trees from the last background stay here until they have faded out.
  let trees = []

  const replace = (pictures) => {
    trees.forEach((tree) => (tree.isLeaving = true))
    const arriving = pictures.map(({ image, depth }) => ({
      canvas: toCanvas(image),
      depth,
      opacity: 0,
      isLeaving: false,
    }))
    trees = [...trees, ...arriving].sort((a, b) => a.depth - b.depth)
  }

  watch(getTrees, replace, { immediate: true })

  const update = (dt) => {
    const step = dt / FADE_FRAMES
    for (const tree of trees) {
      tree.opacity = Math.min(Math.max(tree.opacity + (tree.isLeaving ? -step : step), 0), 1)
    }
    trees = trees.filter((tree) => !tree.isLeaving || tree.opacity > 0)
  }

  // Covers the screen and its overscan, even while a resized picture is on its way
  const draw = (ctx, { canvas, depth, opacity }, { width, height, view }) => {
    const scale = Math.max(
      (width + OVERSCAN * 2) / canvas.width,
      (height + OVERSCAN * 2) / canvas.height,
    )
    const w = canvas.width * scale
    const h = canvas.height * scale
    ctx.globalAlpha = opacity
    ctx.drawImage(canvas, (width - w) / 2 + view.x * depth, (height - h) / 2 + view.y * depth, w, h)
    ctx.globalAlpha = 1
  }

  return { update, draw, getTrees: () => trees }
}
