import { useSoundStore } from '../cockpit/soundStore'
import { useMissionClock } from './missionClock'
import { type Mission, getMission } from './missions'

// Plays a mission recording, and keeps the mission clock the same as the sound. It lives
// outside the panels, so closing one doesn't stop the sound.

let audio: HTMLAudioElement | null = null
const setClock = useMissionClock.setState

function applyVolume(): void {
  if (!audio) return
  const { volume, recordingMuted } = useSoundStore.getState()
  audio.volume = volume
  audio.muted = recordingMuted
}
useSoundStore.subscribe(applyVolume)

function createAudio(): HTMLAudioElement {
  const element = new Audio()
  element.addEventListener('loadedmetadata', () => {
    // Someone may have picked a moment while the sound was still loading.
    element.currentTime = useMissionClock.getState().seconds
    setClock({ sound: 'ready' })
  })
  element.addEventListener('timeupdate', () => {
    if (useMissionClock.getState().sound === 'ready') setClock({ seconds: element.currentTime })
  })
  element.addEventListener('play', () => setClock({ playing: true }))
  element.addEventListener('pause', () => setClock({ playing: false }))
  element.addEventListener('error', () => setClock({ sound: 'failed', playing: false }))
  return element
}

/**
 * Downloads the whole recording first (about 4 MB). The website's host can't send just a part of a
 * file, and without that a browser can't jump to a later moment.
 */
async function loadSound(mission: Mission): Promise<void> {
  setClock({ sound: 'loading', playing: false })
  try {
    const response = await fetch(`/data/missions/${mission.audio}`)
    if (!response.ok) throw new Error(`The recording answered ${response.status}`)
    const file = await response.blob()
    if (useMissionClock.getState().missionId !== mission.id) return // another one was opened
    audio ??= createAudio()
    applyVolume()
    if (audio.src) URL.revokeObjectURL(audio.src)
    audio.src = URL.createObjectURL(file)
  } catch {
    if (useMissionClock.getState().missionId === mission.id) setClock({ sound: 'failed' })
  }
}

/** Gets a recording ready. If it is open already, only jumps to the moment, if there is one. */
export function openMission(mission: Mission, seconds?: number): void {
  if (useMissionClock.getState().missionId === mission.id) {
    if (seconds !== undefined) seek(seconds)
    return
  }
  audio?.pause()
  setClock({ missionId: mission.id, seconds: seconds ?? 0 })
  void loadSound(mission)
}

export function seek(seconds: number): void {
  const { missionId, sound } = useMissionClock.getState()
  const mission = getMission(missionId)
  if (!mission) return
  const wanted = Math.max(0, Math.min(mission.duration, seconds))
  if (audio && sound === 'ready') audio.currentTime = wanted
  setClock({ seconds: wanted })
}

/** What the Play button does: play, pause, or try again if the recording didn't load. */
export function pressPlay(): void {
  const { missionId, sound } = useMissionClock.getState()
  const mission = getMission(missionId)
  if (mission && sound === 'failed') void loadSound(mission)
  if (!audio || sound !== 'ready') return
  // A browser may refuse to start. Then no "play" event comes, and the button stays as it is.
  if (audio.paused) audio.play().catch(() => {})
  else audio.pause()
}

/** Back to silence, with nothing open. */
export function closeMission(): void {
  audio?.pause()
  audio = null
  setClock(useMissionClock.getInitialState())
}
