// The look of the calendar page: a snowy pixel board, a string of
// lights, and the countdown to Christmas.
//
// This is an extra rather than an edit to the shared files. It drops
// into src/extras/top, is picked up automatically, and all of its
// styling is scoped to the marker below — so the editor and the day
// pages keep the plain white they already had, and nothing of
// Gabriel's is touched.
//
// The file is named so it sorts last in src/extras/top: the egg and
// the sword stay together at the very top, then this.
import { useEffect, useState } from 'react'
import '@fontsource/pixelify-sans/400.css'
import '@fontsource/pixelify-sans/700.css'
import { YEAR } from '../../config.js'
import './hugo-yuletide.css'

// ── the lights strung across the board ───────────────────────────
const BULBS = 14
const SPAN = 100          // units between one bulb and the next
const PEG = 8             // where the wire is pinned, at the top
const DROOP = 44          // how far it sags in the middle
const COLOURS = ['#ff5a4e', '#ffd45e', '#6fd17a', '#6fc3ff', '#fff1d6']
const FIRST = 64          // how far down the first string hangs
const GAP = 780           // and the gap to the next one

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
          const x = (i + 0.5) * SPAN
          const y = PEG + DROOP * 0.76
          const colour = COLOURS[(i + shift) % COLOURS.length]
          return (
            <g key={i} className="hugo-lights__bulb" style={{ animationDelay: `${(i % 5) * 0.4}s` }}>
              <rect x={x - 4} y={y - 9} width="8" height="6" fill="#2a1a12" />
              <rect x={x - 7} y={y - 3} width="14" height="15" fill={colour} />
              <rect x={x - 4} y={y} width="4" height="6" fill="#fffdf6" opacity="0.75" />
              <rect x={x - 7} y={y + 12} width="14" height="2" fill="rgba(0,0,0,0.25)" />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

// ── the countdown ────────────────────────────────────────────────
function untilChristmas(now) {
  const day = new Date(YEAR, 11, 25, 0, 0, 0, 0)
  const ms = day - now
  if (ms <= 0) {
    const boxing = new Date(YEAR, 11, 26, 0, 0, 0, 0)
    return { here: boxing - now > 0, over: boxing - now <= 0, d: 0, h: 0, m: 0, s: 0 }
  }
  const s = Math.floor(ms / 1000)
  return {
    here: false,
    over: false,
    d: Math.floor(s / 86400),
    h: Math.floor(s / 3600) % 24,
    m: Math.floor(s / 60) % 60,
    s: s % 60,
  }
}

const pad = (n) => String(n).padStart(2, '0')

function Countdown() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const left = untilChristmas(now)

  return (
    <div className="hugo-sign">
      <div className="hugo-sign__snow" aria-hidden="true" />
      {left.here || left.over ? (
        <>
          <p className="hugo-sign__kicker">25 DECEMBER</p>
          <p className="hugo-sign__big">MERRY CHRISTMAS</p>
          <p className="hugo-sign__note">Every door is open. Go and eat something.</p>
        </>
      ) : (
        <>
          <p className="hugo-sign__kicker">COUNTDOWN TO CHRISTMAS</p>
          <p className="hugo-sign__big">
            {left.d}
            <span className="hugo-sign__unit">{left.d === 1 ? ' sleep' : ' sleeps'}</span>
          </p>
          <div className="hugo-sign__clock">
            <span className="hugo-chip"><b>{pad(left.h)}</b>hrs</span>
            <span className="hugo-chip"><b>{pad(left.m)}</b>min</span>
            <span className="hugo-chip"><b>{pad(left.s)}</b>sec</span>
          </div>
        </>
      )}
    </div>
  )
}

/**
 * Days already done get crossed off; today gets a gold ring.
 *
 * The stops are rendered in order inside .trail, after the SVG path, so
 * day N is the (N + 1)th child. That means it can all be done in CSS
 * from out here — no shared file is touched, and nothing stops you
 * clicking a day you have already opened.
 */
