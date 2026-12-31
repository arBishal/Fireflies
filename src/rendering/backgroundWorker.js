import { paintBackground } from './paintBackground.js'

// Paints one background off the main thread, so the fireflies never wait for it
self.onmessage = ({ data: scene }) => {
  const canvas = new OffscreenCanvas(1, 1)
  paintBackground(canvas, scene)
  const image = canvas.transferToImageBitmap()
  self.postMessage(image, [image])
}
