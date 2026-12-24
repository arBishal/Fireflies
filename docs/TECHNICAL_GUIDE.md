# Fireflies: Understanding The Technicalities

This document explains **how the Fireflies simulation works under the hood**. It is designed for developers who know basic JavaScript but might be new to [Vue.js](https://vuejs.org/) or the [Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API).

## Architecture Overview

The application is built using a **hybrid approach**:
1.  **Vue.js (The Manager)**: Handles the user interface (buttons, tooltips, the info modal), state management (Is the speed High? How many fireflies?), and orchestrates the application logic.
2.  **HTML5 Canvas (The Painter)**: Handles the high-performance animation. Vue tells the Canvas *what* to draw, and the Canvas redraws every firefly (up to 120) on each frame.

This separation ensures the UI remains responsive while the fireflies are animating.

---

## Component Breakdown

Think of components as Lego blocks. Each one has a specific job.

### 1. `App.vue` (The Conductor)
This is the root component. It holds the **Source of Truth** for the entire application state:
-   `speedLevel`: How fast they move.
-   `countLevel`: How many fireflies exist.
-   `sizeLevel`: How big they are.
-   `selectedColors`: What color they glow.

**How it connects:**
It passes these values **down** to `FirefliesCanvas` as **props** (read-only data). When the user clicks a button in `ControlBar`, it emits an **event** back **up** to `App.vue`, which updates the state.

`ControlBar` doesn't receive the settings as props. It keeps its own copy to highlight the active buttons, so a new default has to be set in both places.

The speed, count and size settings are *indexes* (0 = low, 1 = default, 2 = high) into the `*_LEVELS` arrays in `src/constants/constants.js`, which hold the real values.

### 2. `FirefliesCanvas.vue` (The Engine)
This is where the magic happens. It doesn't use HTML elements for fireflies (which would be too slow). Instead, it uses a `<canvas>` element.

**Key Concepts:**
-   **The Loop (`animate`)**: A function that runs ~60 times per second using `requestAnimationFrame`. In every frame, it:
    1.  Calculates the new position of every firefly.
    2.  Clears the entire screen.
    3.  Draws every firefly as a glowing circle.
-   **Reactivity**: It passes its props to `useFireflies`, which uses Vue's **`watch`** feature. When `App.vue` changes a prop (like `countLevel`), a watcher detects this change and immediately adds or removes fireflies to match the new count.
-   **Input**: It uses `usePointer` to handle mouse and touch events. With a mouse, moving attracts and clicking scatters. On touch, holding attracts and releasing scatters. Browsers also fire a synthetic click after a tap, so clicks arriving within half a second of a touch ending are ignored.

### 3. `ControlBar.vue` (The Steering Wheel)
A floating UI panel containing buttons to control the simulation.
-   It uses a **loop (`v-for`)** over a `sections` list to render the population, speed and size controls. Color has its own block.
-   Each control is a `ControlSection.vue`: an icon button with a `Tooltip.vue` and a panel that opens above it.
-   It emits events like `update:speedLevel` when clicked.
-   It uses **DOM Event Modifiers** like `@click.stop` to prevent clicks on the bar from propagating to the canvas (so you don't accidentally scatter fireflies when changing settings).

### 4. `InfoModal.vue` (The Manual)
A pop-up modal explaining the project. It also fetches the repo's star count from the GitHub API.
-   **`Teleport` (Concept)**: Although not explicitly used here, modals often "break out" of their parent container layout. Here, we use fixed positioning (`z-index`) to overlay it on top of everything.
-   **`Transition`**: A Vue wrapper component that automatically applies CSS classes (fade in/out, scale up/down) when an element enters or leaves the DOM (e.g., when `v-if="isOpen"` toggles).

---

## Logic Reuse (Composables)

Instead of putting all logic inside components, we extract common logic into reusable functions (files in `src/composables/`). This keeps components clean.

-   **`useCanvas.js`**: Handles resizing the canvas when the window size changes. It listens for the `resize` event and updates width/height. On high-DPI screens it gives the canvas extra pixels (up to 2x) so it stays sharp, while all positions stay in CSS pixels.
-   **`useFireflies.js`**: Manages the *data* of the fireflies array. It creates fireflies with random position, size, drift and brightness, and responds to changes in population, size, color and window size.
-   **`usePointer.js`**: Tracks the mouse or finger that attracts fireflies, and reports when a click or touch release should scatter them.
-   **`useAutoFade.js`**: Fades the control bar and info button after 10 seconds without the mouse entering or leaving them.
-   **`useEscapeKey.js`**: Runs a callback when Escape is pressed, used to close panels and the modal.

Two parts are plain JavaScript with no Vue in them:

-   **`src/simulation/firefly.js`**: The physics engine. It creates fireflies and contains the math for:
    -   **Attraction**: Moving towards the mouse.
    -   **Repulsion**: Scattering away when clicked.
    -   **Drift**: Moving each firefly along its own constant, randomly chosen direction.
-   **`src/rendering/drawFireflies.js`**: Draws the fireflies and their glow onto the canvas.

The firefly array is deliberately **not** reactive. It changes on every frame and only the canvas reads it, so having Vue track it would cost time for no benefit.

---

## Vue Features Explained

### 1. `ref()` (Reactivity)
In standard JS, `let count = 0` is just a number. If you change it, the screen doesn't update.
In Vue, `const count = ref(0)` creates a **reactive** reference. When you change `count.value`, Vue automatically detects it and re-renders any part of the UI that uses it.

### 2. `watch()`
Think of this as a side-effect trigger.
*"When `X` changes, do `Y`."*
We use this in `useFireflies` to wait for window resize or prop changes to adjust the simulation logic dynamically.

### 3. Props & Emits
-   **Props**: Data passed **down** (Parent -> Child). Like passing arguments to a function.
-   **Emits**: Messages sent **up** (Child -> Parent). Like a child shouting "I finished my homework!" so the parent knows.

### 4. `<Transition>`
A built-in component that adds CSS classes during state changes.
Example in `InfoModal.vue`:
```html
<Transition
  enter-from-class="opacity-0 scale-95"
  enter-to-class="opacity-100 scale-100"
>
  <div v-if="isOpen">...</div>
</Transition>
```
When `isOpen` becomes `true`, Vue adds the classes to animate the modal appearing smoothly.

---

## The Physics (Simplified)

Each firefly is an object: `{ x, y, dx, dy, vx, vy, ... }`.

**In every frame:**
1.  **Movement**: We add the constant drift (`dx`, `dy`) and any scatter velocity (`vx`, `vy`) to position (`x`, `y`).
2.  **Interaction**:
    -   If the mouse is close, we nudge the position towards the mouse (**Attraction**).
    -   On a click or touch release, we set a large velocity away from that point (**Repulsion**).
3.  **Friction**: We multiply the scatter velocity by `0.95`, or `0.9` once the firefly has travelled far enough. This acts like air resistance, slowing them down over time so they don't fly forever.
4.  **Edges**: Fireflies bounce off the left and right edges (`dx` is turned back inward). At the top and bottom they wrap around to the opposite side.

---

## Why this approach?

Using **Vue** for the UI controls allows us to build complex, interactive interfaces easily.
Using **Canvas** for the particles lets us redraw every firefly each frame without the cost of an HTML element (`<div>`) for each one.

This hybrid approach gives you the best of both worlds: **Reactive UI** + **High-Performance Graphics**.
