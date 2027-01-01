<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import BackgroundCanvas from './components/BackgroundCanvas.vue'
import BackgroundPanel from './components/BackgroundPanel.vue'
import FirefliesCanvas from './components/FirefliesCanvas.vue'
import InfoPanel from './components/InfoPanel.vue'
import SettingsPanel from './components/SettingsPanel.vue'
import SoundPanel from './components/SoundPanel.vue'
import { useBackground } from './composables/useBackground.js'
import { useEscapeKey } from './composables/useEscapeKey.js'
import { useIdle } from './composables/useIdle.js'
import { useSettings } from './composables/useSettings.js'
import { useSound } from './composables/useSound.js'
import { MODES } from './constants/constants.js'
import { canHover, isTouch } from './utils/media.js'
import { readStored, writeStored } from './utils/storage.js'

const settings = useSettings()
useSound(() => settings.sound)
const pictures = useBackground(() => settings.background)
const trees = computed(() => pictures.value.slice(1)) // The ones fireflies can pass behind
const selectedColors = computed(() => [settings.color])

// --- Panels ---

const openPanel = ref(null) // 'sound', 'background', 'settings', 'info' or null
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

const isUsingControls = () =>
  openPanel.value !== null ||
  controls.value.querySelector(':focus-visible') !== null ||
  (canHover && controls.value.querySelector(':hover') !== null)

const { isIdle } = useIdle({ isHeld: isUsingControls })

// --- How to interact ---

const GUIDES = {
  [MODES.DRIFT]: {
    hintKey: 'fireflies:hint-seen',
    hint: isTouch
      ? 'Hold to gather them. Let go to scatter.'
      : 'Move to attract them. Click to scatter.',
    instructions: isTouch
      ? 'They gather where you hold, and scatter when you let go.'
      : 'They gather where you linger, and scatter when you click.',
  },
  [MODES.LIFE]: {
    hintKey: 'fireflies:life-hint-seen',
    hint: isTouch ? 'Tap to release a traveller.' : 'Click to release a traveller.',
    instructions: isTouch
      ? 'Neighbors decide who glows, as in Conway’s Game of Life. Tap to release a traveller.'
      : 'Neighbors decide who glows, as in Conway’s Game of Life. Click to release a traveller.',
  },
}

const guide = computed(() => GUIDES[settings.mode])

// Each mode shows its hint until the first click or tap
const seenHints = reactive(
  Object.fromEntries(Object.values(GUIDES).map(({ hintKey }) => [hintKey, !!readStored(hintKey)])),
)
const showHint = computed(() => !seenHints[guide.value.hintKey])

const dismissHint = () => {
  if (!showHint.value) return
  seenHints[guide.value.hintKey] = true
  writeStored(guide.value.hintKey, true)
}
</script>

<template>
  <main :style="{ '--accent': settings.color }">
    <BackgroundCanvas :image="pictures[0]?.image" />
    <FirefliesCanvas
      :mode="settings.mode"
      :speed-level="settings.speedLevel"
      :count-level="settings.countLevel"
      :size-level="settings.sizeLevel"
      :selected-colors="selectedColors"
      :trees="trees"
      @interact="dismissHint"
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
        {{ guide.hint }}
      </p>
    </Transition>

    <!-- Stopping pointermove keeps fireflies from chasing the cursor behind the controls -->
    <div
      ref="controls"
      class="fixed top-4 right-4 z-40 flex gap-1 transition-opacity duration-700"
      :class="{ 'pointer-events-none opacity-0': isIdle }"
      @pointermove.stop
    >
      <SoundPanel
        :is-open="openPanel === 'sound'"
        :sound="settings.sound"
        @toggle="togglePanel('sound')"
        @change="(sound) => (settings.sound = sound)"
      />
      <BackgroundPanel
        :is-open="openPanel === 'background'"
        :background="settings.background"
        @toggle="togglePanel('background')"
        @change="(background) => (settings.background = background)"
      />
      <SettingsPanel
        :is-open="openPanel === 'settings'"
        :settings="settings"
        @toggle="togglePanel('settings')"
        @change="(key, value) => (settings[key] = value)"
      />
      <InfoPanel
        :is-open="openPanel === 'info'"
        :instructions="guide.instructions"
        @toggle="togglePanel('info')"
      />
    </div>
  </main>
</template>
