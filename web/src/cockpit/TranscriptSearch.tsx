import { useEffect, useState } from 'react'
import { searchTranscripts } from '../api/client'
import type { SearchResult } from '../api/types'
import { useMissionClock } from '../mission/missionClock'
import { useShipStore } from '../ship/shipStore'
import { getDestination } from '../world/destinations'
import { formatMissionTime } from './format'
import styles from './Comms.module.css'
import Icon from './Icon'

const WAIT_MS = 250 // search when the typing pauses, not after every letter

type Answer = { words: string; results: SearchResult[] | 'offline' }

export default function TranscriptSearch() {
  const [words, setWords] = useState('')
  const [answer, setAnswer] = useState<Answer | null>(null)
  const jumpTo = useMissionClock((state) => state.jumpTo)

  useEffect(() => {
    if (!words.trim()) return
    let outdated = false // a slow answer to an earlier search must not replace a newer one
    const timer = setTimeout(async () => {
      const results = await searchTranscripts(words).catch(() => 'offline' as const)
      if (!outdated) setAnswer({ words, results })
    }, WAIT_MS)
    return () => {
      outdated = true
      clearTimeout(timer)
    }
  }, [words])

  const open = ({ mission, time, site }: SearchResult) => {
    jumpTo(mission, time)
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
        {results === 'offline' && (
          <p>Search needs the MissionDeck API, and it isn't reachable right now.</p>
        )}
        {Array.isArray(results) && results.length === 0 && <p>Nobody said “{answer?.words}”.</p>}
      </div>
      {Array.isArray(results) && (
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
    </>
  )
}