function Marks() {
  const now = new Date()
  const today = now.getFullYear() === YEAR && now.getMonth() === 11 ? now.getDate() : 0
  if (today < 1 || today > 25) return null

  const done = today > 1
    ? `body:has(.hugo-yule) .trail > .day:nth-child(n+2):nth-child(-n+${today}) { }`
    : ''

  return (
    <style>{`
      ${done}
      body:has(.hugo-yule) .trail > .day:nth-child(n+2):nth-child(-n+${today})::after {
        content: '';
        position: absolute;
        inset: 0;
        pointer-events: none;
        background:
          linear-gradient(to bottom right,
            rgba(0,0,0,0) calc(50% - 5px), rgb(150,26,26) calc(50% - 5px),
            rgb(150,26,26) calc(50% - 4px), rgb(250,252,255) calc(50% - 4px),
            rgb(250,252,255) calc(50% + 4px), rgb(150,26,26) calc(50% + 4px),
            rgb(150,26,26) calc(50% + 5px), rgba(0,0,0,0) calc(50% + 5px)),
          linear-gradient(to bottom left,
            rgba(0,0,0,0) calc(50% - 5px), rgb(150,26,26) calc(50% - 5px),
            rgb(150,26,26) calc(50% - 4px), rgb(250,252,255) calc(50% - 4px),
            rgb(250,252,255) calc(50% + 4px), rgb(150,26,26) calc(50% + 4px),
            rgb(150,26,26) calc(50% + 5px), rgba(0,0,0,0) calc(50% + 5px));
        opacity: 0.9;
      }
      body:has(.hugo-yule) .trail > .day:nth-child(n+2):nth-child(-n+${today}) {
        filter: saturate(0.7) brightness(0.9);
      }
      body:has(.hugo-yule) .trail > .day:nth-child(n+2):nth-child(-n+${today}):hover {
        filter: none;
      }
      body:has(.hugo-yule) .trail > .day:nth-child(${today + 1}) {
        box-shadow:
          0 0 0 4px rgb(26,18,12),
          0 0 0 9px rgb(245,183,0),
          0 8px 0 rgba(0,0,0,0.45);
        animation: hugo-today 1.6s steps(2, end) infinite;
        z-index: 2;
      }
      body:has(.hugo-yule) .trail > .day:nth-child(${today + 1})::after {
        content: 'TODAY';
        position: absolute;
        left: 50%;
        bottom: -22px;
        transform: translateX(-50%);
        font-family: 'Pixelify Sans', monospace;
        font-size: 0.62rem;
        letter-spacing: 0.18em;
        color: rgb(26,18,12);
        background: rgb(245,183,0);
        box-shadow: 0 0 0 3px rgb(26,18,12);
        padding: 2px 6px;
        white-space: nowrap;
      }
      @keyframes hugo-today {
        0%, 100% { box-shadow: 0 0 0 4px rgb(26,18,12), 0 0 0 9px rgb(245,183,0), 0 8px 0 rgba(0,0,0,0.45); }
        50%      { box-shadow: 0 0 0 4px rgb(26,18,12), 0 0 0 9px rgb(255,232,150), 0 8px 0 rgba(0,0,0,0.45); }
      }
      @media (prefers-reduced-motion: reduce) {
        body:has(.hugo-yule) .trail > .day:nth-child(${today + 1}) { animation: none; }
      }
    `}</style>
  )
}

export default function HugoYuletide() {
  return (
    <div className="hugo-yule-wrap">
      {/* the marker the stylesheet hangs off; draws nothing itself */}
      <div className="hugo-yule" aria-hidden="true" />
      <Marks />
      <Lights top={FIRST} shift={0} />
      <Lights top={FIRST + GAP} shift={2} />
      <Lights top={FIRST + GAP * 2} shift={4} />
      <Countdown />
    </div>
  )
}
