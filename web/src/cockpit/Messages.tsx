import { useEffect, useRef } from 'react'
import { useMissionClock } from '../mission/missionClock'
import { type Mission, linesSaid } from '../mission/missions'
import { seek } from '../mission/player'
import { formatMissionTime } from './format'
import styles from './Messages.module.css'
import Words from './Words'

const AT_THE_END = 40 // pixels
const JUMP = 3 // lines: more than this at once means that someone moved the clock

// The transcript as a chat. A line appears when the mission clock reaches it: Houston on the
// left, the crew on the right. Clicking one plays from there.
export default function Messages({ mission }: { mission: Mission }) {
  const count = useMissionClock((state) => linesSaid(mission, state.seconds))
  const list = useRef<HTMLOListElement>(null)
  const following = useRef(true) // false while the visitor reads older messages
  const before = useRef(count)

  useEffect(() => {
    const added = count - before.current
    before.current = count
    if (added < 0 || added > JUMP) following.current = true
    if (list.current && following.current) list.current.scrollTop = list.current.scrollHeight
  }, [count])

  const { utterances, speakers, start } = mission
  return (
    <ol
      ref={list}
      className={styles.messages}
      aria-label="Messages"
      tabIndex={0} // so that the arrow keys can scroll it
      onScroll={({ currentTarget: { scrollHeight, scrollTop, clientHeight } }) => {
        following.current = scrollHeight - scrollTop - clientHeight < AT_THE_END
      }}
    >
      {count === 0 && <li className={styles.quiet}>Nobody has said anything yet.</li>}
      {utterances.slice(0, count).map(({ time, speaker, text }, i) => (
        <li
          key={i}
          data-side={speakers[speaker].side}
          data-speaker={speaker}
          aria-current={i === count - 1 ? 'time' : undefined}
        >
          <button type="button" onClick={() => seek(time)}>
            <span className={styles.from}>
              <span title={speakers[speaker].role}>{speakers[speaker].name}</span>{' '}
              <span>{formatMissionTime(start + time)}</span>{' '}
            </span>
            <Words text={text} />
          </button>
        </li>
      ))}
    </ol>
  )
}
