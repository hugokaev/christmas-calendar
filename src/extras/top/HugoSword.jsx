// The Chicken Hero's Sword from day 9. Only shows up once you have
// earned it on this device. It sits next to Gabriel's egg, and later
// days can check hasSword() for it.
import { useState } from 'react'
import { hasSword } from '../../days/day09-sword.js'
import { Sword } from '../../days/day09-art.jsx'
import './hugo-sword.css'

export default function HugoSword() {
  const [open, setOpen] = useState(false)

  if (!hasSword()) return null

  return (
    <div className="hsword">
      <button
        type="button"
        className="hsword__button"
        onClick={() => setOpen(true)}
        aria-label="The Chicken Hero's Sword"
      >
        <span className="hsword__blade hsword__blade--small" aria-hidden="true"><Sword /></span>
      </button>

      {open && (
        <div className="hsword__backdrop" onClick={() => setOpen(false)}>
          <div className="hsword__panel" onClick={(e) => e.stopPropagation()}>
            <span className="hsword__blade hsword__blade--big" aria-hidden="true"><Sword /></span>
            <p className="hsword__title">The Chicken Hero&rsquo;s Sword</p>
            <p className="hsword__text">
              Taken off Malakar&rsquo;s throne on 9 December. Lighter than it looks. Hums near demons,
              and near anyone who says they will start on Monday.
            </p>
            <button type="button" className="hsword__close" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
