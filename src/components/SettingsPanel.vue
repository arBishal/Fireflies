<script setup>
import { useId } from 'vue'
import { AdjustmentsHorizontalIcon } from '@heroicons/vue/24/outline'
import { COLOR_OPTIONS, MODES } from '../constants/constants.js'
import ControlButton from './ControlButton.vue'
import OptionIcon from './OptionIcon.vue'
import PanelTransition from './PanelTransition.vue'

defineProps({
  settings: { type: Object, required: true },
  isOpen: { type: Boolean, required: true },
})

const emit = defineEmits(['toggle', 'change'])

const panelId = useId()

// Option order matches the *_LEVELS arrays in constants.js
const levels = (...labels) => labels.map((label, value) => ({ label, value }))

const ROWS = [
  {
    key: 'mode',
    label: 'Mode',
    options: [
      { label: 'Drift', value: MODES.DRIFT },
      { label: 'Life', value: MODES.LIFE },
    ],
  },
  { key: 'countLevel', label: 'Population', options: levels('Few', 'Some', 'Many') },
  { key: 'speedLevel', label: 'Speed', options: levels('Slow', 'Normal', 'Fast') },
  { key: 'sizeLevel', label: 'Size', options: levels('Small', 'Medium', 'Large') },
]

const optionClass = (isSelected) => [
  'flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors duration-300',
  isSelected
    ? 'bg-neutral-100/10 text-neutral-100'
    : 'text-neutral-100/50 hover:text-neutral-100',
]
</script>

<template>
  <ControlButton label="Settings" :is-open="isOpen" :panel-id="panelId" @toggle="emit('toggle')">
    <AdjustmentsHorizontalIcon class="size-7" />
  </ControlButton>

  <PanelTransition>
    <div
      v-if="isOpen"
      :id="panelId"
      role="group"
      aria-label="Settings"
      class="absolute top-full right-0 mt-2 max-h-[calc(100dvh-5.5rem)] overflow-y-auto w-[calc(100vw-2rem)] sm:w-72 origin-top-right space-y-1 rounded-md border border-neutral-100/15 bg-black/80 py-4 pr-4 pl-6 text-neutral-100 backdrop-blur-md"
    >
      <div
        v-for="row in ROWS"
        :key="row.key"
        role="radiogroup"
        :aria-label="row.label"
        class="flex items-center gap-1"
      >
        <span class="flex-1 text-neutral-100/80" aria-hidden="true">{{ row.label }}</span>
        <label
          v-for="option in row.options"
          :key="option.value"
          :title="option.label"
          :class="optionClass(settings[row.key] === option.value)"
        >
          <input
            type="radio"
            class="sr-only"
            :name="`${panelId}-${row.key}`"
            :aria-label="option.label"
            :checked="settings[row.key] === option.value"
            @change="emit('change', row.key, option.value)"
          />
          <OptionIcon :setting="row.key" :value="option.value" />
        </label>
      </div>

      <div role="radiogroup" aria-label="Color" class="flex items-center gap-1">
        <span class="flex-1 text-neutral-100/80" aria-hidden="true">Color</span>
        <label
          v-for="color in COLOR_OPTIONS"
          :key="color.value"
          :title="color.name"
          :class="optionClass(settings.color === color.value)"
        >
          <input
            type="radio"
            class="sr-only"
            :name="`${panelId}-color`"
            :aria-label="color.name"
            :checked="settings.color === color.value"
            @change="emit('change', 'color', color.value)"
          />
          <span class="size-4 rounded-full" :style="{ backgroundColor: color.value }"></span>
        </label>
      </div>
    </div>
  </PanelTransition>
</template>
