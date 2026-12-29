<script setup>
import { MODES } from '../constants/constants.js'

// Draws a setting's option as a picture
defineProps({
  setting: { type: String, required: true }, // Key in useSettings
  value: { type: [Number, String], required: true },
})

const DOTS = [
  [[12, 12]],
  [
    [12, 7],
    [7, 16],
    [17, 16],
  ],
  [
    [7, 5],
    [17, 5],
    [12, 12],
    [4, 13],
    [20, 13],
    [8, 20],
    [17, 20],
  ],
]
const CHEVRONS = [[12], [9, 15], [6, 12, 18]]
const RADII = [2.5, 5, 8]
const GLIDER = [
  [12, 5],
  [19, 12],
  [5, 19],
  [12, 19],
  [19, 19],
]
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    class="size-5"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-if="setting === 'mode'">
      <!-- Drift: a wandering path. Life: a glider. -->
      <path v-if="value === MODES.DRIFT" d="M3 16c2.5-9 6.5-9 9-4s6.5 5 9-4" />
      <g v-else fill="currentColor" stroke="none">
        <circle v-for="[x, y] in GLIDER" :key="`${x}-${y}`" :cx="x" :cy="y" r="2.25" />
      </g>
    </template>
    <g v-else-if="setting === 'countLevel'" fill="currentColor" stroke="none">
      <circle v-for="[x, y] in DOTS[value]" :key="`${x}-${y}`" :cx="x" :cy="y" r="2" />
    </g>
    <template v-else-if="setting === 'speedLevel'">
      <path v-for="x in CHEVRONS[value]" :key="x" :d="`M${x - 2.5} 6.5l5 5.5l-5 5.5`" />
    </template>
    <circle v-else cx="12" cy="12" :r="RADII[value]" fill="currentColor" stroke="none" />
  </svg>
</template>
