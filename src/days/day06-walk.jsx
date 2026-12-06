// Saved, not in use: the first version of day 6 (door, hall, desk photos).
// Nothing imports this file. To bring it back, rename it to Day06.jsx.
// Day 6 — walk in through the front door, down the hall, and find an
// envelope waiting on the desk. Click a hotspot, the screen fades to
// black, and you arrive at the next spot.
//
// The letter shows the title and instructions saved for this day in the
// Editor, so the challenge can change without touching this file.
import { useEffect, useRef, useState } from 'react'
import door from '../assets/day06-door.webp'
import hall from '../assets/day06-hall.webp'
import desk from '../assets/day06-desk.webp'
import './day06-walk.css'

// Hotspot boxes are percentages of the photo (left, top, width, height).
const SCENES = [
  {
    id: 'door',
    image: door,
    hint: 'Click the door',
    hotspot: { left: 17, top: 7, width: 58, height: 87, label: 'Open the door' },
  },
  {
    id: 'hall',
    image: hall,
    hint: 'Head down the hall',
    hotspot: { left: 43, top: 33, width: 17, height: 30, label: 'Walk down the hall' },
  },
  {
    id: 'desk',
    image: desk,
    hint: 'Something is on the desk…',
    hotspot: null,
  },
]

const FADE_MS = 700

export default function Day06Walk({ secret }) {
  const [scene, setScene] = useState(0)
  const [fading, setFading] = useState(false)
  const [letterOpen, setLetterOpen] = useState(false)
  const timers = useRef([])

  // Load every photo up front so nothing pops in after a fade.
  useEffect(() => {
    SCENES.forEach((s) => {
      const img = new Image()
      img.src = s.image
    })
    return () => timers.current.forEach(clearTimeout)
  }, [])

  function goNext() {
    if (fading || scene >= SCENES.length - 1) return
    setFading(true)
    timers.current.push(
      setTimeout(() => setScene((n) => n + 1), FADE_MS),
      setTimeout(() => setFading(false), FADE_MS + 150),
    )
  }

  const current = SCENES[scene]
  const spot = current.hotspot
  const title = secret?.title?.trim() || 'Day 6'
  const text =
    secret?.instructions?.trim() ||
    'Your challenge will be written here. (Set it in the Editor for the 6th.)'

  return (
    <div className="day06walk">
      <div className="day06walk__frame">
        <img className="day06walk__photo" src={current.image} alt="" draggable="false" />

        {spot && (
          <button
            type="button"
            className="day06walk__hotspot"
            style={{
              left: `${spot.left}%`,
              top: `${spot.top}%`,
              width: `${spot.width}%`,
              height: `${spot.height}%`,
            }}
            onClick={goNext}
            aria-label={spot.label}
          />
        )}

        {current.id === 'desk' && !letterOpen && (
          <button
            type="button"
            className="day06walk__envelope"
            onClick={() => setLetterOpen(true)}
            aria-label="Open the envelope"
          >
            <span className="day06walk__envelope-flap" />
            <span className="day06walk__envelope-seal" />
          </button>
        )}

        <p className="day06walk__hint" key={current.id}>
          {current.hint}
        </p>
      </div>

      {letterOpen && (
        <div className="day06walk__letter-back" onClick={() => setLetterOpen(false)}>
          <div className="day06walk__letter" onClick={(e) => e.stopPropagation()}>
            <h2 className="day06walk__letter-title">{title}</h2>
            <p className="day06walk__letter-text">{text}</p>
            <button
              type="button"
              className="day06walk__letter-close"
              onClick={() => setLetterOpen(false)}
            >
              Fold it back up
            </button>
          </div>
        </div>
      )}

      <div className={`day06walk__fade${fading ? ' day06walk__fade--on' : ''}`} />
    </div>
  )
}
