<script setup>
import { SpeakerWaveIcon, SpeakerXMarkIcon } from '@heroicons/vue/24/outline'
import { SOUNDS } from '../constants/constants.js'
import ChoicePanel from './ChoicePanel.vue'

defineProps({
  settings: { type: Object, required: true },
  isOpen: { type: Boolean, required: true },
})

const emit = defineEmits(['toggle', 'change'])

const GROUPS = [
  {
    key: 'sound',
    label: 'Sound',
    options: [
      { label: 'Field', value: SOUNDS.FIELD },
      { label: 'Pond', value: SOUNDS.POND },
      { label: 'None', value: SOUNDS.OFF },
    ],
  },
]
</script>

<template>
  <ChoicePanel
    label="Sound"
    :groups="GROUPS"
    :settings="settings"
    :is-open="isOpen"
    @toggle="emit('toggle')"
    @change="(key, value) => emit('change', key, value)"
  >
    <SpeakerXMarkIcon v-if="settings.sound === SOUNDS.OFF" class="size-7" />
    <SpeakerWaveIcon v-else class="size-7" />
  </ChoicePanel>
</template>
