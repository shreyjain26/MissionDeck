import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { startCabinLights } from './cockpit/cabinLights'

// Before the first drawing, so the page doesn't flash dark when the lights were left on.
startCabinLights()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
