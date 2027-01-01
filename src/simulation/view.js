import { DEPTH_CONFIG } from '../constants/constants.js'

// Plain simulation logic: no Vue, no canvas. Times (dt) are in 60fps frames.

/**
 * Where we are looking from. x and y are how far the nearest fireflies appear shifted, in
 * CSS pixels. Farther ones shift less, in proportion to their depth.
 */
export const createView = () => ({ x: 0, y: 0, leanX: 0, leanY: 0, time: 0 })

/**
 * Leans the view towards the pointer, on top of a slow sway that never stops.
 * @param {Object} view - From createView
 * @param {{width: number, height: number, pointer: {x: ?number, y: ?number}}} world
 * @param {number} dt - Elapsed time in 60fps frames
 */
export const updateView = (view, { width, height, pointer }, dt) => {
  const { LEAN, LEAN_FRAMES, SWAY, SWAY_FRAMES } = DEPTH_CONFIG
  const hasPointer = pointer.x !== null

  // Moving right makes everything slide left, and nearer things slide further
  const targetX = hasPointer ? (0.5 - pointer.x / width) * 2 * LEAN : 0
  const targetY = hasPointer ? (0.5 - pointer.y / height) * 2 * LEAN : 0
  const ease = 1 - Math.exp(-dt / LEAN_FRAMES)
  view.leanX += (targetX - view.leanX) * ease
  view.leanY += (targetY - view.leanY) * ease

  // The two directions take different times, so the sway doesn't visibly repeat
  view.time += dt
  const angle = (view.time / SWAY_FRAMES) * Math.PI * 2
  view.x = view.leanX + Math.sin(angle) * SWAY
  view.y = view.leanY + Math.sin(angle * 0.73) * SWAY * 0.6
}
