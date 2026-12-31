<script setup>
import { PhotoIcon } from '@heroicons/vue/24/outline'
import { BACKGROUNDS } from '../constants/constants.js'
import ChoicePanel from './ChoicePanel.vue'

defineProps({
  background: { type: String, required: true }, // One of BACKGROUNDS
  isOpen: { type: Boolean, required: true },
})

const emit = defineEmits(['toggle', 'change'])

const OPTIONS = [
  { label: 'Sky', value: BACKGROUNDS.SKY },
  { label: 'Mangrove', value: BACKGROUNDS.MANGROVE },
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
    <PhotoIcon class="size-7" />
  </ChoicePanel>
</template>
