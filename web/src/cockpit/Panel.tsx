import type { ReactNode } from 'react'
import Icon from './Icon'
import styles from './Panel.module.css'
import { type PanelId, usePanelStore } from './panelStore'

type Props = { id: PanelId; title: string; children: ReactNode }

// A hologram that stands on the dashboard, turned towards the pilot. Its title is a button
// that switches it on and off.
export default function Panel({ id, title, children }: Props) {
  const open = usePanelStore((state) => state.open[id])
  const toggle = usePanelStore((state) => state.toggle)
  return (
    <section className={styles.place} data-panel={id} data-open={open} aria-label={title}>
      {open && <div className={styles.beam} />}
      <div className={styles.panel}>
        <span className={styles.corners} />
        <h2 className={styles.heading}>
          <button type="button" aria-expanded={open} title={title} onClick={() => toggle(id)}>
            <Icon name={id} solid={id === 'navigation'} />
            <span className={styles.title}>{title}</span>
          </button>
        </h2>
        {open && <div className={styles.body}>{children}</div>}
      </div>
    </section>
  )
}
