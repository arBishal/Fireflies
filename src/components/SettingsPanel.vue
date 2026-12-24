<script setup>
import { useId } from 'vue'
import { AdjustmentsHorizontalIcon } from '@heroicons/vue/24/outline'
import { COLOR_OPTIONS } from '../constants/constants.js'
import ControlButton from './ControlButton.vue'
import LevelIcon from './LevelIcon.vue'
import PanelTransition from './PanelTransition.vue'

defineProps({
  settings: { type: Object, required: true },
  isOpen: { type: Boolean, required: true },
})

const emit = defineEmits(['toggle', 'change'])

const panelId = useId()

// Option order matches the *_LEVELS arrays in constants.js
const LEVEL_ROWS = [
  { key: 'countLevel', label: 'Population', options: ['Few', 'Some', 'Many'] },
  { key: 'speedLevel', label: 'Speed', options: ['Slow', 'Normal', 'Fast'] },
  { key: 'sizeLevel', label: 'Size', options: ['Small', 'Medium', 'Large'] },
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
        v-for="row in LEVEL_ROWS"
        :key="row.key"
        role="radiogroup"
        :aria-label="row.label"
        class="flex items-center gap-1"
      >
        <span class="flex-1 text-neutral-100/80" aria-hidden="true">{{ row.label }}</span>
        <label
          v-for="(option, index) in row.options"
          :key="option"
          :title="option"
          :class="optionClass(settings[row.key] === index)"
        >
          <input
            type="radio"
            class="sr-only"
            :name="`${panelId}-${row.key}`"
            :aria-label="option"
            :checked="settings[row.key] === index"
            @change="emit('change', row.key, index)"
          />
          <LevelIcon :kind="row.key" :level="index" />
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
