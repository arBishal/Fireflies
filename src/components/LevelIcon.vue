<script setup>
// Draws a setting's level as a picture: more dots, more chevrons, or a bigger circle
defineProps({
  kind: { type: String, required: true }, // countLevel, speedLevel or sizeLevel
  level: { type: Number, required: true }, // 0, 1 or 2
})

const DOTS = [
  [[12, 12]],
  [[12, 7], [7, 16], [17, 16]],
  [[7, 5], [17, 5], [12, 12], [4, 13], [20, 13], [8, 20], [17, 20]],
]
const CHEVRONS = [[12], [9, 15], [6, 12, 18]]
const RADII = [2.5, 5, 8]
</script>

<template>
  <svg viewBox="0 0 24 24" class="size-5" aria-hidden="true">
    <g v-if="kind === 'countLevel'" fill="currentColor">
      <circle v-for="[x, y] in DOTS[level]" :key="`${x}-${y}`" :cx="x" :cy="y" r="2" />
    </g>
    <g
      v-else-if="kind === 'speedLevel'"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path v-for="x in CHEVRONS[level]" :key="x" :d="`M${x - 2.5} 6.5l5 5.5l-5 5.5`" />
    </g>
    <circle v-else cx="12" cy="12" :r="RADII[level]" fill="currentColor" />
  </svg>
</template>
