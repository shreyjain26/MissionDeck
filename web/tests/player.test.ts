import { beforeEach, expect, test, vi } from 'vitest'
import { useSoundStore } from '../src/cockpit/soundStore'
import { useMissionClock } from '../src/mission/missionClock'
import { missionAt } from '../src/mission/missions'
import { openMission, pressPlay, seek } from '../src/mission/player'
import { FakeAudio, stubSound } from './fakeAudio'

const mission = missionAt('apollo11')!
const clock = () => useMissionClock.getState()
const ready = () => vi.waitFor(() => expect(clock().sound).toBe('ready'))
let download: ReturnType<typeof stubSound>
beforeEach(() => {
  download = stubSound()
})

test('the clock follows the sound', async () => {
  openMission(mission)
  expect(clock()).toMatchObject({ missionId: mission.id, seconds: 0, sound: 'loading' })
  await ready()
  expect(download).toHaveBeenCalledWith('/data/missions/apollo11-landing.opus')
  expect(clock().playing).toBe(false) // never by itself

  pressPlay()
  expect(clock().playing).toBe(true)
  FakeAudio.last.reach(12.5)
  expect(clock().seconds).toBe(12.5)
  pressPlay()
  expect(clock().playing).toBe(false)
  expect(FakeAudio.last.paused).toBe(true)
})

test('seeking moves the sound and the clock together, and stays inside the recording', async () => {
  openMission(mission)
  await ready()
  for (const [wanted, got] of [[100, 100], [-5, 0], [9999, mission.duration]]) {
    seek(wanted)
    expect([clock().seconds, FakeAudio.last.currentTime]).toEqual([got, got])
  }
})

test('a moment picked while loading is where the sound starts', async () => {
  openMission(mission, 500)
  pressPlay() // too early: does nothing
  seek(1_089)
  await ready()
  expect(FakeAudio.last.currentTime).toBe(1_089)
  expect(clock()).toMatchObject({ seconds: 1_089, playing: false })
})

test('opening the same recording again keeps your place, and loads nothing', async () => {
  openMission(mission)
  await ready()
  seek(300)
  openMission(mission)
  expect(clock().seconds).toBe(300)
  openMission(mission, 400)
  expect(FakeAudio.last.currentTime).toBe(400)
  expect(download).toHaveBeenCalledTimes(1)
})

test('when the download fails, Play tries again', async () => {
  download.mockRejectedValueOnce(new Error('offline'))
  openMission(mission)
  await vi.waitFor(() => expect(clock().sound).toBe('failed'))
  pressPlay()
  await ready()
  expect(download).toHaveBeenCalledTimes(2)
})

test('a file that the browser cannot play counts as failed', async () => {
  openMission(mission)
  await ready()
  FakeAudio.last.dispatchEvent(new Event('error'))
  expect(clock()).toMatchObject({ sound: 'failed', playing: false })
})

test('the volume and Mute reach the sound', async () => {
  useSoundStore.getState().setVolume(0.3)
  openMission(mission)
  await ready()
  expect(FakeAudio.last.volume).toBe(0.3)
  useSoundStore.getState().toggleRecording()
  expect(FakeAudio.last.muted).toBe(true)
  useSoundStore.getState().setVolume(0.6) // moving the slider means: I want to hear it
  expect(FakeAudio.last).toMatchObject({ volume: 0.6, muted: false })
})
