import { vi } from 'vitest'

/** Plays nothing, but behaves like the browser's <audio>. Tests move its time themselves. */
export class FakeAudio extends EventTarget {
  static last: FakeAudio
  paused = true
  volume = 1
  muted = false
  currentTime = 0
  #src = ''

  constructor() {
    super()
    FakeAudio.last = this
  }
  get src() {
    return this.#src
  }
  set src(url: string) {
    this.#src = url
    this.dispatchEvent(new Event('loadedmetadata'))
  }
  async play() {
    this.paused = false
    this.dispatchEvent(new Event('play'))
  }
  pause() {
    this.paused = true
    this.dispatchEvent(new Event('pause'))
  }
  /** The sound has got to this moment. */
  reach(seconds: number) {
    this.currentTime = seconds
    this.dispatchEvent(new Event('timeupdate'))
  }
}

/** Call before opening a mission. Returns the pretend download. */
export function stubSound() {
  vi.stubGlobal('Audio', FakeAudio)
  URL.createObjectURL = () => 'blob:sound'
  URL.revokeObjectURL = () => {}
  const download = vi.fn<typeof fetch>(async () => new Response('sound'))
  vi.stubGlobal('fetch', download)
  return download
}
