<script setup>
import { ref, useId, watch } from 'vue'
import { InformationCircleIcon } from '@heroicons/vue/24/outline'
import { StarIcon } from '@heroicons/vue/24/solid'
import ControlButton from './ControlButton.vue'
import PanelTransition from './PanelTransition.vue'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  instructions: { type: String, required: true },
})

defineEmits(['toggle'])

const panelId = useId()
const starCount = ref(null)

const fetchStars = async () => {
  try {
    const res = await fetch('https://api.github.com/repos/arBishal/Fireflies')
    if (res.ok) starCount.value = (await res.json()).stargazers_count
  } catch {
    // The count is a nicety, so leave it out
  }
}

watch(
  () => props.isOpen,
  (isOpen) => {
    if (isOpen && starCount.value === null) fetchStars()
  },
)
</script>

<template>
  <ControlButton label="About" :is-open="isOpen" :panel-id="panelId" @toggle="$emit('toggle')">
    <InformationCircleIcon class="size-7" />
  </ControlButton>

  <PanelTransition>
    <section
      v-if="isOpen"
      :id="panelId"
      :aria-labelledby="`${panelId}-title`"
      class="absolute top-full right-0 mt-2 max-h-[calc(100dvh-5.5rem)] overflow-y-auto w-[calc(100vw-2rem)] sm:w-84 origin-top-right rounded-md border border-neutral-100/15 bg-black/80 px-6 pt-5 pb-3 text-neutral-100 backdrop-blur-md"
    >
      <h1 :id="`${panelId}-title`" class="text-2xl">Fireflies</h1>
      <div class="mt-3 space-y-3 leading-relaxed text-neutral-100/80">
        <p class="italic">
          Will you believe your eyes, if ten million fireflies lit up the world as you fall asleep?
        </p>
        <p>
          I would, once. But not now, as these luminous insects are sadly declining due to habitat
          loss, pollution, and light interference.
        </p>
        <p>
          A small tribute from nostalgia, fascination, and whimsy to the beautiful fireflies; a vain
          attempt to preserve the magic through code.
        </p>
      </div>
      <p class="mt-4 border-t border-neutral-100/15 pt-5 leading-relaxed text-neutral-100/80">
        {{ instructions }}
      </p>

      <div
        class="mt-4 flex items-center justify-between border-t border-neutral-100/15 pt-2 text-sm text-neutral-100/60"
      >
        <a
          href="https://dev.arbishal.com"
          target="_blank"
          rel="noopener"
          class="flex items-center underline-offset-4 hover:text-neutral-100 hover:underline"
        >
          Created by arBishal
        </a>
        <a
          href="https://github.com/arBishal/Fireflies"
          target="_blank"
          rel="noopener noreferrer"
          class="flex h-11 items-center gap-1 underline-offset-4 hover:text-neutral-100 hover:underline"
        >
          Source code
          <template v-if="starCount !== null">
            <StarIcon class="ml-1 size-4 text-(--accent)" aria-hidden="true" />
            {{ starCount }}
            <span class="sr-only">GitHub stars</span>
          </template>
        </a>
      </div>
    </section>
  </PanelTransition>
</template>
