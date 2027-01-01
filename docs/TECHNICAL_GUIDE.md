# Fireflies: Understanding The Technicalities

This document explains **how the Fireflies simulation works under the hood**. It is designed for developers who know basic JavaScript but might be new to [Vue.js](https://vuejs.org/) or the [Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API).

## Architecture Overview

The application is built using a **hybrid approach**:
1.  **Vue.js (The Manager)**: Handles the user interface (buttons, tooltips, panels), state management (Is the speed High? How many fireflies?), and orchestrates the application logic.
2.  **HTML5 Canvas (The Painter)**: Handles the high-performance animation. Vue tells the Canvas *what* to draw, and the Canvas redraws every visible firefly on each frame.

This separation ensures the UI remains responsive while the fireflies are animating.

---

## Component Breakdown

Think of components as Lego blocks. Each one has a specific job.

### 1. `App.vue` (The Conductor)
This is the root component. It holds the **Source of Truth** for the entire application:
-   **Settings**, from `useSettings`: `mode`, `speedLevel`, `countLevel`, `sizeLevel`, `color`, `background` and `sound`.
-   **Which panel is open**: sound, background, settings, about, or none. Only one can be open at a time.
-   **Whether the controls are hidden**, and whether to show a mode's hint, which stays until the first click or tap in that mode.

**How it connects:**
It passes these values **down** to its children as **props** (read-only data). When the user picks an option in a panel, it emits an **event** back **up** to `App.vue`, which updates the setting.

The speed, count and size settings are *indexes* (0 = low, 1 = default, 2 = high) into the `*_LEVELS` arrays in `src/constants/constants.js`, which hold the real values.

`App.vue` also sets a CSS variable, `--accent`, to the current firefly color, so the whole interface can use it.

### 2. `FirefliesCanvas.vue` (The Engine)
This is where the magic happens. It doesn't use HTML elements for fireflies (which would be too slow). Instead, it uses a `<canvas>` element.

**Key Concepts:**
-   **The Loop (`animate`)**: A function that runs ~60 times per second using `requestAnimationFrame`. In every frame, it:
    1.  Calculates the new position of every firefly.
    2.  Clears the entire screen.
    3.  Draws every firefly as a glowing circle.
-   **Reactivity**: It passes its props to `useFireflies`, which uses Vue's **`watch`** feature. When `App.vue` changes a prop (like `countLevel`), a watcher detects this change and immediately adds or removes fireflies to match the new count.
-   **Input**: It uses `usePointer` to handle mouse and touch events. With a mouse, moving attracts and clicking scatters. On touch, holding attracts and releasing scatters. Browsers also fire a synthetic click after a tap, so clicks arriving within half a second of a touch ending are ignored.
-   **Modes**: In **Drift**, fireflies fly freely. In **Life**, they play Conway's Game of Life, and a click or tap releases a glider or spaceship instead of scattering. Switching fades one mode into the other over 1.5 seconds, and only visible modes are updated.

### 3. `BackgroundCanvas.vue` (The Scenery)
A second canvas, behind the fireflies, showing the mangrove forest, a canopy of treetops, the night sky or plain black. It is still, so it costs nothing per frame. The nearest trees are not on it: `FirefliesCanvas` draws those, so fireflies can pass behind them. See [Background](#background).

### 4. `FirefliesPanel.vue` (The Steering Wheel)
A button that opens a panel for how the fireflies look and move: population, speed, size and color.
-   It uses a **loop (`v-for`)** over a `ROWS` list to render its settings. `OptionIcon.vue` draws each option as a picture, such as more dots, a bigger circle or a color swatch.
-   Each row is a group of real radio inputs, visually hidden inside their labels. That gives arrow-key and screen-reader support for free.
-   It emits a `change` event with the setting's name and new value.

### 5. `SoundPanel.vue` and `ScenePanel.vue` (The Night)
Two buttons, each opening a panel of named choices. Scene holds the mode and the background. The speaker icon also shows whether sound is on. Both are built on `ChoicePanel.vue`, which holds the button, the panel and the radio inputs, in one or more groups. The panel is as wide as its choices need, or the full width on phones.

### 6. `InfoPanel.vue` (The Story)
A button that opens a short note about the project. It fetches the repo's star count from the GitHub API the first time it is opened.

### 7. Shared pieces
-   **`ControlButton.vue`**: The round icon button used by all four panels, with a `Tooltip.vue`.
-   **`PanelTransition.vue`**: The open and close animation, using Vue's `Transition`.

---

## Logic Reuse (Composables)

Instead of putting all logic inside components, we extract common logic into reusable functions (files in `src/composables/`). This keeps components clean.

-   **`useCanvas.js`**: Handles resizing the canvas when the window size changes. It listens for the `resize` event and updates width/height. On high-DPI screens it gives the canvas extra pixels (up to 2x) so it stays sharp, while all positions stay in CSS pixels.
-   **`useFireflies.js`**: Manages the *data* of the fireflies array. It creates fireflies with random position, depth, drift and flash timing, and responds to changes in population, size, color and window size.
-   **`useLife.js`**: Manages the Game of Life board: creating it when first needed, starting over, and responding to changes in settings and window size.
-   **`usePointer.js`**: Tracks the mouse or finger that attracts fireflies, and reports clicks and touch releases.
-   **`useSound.js`**: Plays the chosen night sound with the Web Audio API. See [Sound](#sound).
-   **`useBackground.js`**: Has the chosen background painted, and painted again when the window changes size.
-   **`useTrees.js`**: Fades the nearest trees in and out, and draws them shifted by the view.
-   **`useSettings.js`**: Holds the settings and saves them to `localStorage`. Saved values that are no longer valid fall back to the defaults.
-   **`useIdle.js`**: Reports when nothing has happened for 4 seconds, so `App.vue` can hide the controls. It never reports idle while a panel is open or a control is in use.
-   **`useEscapeKey.js`**: Runs a callback when Escape is pressed, used to close the open panel.

These parts are plain JavaScript with no Vue in them:

-   **`src/simulation/firefly.js`**: The physics engine. It creates fireflies and contains the math for:
    -   **Attraction**: Moving towards the mouse.
    -   **Repulsion**: Scattering away when clicked.
    -   **Drift**: Moving each firefly along its own gently curving path.
    -   **Flashing**: Brightening and dimming each firefly on its own clock.
-   **`src/simulation/view.js`**: The viewpoint, whose movement creates the parallax.
-   **`src/simulation/life.js`**: The Game of Life board and its rules.
-   **`src/rendering/drawFireflies.js`**: Draws the fireflies and their glow onto the canvas.
-   **`src/rendering/paintMangrove.js`**, **`paintCanopy.js`**, **`paintSky.js`** and **`paintNone.js`**: Paint the backgrounds.
-   **`src/rendering/brush.js`**: Leaf and limb shapes shared by the two forests.

The firefly array is deliberately **not** reactive. It changes on every frame and only the canvas reads it, so having Vue track it would cost time for no benefit.

---

## Background

The backgrounds are drawn by code, so there are no images to download. The mangrove forest is modelled on the Sundarbans and seen by a firefly at mid-height: near trunks pass right through the view, and only far trees show the ground. The canopy is what you would see lying on the forest floor, with trunks rising into dense leaves.

-   **Painting**: Each forest has thousands of leaves and can take a second or two. A [web worker](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API) (`src/rendering/backgroundWorker.js`) paints it off the main thread, so the fireflies move from the start. Browsers that can't do this paint it on the main thread, with a short pause.
-   **Layers**: A background is one or more pictures. The first is solid. The mangrove and the canopy have two more, see-through, each with a `depth` among the fireflies. On every frame, fireflies and trees are drawn from far to near.
-   **Room to slide**: Pictures reach a little past the screen (`OVERSCAN`), so moving trees never show an edge.
-   **Fading**: Each finished picture fades in over the one before it.
-   **Resizing**: The picture is stretched to cover the window until a new one is ready. Small height changes are ignored, because phones make them whenever their toolbars come and go.
-   **Same forest every time**: Everything is placed at random, but from a fixed seed, so a screen size always gets the same trees.

How the forests are drawn is covered in the [internals guide](./PHYSICS_&_CANVAS_INTERNALS.md). To add a background, add it to `BACKGROUNDS`, `PAINTERS` in `paintBackground.js`, `ScenePanel.vue` and `OptionIcon.vue`.

---

## Sound

Two one-minute recordings of crickets, in `public/sounds/`, can play in the background. Field is the default. A recording is only downloaded when it is about to play, so nothing is fetched before the first interaction or while the choice is None.

-   **Starting**: Browsers block sound until the first click, tap or key press. The chosen sound starts then.
-   **Looping**: `src/utils/loop.js` blends the last 4 seconds of a recording into its start, so you can't hear where it repeats.
-   **Fading**: Sounds fade in, out and into each other over about 2 seconds.
-   **Resting**: Audio is suspended while the tab is hidden, and after sound is turned off.

The recordings are public domain (CC0), from Freesound: [Field](https://freesound.org/s/175020) by sengjinn and [Pond](https://freesound.org/s/481883) by parret. To remove one, delete its file and its entries in `SOUNDS`, `SOUND_FILES` and `SoundPanel.vue`. Anyone who had chosen it goes back to silence.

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
Example, simplified from `PanelTransition.vue` and its use:
```html
<Transition
  enter-active-class="transition duration-300"
  enter-from-class="opacity-0 scale-95"
>
  <div v-if="isOpen">...</div>
</Transition>
```
When `isOpen` becomes `true`, Vue adds the classes to animate the panel appearing smoothly.

---

## The Physics (Simplified)

This describes Drift. Life is covered in the [internals guide](./PHYSICS_&_CANVAS_INTERNALS.md).

Each firefly is an object: `{ x, y, dx, dy, vx, vy, ... }`.

**In every frame:**
1.  **Movement**: We add the drift (`dx`, `dy`), whose direction slowly wanders, and any scatter velocity (`vx`, `vy`) to position (`x`, `y`).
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
