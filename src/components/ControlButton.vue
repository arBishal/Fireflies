<script setup>
import Tooltip from './Tooltip.vue'

defineProps({
  label: { type: String, required: true },
  isOpen: { type: Boolean, required: true },
  panelId: { type: String, required: true },
})

defineEmits(['toggle'])
</script>

<template>
  <Tooltip :text="label" position="bottom" :disabled="isOpen">
    <button
      class="flex size-11 cursor-pointer items-center justify-center rounded-full transition duration-300 hover:text-(--accent) active:scale-90"
      :class="isOpen ? 'text-(--accent)' : 'text-neutral-100'"
      :aria-label="label"
      :aria-expanded="isOpen"
      :aria-controls="panelId"
      @click="$emit('toggle')"
    >
      <slot></slot>
    </button>
  </Tooltip>
</template>
