import { paintBackground } from './paintBackground.js'

// Paints one background off the main thread, so the fireflies never wait for it
self.onmessage = ({ data: scene }) => {
  const pictures = paintBackground(scene, (width, height) => new OffscreenCanvas(width, height))
  const finished = pictures.map(({ canvas, depth }) => ({
    image: canvas.transferToImageBitmap(),
    depth,
  }))
  self.postMessage(
    finished,
    finished.map(({ image }) => image),
  )
}
