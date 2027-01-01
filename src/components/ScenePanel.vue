<script setup>
import { BACKGROUNDS, MODES } from '../constants/constants.js'
import ChoicePanel from './ChoicePanel.vue'

defineProps({
  settings: { type: Object, required: true },
  isOpen: { type: Boolean, required: true },
})

const emit = defineEmits(['toggle', 'change'])

const GROUPS = [
  {
    key: 'mode',
    label: 'Mode',
    options: [
      { label: 'Drift', value: MODES.DRIFT },
      { label: 'Life', value: MODES.LIFE },
    ],
  },
  {
    key: 'background',
    label: 'Background',
    options: [
      { label: 'Mangrove', value: BACKGROUNDS.MANGROVE },
      { label: 'Canopy', value: BACKGROUNDS.CANOPY },
      { label: 'Sky', value: BACKGROUNDS.SKY },
      { label: 'None', value: BACKGROUNDS.NONE },
    ],
  },
]
</script>

<template>
  <ChoicePanel
    label="Scene"
    :groups="GROUPS"
    :settings="settings"
    :is-open="isOpen"
    @toggle="emit('toggle')"
    @change="(key, value) => emit('change', key, value)"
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
