/**
 * Prepares a recording for seamless looping by blending its end into its start.
 * Changes the buffer in place.
 * @param {AudioBuffer} buffer
 * @param {number} blend - Seconds of overlap
 * @returns {number} Where the loop should jump back to the start, in seconds
 */
export const blendEnds = (buffer, blend) => {
  const overlap = Math.min(Math.floor(blend * buffer.sampleRate), Math.floor(buffer.length / 2))
  if (overlap <= 0) return buffer.length / buffer.sampleRate

  const loopLength = buffer.length - overlap

  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel)
    for (let i = 0; i < overlap; i++) {
      // Sine and cosine keep the loudness steady while the two overlap
      const angle = ((i / overlap) * Math.PI) / 2
      samples[i] = samples[i] * Math.sin(angle) + samples[loopLength + i] * Math.cos(angle)
    }
  }
  return loopLength / buffer.sampleRate
}
