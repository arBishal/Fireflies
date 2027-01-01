# Firefly Physics & Canvas Internals

This document dives deep into the **mathematics** and **rendering logic** of the Fireflies simulation. It explains exactly how each firefly is born, how it moves, and how it interacts with the world. The math lives in `src/simulation/firefly.js` and the drawing in `src/rendering/drawFireflies.js`.

Sections 1, 3 and 4 describe the default mode, Drift. Section 6 covers Life, where fireflies play Conway's Game of Life. The loop and the drawing are shared.

## 1. The Anatomy of a Firefly 🧬

Each firefly is a simple JavaScript object with properties that define its existence in the 2D space.

```javascript
const firefly = {
  // Position
  x: Math.random() * width,
  y: Math.random() * height,
  
  depth: randomDepth(), // 0 is the farthest, 1 the nearest

  // Base Velocity (Drift), scaled by depth
  dx: (Math.random() * (maxSpeed - minSpeed) + minSpeed) * pace,
  dy: (Math.random() * (maxSpeed - minSpeed) + minSpeed) * pace,
  turn: 0, // How fast the drift direction is turning
  
  // Appearance
  r, // Radius, worked out from depth
  light, // Overall brightness, worked out from depth
  
  // Flashing
  phase: Math.random(), // Position in the flash cycle, 0 to 1
  period: Math.random() * (maxPeriod - minPeriod) + minPeriod, // Length of the cycle
  alpha, // Opacity, worked out from phase
  
  // Physics State (for interactions)
  vx: 0, // Velocity X added by repulsion
  vy: 0, // Velocity Y added by repulsion
  repelled: false,
  repelStartX: 0, // Where the last scatter began
  repelStartY: 0,

  color // Hex string
}
```

### Why these properties?
-   **`dx`, `dy`**: Represents the firefly's "natural" movement. The speed stays the same, but the direction wanders.
-   **`vx`, `vy`**: Represents external forces (like a user clicking). These start at 0 but spike when an interaction occurs.

---

## 2. The Animation Loop

The simulation runs on a loop powered by `requestAnimationFrame`. This method tells the browser "I want to paint a frame" and runs at the display's refresh rate, often **60 frames per second (FPS)**. Displays differ, so each frame measures the elapsed time as `dt`, in units of one 60 FPS frame: `dt` is 1 at 60Hz and 0.5 at 120Hz. Every movement below is scaled by it, so speed looks the same everywhere. `dt` is capped at 3 so returning to a background tab doesn't cause a jump.

In every frame, we do two things for **every single firefly**:
1.  **Update**: Calculate new position based on physics.
2.  **Draw**: Render it to the canvas.

---

## 3. Movement Logic (The Math)

### A. Base Drift
Every frame, we add the base velocity to the position:
```javascript
x = x + (dx * speedMultiplier * dt)
y = y + (dy * speedMultiplier * dt)
```
This creates the constant, soothing movement.

### B. Screen Edges
The two axes behave differently:
-   **Left and right bounce**: if `x < 0` or `x > canvasWidth`, place the firefly on the edge and point `dx` and `vx` back inward.
-   **Top and bottom wrap**: if `y < 0`, set `y = canvasHeight`; if `y > canvasHeight`, set `y = 0`. In practice both limits sit a little beyond the screen, so a firefly is out of sight before it wraps.

### C. Wandering
A constant drift would look like straight, robotic lines. So each firefly has a small turn rate that rotates its drift direction a little every frame:
```javascript
const keep = Math.exp(-dt / WANDER_FRAMES)
turn = turn * keep + WANDER_TURN * noise // Random, but pulled back towards zero
```
Because the *turn rate* changes gradually, rather than the direction itself, paths curve smoothly instead of jittering. Speed never changes, only direction.

### D. Flashing
Each firefly has its own clock, `phase`, which runs from 0 to 1 over 3.3 to 5 seconds:
```javascript
phase = (phase + dt / period) % 1
```
Its opacity (`alpha`) follows from the phase:
1.  **Flare** (first 35%): brightens softly.
2.  **Fade** (the rest): dims more slowly.

It fades out completely, but only for an instant. Brightness rises and falls at a steady rate, so fireflies linger neither at full brightness nor in the dark.

Everyone has a different period, so the swarm never settles into a pattern.

### E. Depth and Parallax
Each firefly has a fixed `depth`. Far ones are smaller, dimmer and slower, and only a few are very near. How many are far, in the middle and near is set in `BANDS`. The ranges are in `DEPTH_CONFIG`.

