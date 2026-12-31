import { useEffect, useState } from 'react'
import { fetchHealth } from '../api/health'

export default function ApiStatus() {
  const [status, setStatus] = useState('checking…')

  // The empty list means "run once, when this component first appears".
  useEffect(() => {
    fetchHealth()
      .then(setStatus)
      .catch(() => setStatus('offline'))
  }, [])

  return <span>API: {status}</span>
}
