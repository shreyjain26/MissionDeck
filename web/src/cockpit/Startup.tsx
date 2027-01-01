import { useStartup } from '../scene/startupStore'
import styles from './Startup.module.css'

// Shows what is still on its way. It never blocks anything: the cockpit works already, and the
// stars appear behind it as soon as they arrive.
export default function Startup() {
  const { stars, planets } = useStartup()
  if (stars && planets) return null
  const systems: [name: string, ready: boolean][] = [
    ['Cockpit', true],
    ['Star field', stars],
    ['Planets', planets],
  ]
  return (
    <div className={styles.startup} role="status">
      <p>Systems starting</p>
      <ul>
        {systems.map(([name, ready]) => (
          <li key={name} data-ready={ready}>
            {name} <span>{ready ? 'ready' : 'loading'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
