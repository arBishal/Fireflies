<script setup>
import { SpeakerXMarkIcon } from '@heroicons/vue/24/outline'
import { BACKDROPS, MODES, SOUNDS } from '../constants/constants.js'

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
      <!-- Drift: a wandering path. Sync: synchronized pulse rings. Life: a glider. -->
      <path v-if="value === MODES.DRIFT" d="M3 16c2.5-9 6.5-9 9-4s6.5 5 9-4" />
      <g v-else-if="value === MODES.SYNC">
        <circle cx="12" cy="12" r="2.25" fill="currentColor" stroke="none" />
        <path d="M8.2 8.2a5.4 5.4 0 0 0 0 7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6" />
        <path d="M5.2 5.5a9.2 9.2 0 0 0 0 13M18.8 5.5a9.2 9.2 0 0 1 0 13" />
      </g>
      <g v-else fill="currentColor" stroke="none">
        <circle v-for="[x, y] in GLIDER" :key="`${x}-${y}`" :cx="x" :cy="y" r="2.25" />
      </g>
    </template>
    <template v-else-if="setting === 'backdrop'">
      <!-- Night: crescent moon. Meadow: rolling hills with a quiet star. -->
      <path
        v-if="value === BACKDROPS.NIGHT"
        d="M17.5 14.5A6.5 6.5 0 0 1 9.5 6.5a6.5 6.5 0 1 0 8 8Z"
      />
      <g v-else>
        <path d="M3 18c3-4 6-4 9-1.5s6 1.5 9-2.5" />
        <path d="M3 20.5h18" />
        <circle cx="16.5" cy="7.5" r="1.4" fill="currentColor" stroke="none" />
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
    <template v-else-if="setting === 'speedLevel'">
      <path v-for="x in CHEVRONS[value]" :key="x" :d="`M${x - 2.5} 6.5l5 5.5l-5 5.5`" />
    </template>
    <circle v-else-if="setting === 'color'" cx="12" cy="12" r="9.5" :fill="value" stroke="none" />
    <circle v-else cx="12" cy="12" :r="RADII[value]" fill="currentColor" stroke="none" />
  </svg>
</template>
