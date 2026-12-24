# Fireflies

Interactive firefly simulation: fireflies drift and pulse, are attracted to the cursor, and scatter on click. On touch, holding attracts and releasing scatters. Vue 3 (`<script setup>`, plain JS), Canvas 2D, Tailwind 4, Vite. Client-only.

Current work and task order: `docs/PLAN.md` (gitignored, local only). Tick tasks off there as they are finished.

## Commands

`npm run dev` | `npm run build` | `npm run format` (Prettier, rewrites all of `src/`)

There are no tests or linter. Verify with a build and by looking at it in the browser.

## Architecture

- `App.vue` owns the settings and passes them to `FirefliesCanvas`. `ControlBar` keeps its own copy and only emits changes, so new defaults must be set in both.
- Speed, count and size settings are **indexes** into the `*_LEVELS` arrays in `constants/constants.js`, not values. Tuning numbers live there too.
- `FirefliesCanvas.vue` runs the rAF loop and input listeners, using:
  - `useFireflies`: population, creation, reactions to setting changes and resizes
  - `useFireflyPhysics`: pointer state, per-frame update, drawing
  - `useCanvas`: canvas sizing
- On a firefly, `dx/dy` is its permanent drift; `vx/vy` is the decaying impulse from a click.

## Gotchas

- Motion is per frame, not time-based, so it runs faster on high-refresh displays.
- Edges: x bounces, y wraps.
- Move/touch listeners are on `window`, click is on the canvas. `ControlBar` stops propagation so using it doesn't disturb the fireflies; new overlay UI needs the same.
- Browsers fire a synthetic click after a tap; `touchHandled` in `FirefliesCanvas` stops it scattering twice.
- The guides in `docs/` describe behaviour and constants in detail. Update them in the same change when either moves.
