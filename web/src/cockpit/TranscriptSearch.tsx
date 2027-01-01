import { type ReactNode, useEffect, useState } from 'react'
import { searchTranscripts } from '../api/client'
import type { SearchResult } from '../api/types'
import { getMission, searchLines } from '../mission/missions'
import { openMission } from '../mission/player'
import { useShipStore } from '../ship/shipStore'
import { getDestination } from '../world/destinations'
import { formatMissionTime } from './format'
import styles from './Comms.module.css'
import Icon from './Icon'

const WAIT_MS = 250 // search when the typing pauses, not after every letter

type Answer = { words: string; results: SearchResult[] }

// Finds the moment when something was said. The children are shown while nobody is searching.
export default function TranscriptSearch({ children }: { children?: ReactNode }) {
  const [words, setWords] = useState('')
  const [answer, setAnswer] = useState<Answer | null>(null)

  useEffect(() => {
    if (!words.trim()) return
    let outdated = false // a slow answer to an earlier search must not replace a newer one
    const timer = setTimeout(async () => {
      // Without the API, search the transcript that is built into the site.
      const results = await searchTranscripts(words).catch(() => searchLines(words))
      if (!outdated) setAnswer({ words, results })
    }, WAIT_MS)
    return () => {
      outdated = true
      clearTimeout(timer)
    }
  }, [words])

  const open = ({ mission: id, time, site }: SearchResult) => {
    const mission = getMission(id)
    if (mission) openMission(mission, time)
    setWords('') // show the messages again
    const { orbiting, trip, flyTo } = useShipStore.getState()
    if ((trip?.destination ?? orbiting)?.id !== site) flyTo(getDestination(site))
  }

  const results = words.trim() ? answer?.results : undefined
  return (
    <>
      <label className={styles.search}>
        <span className={styles.title}>
          <Icon name="search" /> Transcript search
        </span>
        <input
          type="search"
          value={words}
          maxLength={100}
          placeholder="Tranquility"
          onChange={(event) => setWords(event.target.value)}
        />
      </label>
      <div role="status">
        {results?.length === 0 && <p>Nobody said “{answer?.words}”.</p>}
      </div>
      {results && (
        <ul className={styles.results}>
          {results.map((result) => (
            <li key={`${result.mission}-${result.time}-${result.snippet}`}>
              <button type="button" onClick={() => open(result)}>
                <span className={styles.source}>
                  <span>{formatMissionTime(result.mission_time)}</span>
                  <span>{result.speaker_name}</span>
                </span>
                {result.snippet}
              </button>
            </li>
          ))}
        </ul>
      )}
      {!words.trim() && children}
    </>
  )
}
