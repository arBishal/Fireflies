<script setup>
import { useId } from 'vue'
import { SpeakerWaveIcon, SpeakerXMarkIcon } from '@heroicons/vue/24/outline'
import { SOUNDS } from '../constants/constants.js'
import ControlButton from './ControlButton.vue'
import OptionIcon from './OptionIcon.vue'
import PanelTransition from './PanelTransition.vue'

defineProps({
  sound: { type: String, required: true }, // One of SOUNDS
  isOpen: { type: Boolean, required: true },
})

const emit = defineEmits(['toggle', 'change'])

const panelId = useId()

const OPTIONS = [
  { label: 'Off', value: SOUNDS.OFF },
  { label: 'Field', value: SOUNDS.FIELD },
  { label: 'Pond', value: SOUNDS.POND },
]
</script>

<template>
  <ControlButton label="Sound" :is-open="isOpen" :panel-id="panelId" @toggle="emit('toggle')">
    <SpeakerXMarkIcon v-if="sound === SOUNDS.OFF" class="size-7" />
    <SpeakerWaveIcon v-else class="size-7" />
  </ControlButton>

  <PanelTransition>
    <div
      v-if="isOpen"
      :id="panelId"
      role="radiogroup"
      aria-label="Sound"
      class="absolute top-full right-0 mt-2 flex w-[calc(100vw-2rem)] origin-top-right gap-1 rounded-md border border-neutral-100/15 bg-black/80 p-2 text-neutral-100 backdrop-blur-md sm:w-64"
    >
      <label
        v-for="option in OPTIONS"
        :key="option.value"
        class="flex flex-1 cursor-pointer flex-col items-center gap-1.5 rounded-md py-3 text-sm transition-colors duration-300"
        :class="
          sound === option.value
            ? 'bg-neutral-100/10 text-neutral-100'
            : 'text-neutral-100/50 hover:text-neutral-100'
        "
      >
        <input
          type="radio"
          class="sr-only"
          :name="panelId"
          :checked="sound === option.value"
          @change="emit('change', option.value)"
        />
        <OptionIcon setting="sound" :value="option.value" />
        {{ option.label }}
      </label>
    </div>
  </PanelTransition>
</template>
