import { useEffect, useRef } from 'react'
import { CREDITS, splitLinks } from './creditList'
import styles from './Credits.module.css'

function Line({ name, text }: { name: string; text: string }) {
  if (!text) return null
  return (
    <p>
      <b>{name}:</b>{' '}
      {splitLinks(text).map((part, i) =>
        part.url ? (
          <a key={i} href={part.url} target="_blank" rel="noreferrer">
            {part.text}
          </a>
        ) : (
          part.text
        ),
      )}
    </p>
  )
}

// Everyone whose data, pictures and recordings are used.
export default function Credits({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  return (
    <dialog ref={dialog} className={styles.credits} aria-label="Credits" onClose={onClose}>
      <form method="dialog">
        <h2>Credits</h2>
        <button>Close</button>
      </form>
      <p>MissionDeck is made from the work of many others. Thank you.</p>
      {CREDITS.map(({ title, source, licence, credit }) => (
        <section key={title}>
          <h3>{title}</h3>
          <Line name="Credit" text={credit} />
          <Line name="Source" text={source} />
          <Line name="Licence" text={licence} />
        </section>
      ))}
    </dialog>
  )
}
