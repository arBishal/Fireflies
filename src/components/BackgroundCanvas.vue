<script setup>
import { ref, watch } from 'vue'
import { useBackground } from '../composables/useBackground.js'
import { BACKGROUNDS } from '../constants/constants.js'

const props = defineProps({
  background: {
    type: String,
    required: true,
    validator: (v) => Object.values(BACKGROUNDS).includes(v),
  },
})

const picture = useBackground(() => props.background)

// A new key makes a new canvas, so each picture fades in over the last
const pictureId = ref(0)
watch(picture, () => pictureId.value++, { flush: 'sync' })

const vPicture = {
  mounted(canvas, { value: image }) {
    canvas.width = image.width
    canvas.height = image.height
    canvas.getContext('2d').drawImage(image, 0, 0)
    image.close?.()
  },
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
      v-if="picture"
      :key="pictureId"
      v-picture="picture"
      class="pointer-events-none fixed inset-0 size-full object-cover"
      aria-hidden="true"
    ></canvas>
  </Transition>
</template>
