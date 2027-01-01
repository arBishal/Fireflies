// Shapes and helpers shared by the painted forests

export const TAU = Math.PI * 2

/** The same seed always gives the same numbers, from 0 to 1 */
export const seededRandom = (seed) => () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

/** Blends two colors, given as [red, green, blue] */
export const mix = (a, b, share) => a.map((value, i) => value + (b[i] - value) * share)

/** An oval leaf growing from (x, y). Adds to the current path. */
export const addLeaf = (ctx, x, y, size, angle) => {
  const length = size * 3.6
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const midX = x + cos * length * 0.5
  const midY = y + sin * length * 0.5
  const bulgeX = -sin * size * 1.15
  const bulgeY = cos * size * 1.15
  ctx.moveTo(x, y)
  ctx.quadraticCurveTo(midX + bulgeX, midY + bulgeY, x + cos * length, y + sin * length)
  ctx.quadraticCurveTo(midX - bulgeX, midY - bulgeY, x, y)
}

/** A limb that tapers along its points */
export const paintLimb = (ctx, points, startWidth, endWidth) => {
  const last = points.length - 1
  const addEdge = (i, side) => {
    const [ax, ay] = points[Math.max(i - 1, 0)]
    const [bx, by] = points[Math.min(i + 1, last)]
    const length = Math.hypot(bx - ax, by - ay) || 1
    const radius = (startWidth + (endWidth - startWidth) * (i / last)) / 2
    ctx.lineTo(
      points[i][0] - ((by - ay) / length) * radius * side,
      points[i][1] + ((bx - ax) / length) * radius * side,
    )
  }
  ctx.beginPath()
  for (let i = 0; i <= last; i++) addEdge(i, 1)
  for (let i = last; i >= 0; i--) addEdge(i, -1)
  ctx.fill()
}
