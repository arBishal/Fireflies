<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import FirefliesCanvas from './components/FirefliesCanvas.vue'
import InfoPanel from './components/InfoPanel.vue'
import SettingsPanel from './components/SettingsPanel.vue'
import { useEscapeKey } from './composables/useEscapeKey.js'
import { useIdle } from './composables/useIdle.js'
import { useSettings } from './composables/useSettings.js'
import { readStored, writeStored } from './utils/storage.js'

const HINT_KEY = 'fireflies:hint-seen'

const settings = useSettings()
const selectedColors = computed(() => [settings.color])

// --- Panels ---

const openPanel = ref(null) // 'settings', 'info' or null
const controls = ref(null)

const togglePanel = (name) => {
  openPanel.value = openPanel.value === name ? null : name
}

const closeOnOutsideClick = (e) => {
  if (!controls.value.contains(e.target)) openPanel.value = null
}

useEscapeKey(() => {
  if (!openPanel.value) return
  controls.value.querySelector('[aria-expanded="true"]')?.focus()
  openPanel.value = null
})

onMounted(() => document.addEventListener('click', closeOnOutsideClick))
onBeforeUnmount(() => document.removeEventListener('click', closeOnOutsideClick))

// --- Hiding when idle ---

// Touch screens keep :hover on the last thing tapped, so only trust it with a mouse
const canHover = window.matchMedia('(hover: hover)').matches

const isUsingControls = () =>
  openPanel.value !== null ||
  controls.value.querySelector(':focus-visible') !== null ||
  (canHover && controls.value.querySelector(':hover') !== null)

const { isIdle } = useIdle({ isHeld: isUsingControls })

// --- How to interact ---

const isTouch = window.matchMedia('(pointer: coarse)').matches

const hint = isTouch
  ? 'Hold to gather them. Let go to scatter.'
  : 'Move to attract them. Click to scatter.'

const instructions = isTouch
  ? 'They gather where you hold, and scatter when you let go.'
  : 'They gather where you linger, and scatter when you click.'

const showHint = ref(!readStored(HINT_KEY))

const dismissHint = () => {
  if (!showHint.value) return
  showHint.value = false
  writeStored(HINT_KEY, true)
}
</script>

<template>
  <main :style="{ '--accent': settings.color }">
    <FirefliesCanvas
      :speed-level="settings.speedLevel"
      :count-level="settings.countLevel"
      :size-level="settings.sizeLevel"
      :selected-colors="selectedColors"
      @scatter="dismissHint"
    />

    <Transition
      appear
      enter-active-class="transition-opacity delay-700 duration-1000"
      enter-from-class="opacity-0"
      leave-active-class="transition-opacity duration-700"
      leave-to-class="opacity-0"
    >
      <p
        v-if="showHint && !openPanel"
        class="pointer-events-none fixed inset-x-4 bottom-10 text-center text-lg text-neutral-100/80"
      >
        {{ hint }}
      </p>
    </Transition>

    <!-- Stopping pointermove keeps fireflies from chasing the cursor behind the controls -->
    <div
      ref="controls"
      class="fixed top-4 right-4 z-40 flex gap-1 transition-opacity duration-700"
      :class="{ 'pointer-events-none opacity-0': isIdle }"
      @pointermove.stop
    >
      <SettingsPanel
        :is-open="openPanel === 'settings'"
        :settings="settings"
        @toggle="togglePanel('settings')"
        @change="(key, value) => (settings[key] = value)"
      />
      <InfoPanel
        :is-open="openPanel === 'info'"
        :instructions="instructions"
        @toggle="togglePanel('info')"
      />
    </div>
  </main>
</template>
