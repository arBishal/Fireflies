<script setup>
import { useId } from 'vue'
import ControlButton from './ControlButton.vue'
import OptionIcon from './OptionIcon.vue'
import PanelTransition from './PanelTransition.vue'

// A button that opens a panel of named choices. The slot is the button's icon.
defineProps({
  label: { type: String, required: true },
  groups: { type: Array, required: true }, // [{ key, label, options: [{ label, value }] }], key as in useSettings
  settings: { type: Object, required: true },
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
    <!-- As wide as its choices need, or the whole width on phones -->
    <div
      v-if="isOpen"
      :id="panelId"
      role="group"
      :aria-label="label"
      class="absolute top-full right-0 mt-2 max-h-[calc(100dvh-5.5rem)] w-[calc(100vw-2rem)] origin-top-right space-y-3 overflow-y-auto rounded-md border border-neutral-100/15 bg-black/80 p-3 text-neutral-100 backdrop-blur-md sm:w-max"
    >
      <div v-for="group in groups" :key="group.key" role="radiogroup" :aria-label="group.label">
        <!-- A lone group is already named by the button -->
        <p v-if="groups.length > 1" class="px-2 pb-1 text-neutral-100/80" aria-hidden="true">
          {{ group.label }}
        </p>
        <!-- Every choice is as wide as the widest -->
        <div class="grid auto-cols-fr grid-flow-col gap-1">
          <label
            v-for="option in group.options"
            :key="option.value"
            class="flex cursor-pointer flex-col items-center gap-1.5 rounded-md px-1 py-3 text-sm transition-colors duration-300 sm:px-4"
            :class="
              settings[group.key] === option.value
                ? 'bg-neutral-100/10 text-neutral-100'
                : 'text-neutral-100/50 hover:text-neutral-100'
            "
          >
            <input
              type="radio"
              class="sr-only"
              :name="`${panelId}-${group.key}`"
              :checked="settings[group.key] === option.value"
              @change="emit('change', group.key, option.value)"
            />
            <OptionIcon :setting="group.key" :value="option.value" />
            {{ option.label }}
          </label>
        </div>
      </div>
    </div>
  </PanelTransition>
</template>
