import type { Mission as MissionFromApi, SearchResult, Utterance } from '../api/types'

/** A recording with its transcript. Built into the site, so it works without the API. */
export type Mission = Omit<MissionFromApi, 'site'> & {
  site: string // the id of the landing site
  waveform: number[] // how loud each part of the recording is, 0 to 100
  utterances: Utterance[] // in order of time
}

// Every file in the folder, in order: Apollo 11, 12, 14, 15, 16 and 17.
export const MISSIONS = Object.values(
  import.meta.glob<Mission>('../../../data/out/missions/*.json', { eager: true, import: 'default' }),
)

export const getMission = (id: string | null) => MISSIONS.find((mission) => mission.id === id)
export const missionAt = (siteId: string | undefined) =>
  MISSIONS.find((mission) => mission.site === siteId)

/** How many lines have been said after this many seconds. */
export function linesSaid({ utterances }: Mission, seconds: number): number {
  return utterances.findLastIndex(({ time }) => time <= seconds) + 1
}

const wordsIn = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

/**
 * Lines that contain every word, or a word that starts like it. Simpler than the API's search
 * (which also knows that "landing" and "landed" belong together), but it needs no server.
 */
export function searchLines(typed: string): SearchResult[] {
  const wanted = wordsIn(typed)
  if (wanted.length === 0) return []
  return MISSIONS.flatMap((mission) =>
    mission.utterances
      .filter(({ text }) => {
        const said = wordsIn(text)
        return wanted.every((word) => said.some((other) => other.startsWith(word)))
      })
      .map(({ time, speaker, text }) => ({
        mission: mission.id,
        mission_title: mission.title,
        site: mission.site,
        time,
        mission_time: mission.start + time,
        speaker_name: mission.speakers[speaker].name,
        snippet: text,
      })),
  )
    .sort((a, b) => a.snippet.length - b.snippet.length) // in a short line, the word matters more
    .slice(0, 20)
}
