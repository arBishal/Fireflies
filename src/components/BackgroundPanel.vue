<script setup>
import { BACKGROUNDS } from '../constants/constants.js'
import ChoicePanel from './ChoicePanel.vue'

defineProps({
  background: { type: String, required: true }, // One of BACKGROUNDS
  isOpen: { type: Boolean, required: true },
})

const emit = defineEmits(['toggle', 'change'])

const OPTIONS = [
  { label: 'Mangrove', value: BACKGROUNDS.MANGROVE },
  { label: 'Sky', value: BACKGROUNDS.SKY },
  { label: 'None', value: BACKGROUNDS.NONE },
]
</script>

<template>
  <ChoicePanel
    label="Background"
    setting="background"
    :options="OPTIONS"
    :selected="background"
    :is-open="isOpen"
    @toggle="emit('toggle')"
    @change="(value) => emit('change', value)"
  >
    <!-- A moon over hills, drawn to match Heroicons -->
    <svg
      viewBox="0 0 24 24"
      class="size-7"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path
        d="M2.5 19.5c2.5-6 4.5-9 6.5-9s4 3 6.5 9M13.6 15.2c1.2-1.8 2.2-2.7 3.4-2.7c1.7 0 3.1 2.6 4.5 7M2.5 19.5h19"
      />
      <circle cx="17" cy="6.25" r="2.25" />
    </svg>
  </ChoicePanel>
</template>
