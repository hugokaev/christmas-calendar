// The egg from day 8. Only shows up once you've earned it on this device.
import { useState } from 'react'
import { hasEgg } from '../../days/day08-egg.js'
import { Egg } from '../../days/day08-art.jsx'
import './gabriel-egg.css'

export default function GabrielEgg() {
  const [open, setOpen] = useState(false)

  if (!hasEgg()) return null

  return (
    <div className="gegg">
      <button
        type="button"
        className="gegg__button"
        onClick={() => setOpen(true)}
        aria-label="Your egg"
      >
        <span className="gegg__egg gegg__egg--small" aria-hidden="true"><Egg /></span>
      </button>

      {open && (
        <div className="gegg__backdrop" onClick={() => setOpen(false)}>
          <div className="gegg__panel" onClick={(e) => e.stopPropagation()}>
            <span className="gegg__egg gegg__egg--big" aria-hidden="true"><Egg /></span>
            <p className="gegg__title">Your egg</p>
            <p className="gegg__text">It is warm. It hums sometimes. Keep it away from the green jar.</p>
            <button type="button" className="gegg__close" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
