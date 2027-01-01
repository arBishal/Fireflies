import { onBeforeUnmount, onMounted, watch } from 'vue'
import { SOUND_CONFIG, SOUND_FILES } from '../constants/constants.js'
import { blendEnds } from '../utils/loop.js'

// Browsers only allow sound after one of these
const UNLOCK_EVENTS = ['click', 'touchend', 'keydown']

/**
 * Plays the chosen background sound on a loop, fading between choices.
 * Nothing is downloaded before the first interaction, or while sound is off.
 * @param {() => string} getSound - One of SOUNDS
 */
export function useSound(getSound) {
  const { VOLUME, FADE_SECONDS, BLEND_SECONDS } = SOUND_CONFIG
  const recordings = new Map() // Loaded once, then reused

  let context = null // Created on the first interaction
  let playing = null // { sound, source, gain }
  let suspendTimer = null

  const load = async (sound) => {
    const response = await fetch(SOUND_FILES[sound])
    if (!response.ok) throw new Error(`Could not load ${sound}`)
    const buffer = await context.decodeAudioData(await response.arrayBuffer())
    return { buffer, loopEnd: blendEnds(buffer, BLEND_SECONDS) }
  }

  const getRecording = (sound) => {
    if (!recordings.has(sound)) {
      const loading = load(sound)
      loading.catch(() => recordings.delete(sound)) // So choosing it again retries
      recordings.set(sound, loading)
    }
    return recordings.get(sound)
  }

  const fadeTo = (gain, volume) => {
    const now = context.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setTargetAtTime(volume, now, FADE_SECONDS / 4) // Practically there after 4 steps
  }

  const fadeOut = () => {
    if (!playing) return
    fadeTo(playing.gain, 0)
    playing.source.stop(context.currentTime + FADE_SECONDS * 1.5)
    playing = null
  }

  const fadeIn = (sound, { buffer, loopEnd }) => {
    const source = context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.loopEnd = loopEnd

    const gain = context.createGain()
    gain.gain.value = 0
    source.connect(gain).connect(context.destination)
    source.start()
    fadeTo(gain, VOLUME)
    playing = { sound, source, gain }
  }

  // Lets the device rest while there is nothing to hear
  const updateContext = () => {
    clearTimeout(suspendTimer)
    if (document.hidden) context.suspend()
    else if (SOUND_FILES[getSound()]) context.resume()
    else suspendTimer = setTimeout(() => context.suspend(), FADE_SECONDS * 2000)
  }

  const update = async () => {
    if (!context) return
    updateContext()

    const sound = getSound()
    if (playing?.sound === sound) return
    if (!SOUND_FILES[sound]) return fadeOut()

    try {
      const recording = await getRecording(sound)
      // The choice may have changed while loading
      if (!context || getSound() !== sound || playing?.sound === sound) return
      fadeOut()
      fadeIn(sound, recording)
    } catch {
      fadeOut() // The fireflies work fine without sound
    }
  }

  const unlock = () => {
    if (!SOUND_FILES[getSound()]) return
    context ??= new AudioContext()
    if (context.state !== 'running') context.resume()
    update()
  }

  const handleVisibility = () => {
    if (context) updateContext()
  }

  watch(getSound, () => {
    // Choosing a sound is an interaction, so this is allowed straight away
    if (!context && SOUND_FILES[getSound()]) context = new AudioContext()
    update()
  })

  onMounted(() => {
    UNLOCK_EVENTS.forEach((event) => document.addEventListener(event, unlock))
    document.addEventListener('visibilitychange', handleVisibility)
  })

  onBeforeUnmount(() => {
    UNLOCK_EVENTS.forEach((event) => document.removeEventListener(event, unlock))
    document.removeEventListener('visibilitychange', handleVisibility)
    clearTimeout(suspendTimer)
    context?.close()
    context = null
  })
}
