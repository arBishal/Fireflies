/**
 * Adds a fine random grain to a finished picture.
 * Gradients this dark only have a few shades to use, and would show as bands without it.
 * @param {CanvasRenderingContext2D} ctx
 */
export const addGrain = (ctx) => {
  const { width, height } = ctx.canvas
  const image = ctx.getImageData(0, 0, width, height)
  const pixels = image.data

  for (let i = 0; i < pixels.length; i += 4) {
    const grain = Math.random() * 3 - 1
    pixels[i] += grain
    pixels[i + 1] += grain
    pixels[i + 2] += grain
  }
  ctx.putImageData(image, 0, 0)
}
