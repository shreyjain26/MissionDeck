import { useEffect, useRef, useState } from 'react'
import { fetchMission, fetchUtterances } from '../api/client'
import type { Mission, Utterance } from '../api/types'
import { useMissionClock } from '../mission/missionClock'
import { formatMissionTime } from './format'
import styles from './Comms.module.css'

const BEFORE = 30 // seconds of the recording to show before the chosen moment
const AFTER = 90

// What was said around the current mission time. Phase 6 turns this into chat messages.
export default function Transcript({ missionId }: { missionId: string }) {
  const seconds = useMissionClock((state) => state.seconds)
  const [mission, setMission] = useState<Mission | null>(null)
  const [lines, setLines] = useState<Utterance[]>([])

  useEffect(() => {
    let outdated = false
    const from = Math.max(0, seconds - BEFORE)
    Promise.all([fetchMission(missionId), fetchUtterances(missionId, from, seconds + AFTER)])
      .then(([newMission, newLines]) => {
        if (outdated) return
        setMission(newMission)
        setLines(newLines)
      })
      .catch(() => {}) // keep showing the lines we have
    return () => {
      outdated = true
    }
  }, [missionId, seconds])

  const currentLine = useRef<HTMLLIElement>(null)
  useEffect(() => {
    currentLine.current?.scrollIntoView({ block: 'center' })
  }, [lines])

  if (!mission) return null
  const current = lines.findLastIndex((line) => line.time <= seconds)
  return (
    <>
      <h3 className={styles.title}>{mission.title}</h3>
      <ol className={styles.lines}>
        {lines.map((line, i) => (
          <li
            key={`${line.time}-${line.text}`}
            ref={i === current ? currentLine : undefined}
            aria-current={i === current ? 'time' : undefined}
          >
            <span className={styles.source}>
              <span>{formatMissionTime(mission.start + line.time)}</span>
              <span>{mission.speakers[line.speaker].name}</span>
            </span>
            {line.text}
          </li>
        ))}
      </ol>
    </>
  )
}
