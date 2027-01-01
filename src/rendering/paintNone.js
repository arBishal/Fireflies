/**
 * Paints plain black, so having no background fades in and out like the others.
 * @param {() => HTMLCanvasElement|OffscreenCanvas} newCanvas
 */
export const paintNone = (newCanvas) => {
  const canvas = newCanvas()
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return [{ canvas, depth: 0 }]
}
