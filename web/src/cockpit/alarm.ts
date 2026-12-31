/** Starts a soft two-tone alarm. Returns a function that stops it. */
export function startAlarm(): () => void {
  // Older browsers have no AudioContext; the warning on screen still shows.
  if (typeof AudioContext === 'undefined') return () => {}
  const audio = new AudioContext()
  const volume = audio.createGain()
  volume.gain.value = 0.05
  volume.connect(audio.destination)

  const tone = audio.createOscillator()
  tone.type = 'triangle'
  tone.connect(volume)
  tone.start()
  let high = false
  const swap = () => {
    high = !high
    tone.frequency.setValueAtTime(high ? 740 : 520, audio.currentTime)
  }
  swap()
  const timer = setInterval(swap, 350)

  return () => {
    clearInterval(timer)
    void audio.close()
  }
}
