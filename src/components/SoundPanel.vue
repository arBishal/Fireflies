<script setup>
import { SpeakerWaveIcon, SpeakerXMarkIcon } from '@heroicons/vue/24/outline'
import { SOUNDS } from '../constants/constants.js'
import ChoicePanel from './ChoicePanel.vue'

defineProps({
  sound: { type: String, required: true }, // One of SOUNDS
  isOpen: { type: Boolean, required: true },
})

const emit = defineEmits(['toggle', 'change'])

const OPTIONS = [
  { label: 'Off', value: SOUNDS.OFF },
  { label: 'Field', value: SOUNDS.FIELD },
  { label: 'Pond', value: SOUNDS.POND },
]
</script>

<template>
  <ChoicePanel
    label="Sound"
    setting="sound"
    :options="OPTIONS"
    :selected="sound"
    :is-open="isOpen"
    @toggle="emit('toggle')"
    @change="(value) => emit('change', value)"
  >
    <SpeakerXMarkIcon v-if="sound === SOUNDS.OFF" class="size-7" />
    <SpeakerWaveIcon v-else class="size-7" />
  </ChoicePanel>
</template>
