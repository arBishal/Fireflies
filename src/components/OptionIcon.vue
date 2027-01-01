<script setup>
import { NoSymbolIcon, SpeakerXMarkIcon } from '@heroicons/vue/24/outline'
import { BACKGROUNDS, MODES, SOUNDS } from '../constants/constants.js'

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
  <SpeakerXMarkIcon v-if="value === SOUNDS.OFF" class="size-5" aria-hidden="true" />
  <NoSymbolIcon v-else-if="value === BACKGROUNDS.NONE" class="size-5" aria-hidden="true" />
  <svg
    v-else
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
    <template v-else-if="setting === 'sound'">
      <!-- Field: blades of grass. Pond: ripples. -->
      <path
        v-if="value === SOUNDS.FIELD"
        d="M4 20c1-4 1-7-1-10M9 20c0-6 1-11 4-16M14 20c0-4 1-7 4-10M20 20c-1-2-1-4 1-6"
      />
      <path
        v-else
        d="M3 8c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0s3-1.5 4.5 0s3 1.5 4.5 0M3 15c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0s3-1.5 4.5 0s3 1.5 4.5 0"
      />
    </template>
    <template v-else-if="setting === 'background'">
      <!-- Mangrove: a tree on its spreading roots. Canopy: trunks rising to an opening. Sky: a moon. -->
      <path
        v-if="value === BACKGROUNDS.MANGROVE"
        d="M7 13a4 4 0 0 1-.8-7.9a6 6 0 0 1 11.6 0a4 4 0 0 1-.8 7.9zM12 9v12M12 15c-.5 3.5-4 2.5-5.5 6M12 15c.5 3.5 4 2.5 5.5 6"
      />
      <path
        v-else-if="value === BACKGROUNDS.CANOPY"
        d="M3 3l5.5 5.5M21 3l-5.5 5.5M3 21l5.5-5.5M21 21l-5.5-5.5M12 7a2.6 2.6 0 0 1 4.2 1.8a2.6 2.6 0 0 1 0 5.4a2.6 2.6 0 0 1-4.2 2.8a2.6 2.6 0 0 1-4.2-2.8a2.6 2.6 0 0 1 0-5.4a2.6 2.6 0 0 1 4.2-1.8z"
      />
      <path v-else d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
    </template>
    <template v-else-if="setting === 'speedLevel'">
      <path v-for="x in CHEVRONS[value]" :key="x" :d="`M${x - 2.5} 6.5l5 5.5l-5 5.5`" />
    </template>
    <circle v-else-if="setting === 'color'" cx="12" cy="12" r="9.5" :fill="value" stroke="none" />
    <circle v-else cx="12" cy="12" :r="RADII[value]" fill="currentColor" stroke="none" />
  </svg>
</template>
