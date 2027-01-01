import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { startCabinLights } from './cockpit/cabinLights'
import { startArrivals } from './mission/arrivals'

// Before the first drawing, so the page doesn't flash dark when the lights were left on.
startCabinLights()
startArrivals()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
