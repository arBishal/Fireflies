# Fireflies

Interactive firefly simulation: fireflies drift and pulse, are attracted to the cursor, and scatter on click. On touch, holding attracts and releasing scatters. A second mode, Life, plays Conway's Game of Life on a hidden grid. Vue 3 (`<script setup>`, plain JS), Canvas 2D, Tailwind 4, Vite. Client-only.

Current work and task order: `docs/PLAN.md` (gitignored, local only). Tick tasks off there as they are finished.

## Commands

`npm run dev` | `npm run build` | `npm run format` (Prettier, rewrites all of `src/`)

There are no tests or linter. Verify with a build and by looking at it in the browser.

## Architecture

- `App.vue` owns all state: settings (`useSettings`, saved to localStorage and validated on load), which panel is open, idle hiding (`useIdle`) and the hint for each mode. `SoundPanel`, `ScenePanel` (mode and background; both built on `ChoicePanel`), `FirefliesPanel` and `InfoPanel` only take props and emit.
- `--accent` is the current firefly color, set in `App.vue`. Interface styling uses it.
- Speed, count and size settings are **indexes** into the `*_LEVELS` arrays in `constants/constants.js`, not values. Tuning numbers live there too. A new setting needs a default and a validator in `useSettings`.
- `useSound` plays the chosen recording from `public/sounds/`. It must not create an `AudioContext` before the first interaction, or browsers block it.
- `useBackground` (in `App.vue`) paints the chosen scene as pictures, back to front. The first goes to `BackgroundCanvas.vue`; the rest are trees that `FirefliesCanvas.vue` draws between the fireflies by depth (`useTrees`). It paints once in a worker (`rendering/backgroundWorker.js`), with a main-thread fallback. `rendering/paintMangrove.js` and `paintCanopy.js` are seeded: any new or removed `random`/`range` call moves every tree after it.
- `FirefliesCanvas.vue` runs the rAF loop, using:
  - `useFireflies`: population, creation, reactions to setting changes and resizes
  - `useLife`: the Life board, created the first time it is needed
  - `usePointer`: attraction point, clicks and touch releases
  - `useCanvas`: canvas sizing
  - `simulation/firefly.js`: creation and per-frame update. Keep it free of Vue and canvas; the 3D version will reuse it.
  - `simulation/view.js`: the moving viewpoint, for parallax in Drift. Same constraint.
  - `simulation/life.js`: Conway's rules and the board. Same constraint.
  - `rendering/drawFireflies.js`: drawing, with cached glow images
- On a firefly, `dx/dy` is its drift (constant speed, wandering direction); `vx/vy` is the decaying impulse from a click. `alpha` is derived from `phase`, its flash clock, so change `phase`, never `alpha`.
- A firefly's `depth` (0 far, 1 near) sets its size, light and speed. It appears at `x + view.x * depth`, so compare the pointer with that, not `x`. Life is flat.
- In Life there is a firefly per cell, lit or not. `lit` is the rule state; `alpha` eases towards it.

## Interface

The fireflies are the only bright thing on screen; the interface stays quiet and hides when idle. Aim for calm: soft glow, no decoration on controls. Nunito (Google Fonts) throughout. Touch targets are 44px. Choice panels take their width from their content, so they need no change when an option is added. Put `motion-safe:` on anything that moves or scales; fades are fine.

## Gotchas

- The firefly array is deliberately not reactive. Mutate it in place.
- Motion is scaled by `dt`, in 60fps frames (1 = 1/60s). Anything new that changes per frame must use it.
- Simulation coordinates are CSS pixels; the canvas backing store is scaled by `pixelRatio`.
- Edges: x bounces, y wraps.
- Cursor movement is tracked on `window`; clicks and touches are bound to the canvas, so overlay UI doesn't trigger them. The controls wrapper in `App.vue` also stops `pointermove`; put new overlay UI inside it.
- Browsers fire a synthetic click after a tap; `usePointer` ignores clicks right after a touch.
- The guides in `docs/` describe behaviour and constants in detail. Update them in the same change when either moves.
