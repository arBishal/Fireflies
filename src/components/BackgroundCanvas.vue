<script setup>
import { ref, watch } from 'vue'
import { OVERSCAN } from '../rendering/paintBackground.js'

const props = defineProps({
  image: { type: Object, default: null }, // Any CanvasImageSource, or null until one is ready
})

// A new key makes a new canvas, so each picture fades in over the last
const pictureId = ref(0)
watch(
  () => props.image,
  () => pictureId.value++,
  { flush: 'sync' },
)

const vPicture = {
  mounted(canvas, { value: image }) {
    canvas.width = image.width
    canvas.height = image.height
    canvas.getContext('2d').drawImage(image, 0, 0)
    image.close?.()
  },
}

const covering = {
  top: `${-OVERSCAN}px`,
  left: `${-OVERSCAN}px`,
  width: `calc(100% + ${OVERSCAN * 2}px)`,
  height: `calc(100% + ${OVERSCAN * 2}px)`,
}
</script>

<template>
  <!-- The old picture stays fully visible underneath until the new one has faded in -->
  <Transition
    enter-active-class="transition-opacity duration-1500"
    enter-from-class="opacity-0"
    leave-active-class="transition-opacity duration-1500"
  >
    <canvas
      v-if="image"
      :key="pictureId"
      v-picture="image"
      class="pointer-events-none fixed max-w-none object-cover"
      :style="covering"
      aria-hidden="true"
    ></canvas>
  </Transition>
</template>