The viewpoint also moves (`src/simulation/view.js`): it leans towards the pointer and always sways a little, so touch screens get the effect too. When it moves, near things slide further than far ones, which is what gives a scene depth:
```javascript
screenX = x + view.x * depth
screenY = y + view.y * depth
```
`x` and `y` themselves don't change. Attraction and scattering measure from the shifted position, so they match what you see. The two nearest layers of trees in Mangrove and Canopy have a depth too (`DEPTH_CONFIG.TREES`). They slide by the same rule and hide the fireflies behind them. Each covers over half the screen, so most fireflies are kept in front of them, or the scene would look empty.

Life stays flat, in front of the trees, because shifting its cells would break up the shapes.

### F. Reduced Motion
For people who prefer reduced motion, the viewpoint stays still and fireflies only dim part of the way between flashes. In Life, generations pass at half speed. In the interface, panels, tooltips and buttons fade without scaling (Tailwind's `motion-safe:`).

---

## 4. Interaction Physics

### A. Attraction (Hover)
Fireflies near the mouse, or near a held finger, are gently pulled towards it. This stops when the mouse leaves the window or the finger lifts, and is skipped while a firefly is being repelled.
We calculate the distance (`dist`) between the firefly and the mouse using the **Pythagorean theorem**:
$$dist = \sqrt{(mouse.x - x)^2 + (mouse.y - y)^2}$$

If the distance is within the `INTERACTION_RADIUS` (160px):
```javascript
// Calculate vector towards mouse
dx = mouse.x - x
dy = mouse.y - y

// Move a tiny fraction of that distance (1% per 60 FPS frame)
const strength = 1 - (1 - ATTRACTION_STRENGTH) ** dt
x += dx * strength
y += dy * strength
```
This is **Linear Interpolation (Lerp)**. It makes the firefly "lag" behind the mouse, creating a smooth, organic trailing effect.

### B. Repulsion (Click or Touch Release)
Fireflies within the same `INTERACTION_RADIUS` are pushed away.
1.  Calculate normalized direction vector (length of 1) away from click:
    ```javascript
    normX = (x - clickX) / dist
    normY = (y - clickY) / dist
    ```
    If the click lands exactly on the firefly, `dist` is 0, so a random direction is used instead.
2.  Set the velocity vector (`vx`, `vy`):
    ```javascript
    vx = normX * REPEL_FORCE * REPEL_MULTIPLIER // 3 * 2
    vy = normY * REPEL_FORCE * REPEL_MULTIPLIER
    ```

### C. Velocity Decay (Friction)
If we just added velocity, the firefly would fly away forever. We need **friction** to slow it down.
In every frame:
```javascript
const decay = repelled ? 0.95 : 0.9
const remaining = decay ** dt
const travel = (1 - remaining) / (1 - decay)

x += vx * travel
y += vy * travel
vx *= remaining
vy *= remaining
```
`travel` accounts for the firefly slowing down *during* the frame. At 60 FPS it is exactly 1.

A firefly stops counting as `repelled` once it has travelled past the interaction radius, so it glides at first and then slows quickly. When its speed drops to 0.1 or below, the scatter velocity is no longer applied and the firefly returns to its peaceful drifting state.

---

## 5. Canvas Rendering

We use the standard 2D Context API (`ctx`).

1.  **Clear Screen**:
    ```javascript
    ctx.clearRect(0, 0, width, height)
    ```
    The canvas is transparent, so clearing reveals the background canvas behind it.

2.  **Draw Firefly**: each one is two pre-rendered images, a colored glow and a white center.
    ```javascript
    ctx.globalCompositeOperation = 'lighter' // Overlapping lights add up

    ctx.globalAlpha = alpha * BRIGHTNESS
    ctx.drawImage(glow, x - glowSize / 2, y - glowSize / 2, glowSize, glowSize)

    ctx.globalAlpha = alpha ** 3 * BRIGHTNESS // The center dims faster than the color
    ctx.drawImage(core, x - coreSize / 2, y - coreSize / 2, coreSize, coreSize)
    ```
    If the center dimmed at the same rate, fading fireflies would turn grey.

### The Glow Image
The glow is a radial gradient: a soft-edged body about the size of the firefly's radius, inside a halo that reaches `radius * 4 + 6` pixels. The halo's brightness falls off with the cube of the distance, so it fades into the dark without a visible edge. `BRIGHTNESS`, `HALO_STRENGTH` and `CORE_STRENGTH` at the top of the file control how calm or intense the light feels.

### Performance Note
Gradients are only built once per color and size, on small off-screen canvases, then reused every frame. Sizes are rounded to the nearest 0.25px so that similar fireflies share images. Fireflies too dim to see are skipped, which matters in Life, where most of the board is dark.

### Switching Modes
Each mode has its own fireflies. While switching, both are updated and drawn, with an extra `opacity` that fades one out as the other fades in over `MODE_FADE_FRAMES`.

### The Mangrove
`paintMangrove.js` paints seven layers of forest, from far to near. Each layer covers the last, and gets its own ground, canopy, trees and undergrowth. The nearest two go on see-through pictures of their own.

- **Depth** comes from size and tone. Far layers are thin and close to the color of the mist; the nearest is large and almost black. A veil of low mist separates each layer from the next.
- **Height**: a layer's `ground` is how far down the screen its ground starts. The nearest three are past 1, below the screen, so their trunks have no foot.
- **Trees** are tapering limbs that lean, fork and grow branches. A branch splits into thinner ones, and leaves grow where it ends.
- **Leaf color** varies slightly from clump to clump. Without that, they merge into one dark shape.
- **Grain**: colors this dark have only a few shades between them, so smooth gradients show bands. `addGrain` hides these with a little random noise.

Leaves have their own random sequence, so changing them never moves a tree. The canvas uses `willReadFrequently`, which paints on the CPU: this many shapes can crash the graphics process.

### The Canopy
`paintCanopy.js` paints treetops seen from the forest floor, in five layers from the highest leaves to the lowest. The lowest two go on see-through pictures of their own.

- **Looking up**: every trunk points at one spot overhead (`OVERHEAD`). Something twice as far from that spot on screen is twice as close to us, so trunks widen towards the edge.
- **Crowns** reach a little past their nearest neighbors, so only traces of sky show. Each is filled with bushy clumps of leaves (`bushes`): many in the high and middle layers, few in the nearest two.
- **Trunks** are painted over the leaves of their own layer, because from below they are nearer. Only the top of each is hidden. Wood is darker than leaves, or the two would blur together.
- **The opening**: lower layers stay further from the center (`open`), so the nearest leaves frame the view.

Leaf color, grain and separate leaf randomness work as they do in the mangrove. Both use the leaf and limb shapes in `brush.js`.

---

## 6. Life Mode

Life mode is **Conway's Game of Life** on a hidden grid, with one firefly per cell. The code is in `src/simulation/life.js` and the numbers are in `LIFE_CONFIG`.

### A. The Rules
Every 1.2 seconds at normal speed, each firefly counts how many of its 8 neighbors are lit:
-   A lit firefly stays lit with 2 or 3 lit neighbors. Otherwise it goes dark.
-   A dark firefly lights up with exactly 3.

A firefly that goes dark is still there, waiting to be lit again. Brightness eases towards its target, so nothing blinks. The edges of the board wrap around, just off screen.

### B. The First Board
Filling the grid at random looks messy. Instead, the board starts with a few small shapes, each placed far from the others: gliders that travel diagonally, spaceships that travel straight, blinkers and toads that pulse in place, and "sprouts" (R-pentominoes) that grow for a long time. The population setting decides how many, so changing it starts a new board. So does switching to Life.

Left alone, a board slowly settles down. Every 15 generations, if fewer than 6% of the cells are lit or nothing new is happening, a new traveller (a glider or spaceship) appears.

The speed setting changes how fast generations pass. The shares of each shape are in `LIFE_CONFIG`.

### C. Hiding the Grid
Straight rows look mechanical, so three things loosen them:
1.  Each firefly sits a little off the center of its cell.
2.  Each sways around its spot at its own pace.
3.  The whole grid bends slowly, like cloth in a breeze. Neighbors move together, so rows curve while shapes stay readable.

### D. Interaction
Fireflies near the pointer lean towards it. Clicking or tapping releases a traveller facing a random way: usually a glider, sometimes a spaceship.

---

## Summary

In Drift, the "life" of a firefly is simply a summation of vectors:
$$Position_{new} = Position_{old} + Drift + Attraction + Repulsion$$

Where:
-   **Drift**: Vector of constant length whose direction wanders.
-   **Attraction**: Vector pointing *to* the mouse (if close).
-   **Repulsion**: Decaying vector pointing *away* from click.
