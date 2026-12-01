// Makes the calendar page warm.
//
// This is an extra rather than an edit: it drops into src/extras/top
// and is picked up automatically, so no shared file changes and
// nothing of Gabriel's is touched. Everything it draws sits behind the
// page content, the way his snow does, and all of its styling is
// scoped to the marker below — so the editor and the day pages keep
// the plain white they already had.
//
// None of it is pinned to the screen: the paper, the lights and the
// firelight all scroll away with the page, so it reads as a wall you
// are moving down rather than a backdrop you are stuck in front of.
import { useEffect, useState } from 'react'
import './hugo-warm-room.css'

// Where the bulbs hang. The wire is drawn between them.
const BULBS = 14
const SPAN = 100          // units between one bulb and the next
const PEG = 8             // where the wire is pinned, at the top
const DROOP = 48          // how far it sags in the middle
const COLOURS = ['#ff5a4e', '#ffd45e', '#6fd17a', '#6fc3ff', '#fff1d6']

const FIRST = 70          // how far down the first string hangs
const GAP = 760           // and the gap to the next one

/** The wire: one sag between each pair of pegs. */
function wire() {
  let d = `M0 ${PEG}`
  for (let i = 0; i < BULBS; i++) {
    const x = (i + 1) * SPAN
    d += ` Q ${x - SPAN / 2} ${DROOP + 14} ${x} ${PEG}`
  }
  return d
}

function Lights({ top, shift }) {
  return (
    <div className="hugo-lights" style={{ top: `${top}px` }} aria-hidden="true">
      <svg viewBox={`0 0 ${BULBS * SPAN} 80`} preserveAspectRatio="xMinYMid slice">
        <path className="hugo-lights__wire" d={wire()} />
        {Array.from({ length: BULBS }, (_, i) => {
          const x = i * SPAN + SPAN / 2
          const colour = COLOURS[(i + shift) % COLOURS.length]
          return (
            <g key={i} className="hugo-lights__bulb" style={{ animationDelay: `${((i + shift) % 5) * 0.55}s` }}>
              <line x1={x} y1={DROOP - 2} x2={x} y2={DROOP + 6} stroke="rgba(255,236,214,0.35)" strokeWidth="2" />
              <circle cx={x} cy={DROOP + 15} r="13" fill={colour} opacity="0.22" />
              <circle cx={x} cy={DROOP + 15} r="6.5" fill={colour} />
              <circle cx={x - 2} cy={DROOP + 13} r="2" fill="rgba(255,255,255,0.75)" />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export default function HugoWarmRoom() {
  // Enough strings to reach the bottom, however long the trail is.
  const [strings, setStrings] = useState(1)

  useEffect(() => {
    function measure() {
      const tall = Math.max(document.documentElement.scrollHeight, window.innerHeight)
      setStrings(Math.max(1, Math.ceil((tall - FIRST) / GAP)))
    }
    measure()
    // the trail sets its own height from the number of days, so measure
    // again once it has laid out
    const later = setTimeout(measure, 500)
    window.addEventListener('resize', measure)
    return () => {
      clearTimeout(later)
      window.removeEventListener('resize', measure)
    }
  }, [])

  return (
    <>
      <span className="hugo-warmroom" aria-hidden="true" />

      {Array.from({ length: strings }, (_, i) => (
        <Lights key={i} top={FIRST + i * GAP} shift={i * 2} />
      ))}

      {/* the fire, out of shot at the foot of the first screen */}
      <div className="hugo-fire" aria-hidden="true" />
    </>
  )
}
