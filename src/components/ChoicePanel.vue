<script setup>
import { useId } from 'vue'
import ControlButton from './ControlButton.vue'
import OptionIcon from './OptionIcon.vue'
import PanelTransition from './PanelTransition.vue'

// A button that opens a small panel for one setting. The slot is the button's icon.
defineProps({
  label: { type: String, required: true },
  setting: { type: String, required: true }, // Key in useSettings
  options: { type: Array, required: true }, // [{ label, value }]
  selected: { type: String, required: true },
  isOpen: { type: Boolean, required: true },
})

const emit = defineEmits(['toggle', 'change'])

const panelId = useId()
</script>

<template>
  <ControlButton :label="label" :is-open="isOpen" :panel-id="panelId" @toggle="emit('toggle')">
    <slot></slot>
  </ControlButton>

  <PanelTransition>
    <div
      v-if="isOpen"
      :id="panelId"
      role="radiogroup"
      :aria-label="label"
      class="absolute top-full right-0 mt-2 flex w-[calc(100vw-2rem)] origin-top-right gap-1 rounded-md border border-neutral-100/15 bg-black/80 p-2 text-neutral-100 backdrop-blur-md sm:w-64"
    >
      <label
        v-for="option in options"
        :key="option.value"
        class="flex flex-1 cursor-pointer flex-col items-center gap-1.5 rounded-md py-3 text-sm transition-colors duration-300"
        :class="
          selected === option.value
            ? 'bg-neutral-100/10 text-neutral-100'
            : 'text-neutral-100/50 hover:text-neutral-100'
        "
      >
        <input
          type="radio"
          class="sr-only"
          :name="panelId"
          :checked="selected === option.value"
          @change="emit('change', option.value)"
        />
        <OptionIcon :setting="setting" :value="option.value" />
        {{ option.label }}
      </label>
    </div>
  </PanelTransition>
</template>
