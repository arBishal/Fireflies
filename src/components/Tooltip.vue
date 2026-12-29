<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  text: {
    type: String,
    required: true,
  },
  position: {
    type: String,
    default: 'top', // top, bottom, left, right
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const isVisible = ref(false)

const showTooltip = () => {
  if (!props.disabled) isVisible.value = true
}

const hideTooltip = () => {
  isVisible.value = false
}

const positionClasses = computed(() => {
  switch (props.position) {
    case 'bottom':
      return 'top-full mt-2'
    case 'left':
      return 'right-full mr-4'
    case 'right':
      return 'left-full ml-4'
    default: // top
      return 'bottom-full mb-5'
  }
})
</script>

<template>
  <div
    class="relative inline-block"
    @mouseenter="showTooltip"
    @mouseleave="hideTooltip"
    @click="hideTooltip"
  >
    <slot></slot>
    <Transition
      enter-active-class="transition duration-200"
      enter-from-class="opacity-0 motion-safe:scale-95"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0 motion-safe:scale-95"
    >
      <div
        v-if="isVisible"
        :class="[
          'absolute left-1/2 -translate-x-1/2 z-50 px-2 py-1 text-xs text-neutral-100 bg-black/50 rounded-full whitespace-nowrap pointer-events-none',
          positionClasses,
        ]"
      >
        {{ text }}
      </div>
    </Transition>
  </div>
</template>
