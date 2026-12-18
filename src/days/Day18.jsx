// Day 18 — STEF DAY.
//
// A letter from Santa first, then a living room at night: fire going,
// snow outside, music box on the radio, and the tree with presents under
// it. Each present is one of Stef's exercises.
//
// THE EXERCISES
//
// They come from the day's saved content (Editor -> 18 December -> Edit),
// in the structured-data box. Never put them in this file: the code is
// readable on GitHub. The shape is:
//
//   {
//     "challenges": [
//       { "title": "...", "text": "..." },
//       { "title": "...", "text": "..." }
//     ]
//   }
//
// One present per entry, in order. Either of title or text can be left
// out, and an entry can also be plain text: "challenges": ["...", "..."].
// For a new line inside a text, write \n.
//
// If nothing is saved there, Stef's own list (below) is used. It is
// written in ROT13 so nobody spoils it by glancing at this file.
import { useEffect, useRef, useState } from 'react'
import { useFadeIn } from './gabriel-fade-in.js'
import { Present, Tree, asText, readChallenges } from './day18-art.jsx'
import * as sound from './day18-sound.js'
import './Day18.css'

// The scene is drawn on a fixed stage and scaled to fit the window.
const STAGE_W = 1000
const STAGE_H = 640

// What the card says above each exercise. Picked per present, not at
// random, so the same present always says the same thing.
const MOODS = [
  'Stef has spoken.',
  'No returns. No exchanges.',
  'Santa did not approve this one.',
  'Handle with prayer.',
  'This one was ticking.',
  'Ho ho no.',
  'Wrapped with love (and malice).',
  'It was heavier than it looked.',
  'The elves refused to carry this.',
  'Found under the tree. Nobody admits to it.',
]

// Stef's list, in ROT13. Not a secret, just not readable at a glance.
const STEF = [
  '60 ohecrrf',
  '50 chfuhcf',
  '40 zbhagnva pyvzoref',
  '30 zva fgnveznfgre',
  '2x eha',
  '10 zva fgergpu',
  '6-7 zva erfg',
]

const rot13 = (text) =>
  text.replace(/[a-z]/gi, (c) => {
    const base = c <= 'Z' ? 65 : 97
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base)
  })

const STEF_CHALLENGES = STEF.map((line) => ({ title: rot13(line), text: '' }))

// ── The letter ──────────────────────────────────────────────────────

function Letter({ onDone }) {
  const [stage, setStage] = useState('sealed') // sealed -> open -> leaving
  const foldRef = useRef(null)

  useEffect(() => {
    if (stage === 'open') foldRef.current?.focus({ preventScroll: true })
    if (stage !== 'leaving') return
    const t = setTimeout(onDone, 900)
    return () => clearTimeout(t)
  }, [stage, onDone])

  return (
    <div className={`day18__letterpage day18__letterpage--${stage}`}>
      <div className="day18__envelope">
        <div className="day18__envback" />
        <article className="day18__paper" aria-hidden={stage === 'sealed'}>
          <p>dear hugo,</p>
          <p>
            today is a <strong>STEF DAY</strong>.
          </p>
          <p>I have no idea what exercises are in store for us.</p>
          <p>let god bless us please,</p>
          <p className="day18__signoff">
            sincerely,
            <br />
            <span className="day18__santa">santa</span>
          </p>
        </article>
        <div className="day18__envfront" />
        <div className="day18__flap" />
        <button
          type="button"
          className="day18__seal"
          onClick={() => {
            sound.start()
            setStage('open')
          }}
          disabled={stage !== 'sealed'}
          aria-label="Open the letter"
        >
          S
        </button>
        {stage === 'sealed' && <p className="day18__to">To: Hugo. URGENT. From: the North Pole</p>}
      </div>
      {stage === 'sealed' && <p className="day18__hint">tap the seal</p>}
      {stage !== 'sealed' && (
        <button
          ref={foldRef}
          type="button"
          className="day18__fold"
          onClick={() => setStage('leaving')}
          disabled={stage === 'leaving'}
        >
          Amen. Fold it back up
        </button>
      )}
    </div>
  )
}

// ── Little bits of the room ─────────────────────────────────────────

const SNOW = Array.from({ length: 26 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: -((i * 1.7) % 9),
  dur: 6 + ((i * 13) % 5),
  size: 2 + (i % 3),
}))

function Window() {
  return (
    <div className="day18__window">
      <div className="day18__sky">
        <div className="day18__moon" />
        {SNOW.map((f, i) => (
          <span
            key={i}
            className="day18__flake"
            style={{
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              animationDelay: `${f.delay}s`,
              animationDuration: `${f.dur}s`,
            }}
          />
        ))}
        <div className="day18__drift" />
        {/* Santa, praying, every so often. */}
        <svg className="day18__peeker" viewBox="0 0 20 20" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="4" y="1" width="10" height="4" fill="#c8332e" />
          <rect x="13" y="0" width="3" height="3" fill="#c8332e" />
          <rect x="15" y="0" width="3" height="3" fill="#fff" />
          <rect x="3" y="5" width="12" height="2" fill="#fff" />
          <rect x="5" y="7" width="8" height="4" fill="#f1c19a" />
          <rect x="6" y="8" width="1" height="1" fill="#22110c" />
          <rect x="11" y="8" width="1" height="1" fill="#22110c" />
          <rect x="5" y="9" width="1" height="1" fill="#f08a7c" />
          <rect x="12" y="9" width="1" height="1" fill="#f08a7c" />
          <rect x="4" y="11" width="10" height="7" fill="#fff" />
          <rect x="5" y="18" width="8" height="2" fill="#fff" />
          <rect x="8" y="11" width="2" height="1" fill="#9b5a3c" />
          {/* hands together */}
          <rect x="8" y="13" width="2" height="5" fill="#f1c19a" />
          <rect x="7" y="16" width="4" height="4" fill="#c8332e" />
        </svg>
      </div>
      <div className="day18__sill" />
    </div>
  )
}

function Fireplace() {
  return (
    <div className="day18__fireplace">
      <div className="day18__mantel" />
      <div className="day18__hearth">
        <div className="day18__flames">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="day18__logs" />
      </div>
      <div className="day18__stockings">
        <span className="day18__stocking">HUGO</span>
        <span className="day18__stocking day18__stocking--green">GABRIEL</span>
        <span className="day18__stocking day18__stocking--stef">STEF</span>
      </div>
    </div>
  )
}

// A framed oil painting of two bare feet. Nobody knows who hung it.
function FeetPicture() {
  const foot = (x, flip) => (
    <g transform={flip ? `translate(${x + 14} 0) scale(-1 1)` : `translate(${x} 0)`}>
      <rect x="2" y="8" width="9" height="14" fill="#f1c19a" />
      <rect x="1" y="11" width="11" height="9" fill="#f1c19a" />
      <rect x="3" y="21" width="8" height="3" fill="#f1c19a" />
      <rect x="10" y="12" width="2" height="7" fill="#d79a74" />
      {/* toes, biggest first */}
      <rect x="1" y="4" width="4" height="4" fill="#f1c19a" />
      <rect x="5" y="4" width="2" height="3" fill="#f1c19a" />
      <rect x="7" y="5" width="2" height="3" fill="#f1c19a" />
      <rect x="9" y="6" width="2" height="2" fill="#f1c19a" />
      <rect x="11" y="7" width="1" height="2" fill="#f1c19a" />
      <rect x="1" y="4" width="4" height="1" fill="#f7d6b8" />
      <rect x="2" y="5" width="2" height="1" fill="#e98f9a" />
    </g>
  )
  return (
    <figure className="day18__feet" aria-hidden="true">
      <svg viewBox="0 0 34 28" shapeRendering="crispEdges">
        <rect width="34" height="28" fill="#5d7b8f" />
        <rect y="20" width="34" height="8" fill="#7d9a5a" />
        {foot(3, false)}
        {foot(17, true)}
      </svg>
      <figcaption>“Feet” (1887)</figcaption>
    </figure>
  )
}

function Clock() {
  return (
    <div className="day18__clock" aria-hidden="true">
      <span className="day18__hand day18__hand--hour" />
      <span className="day18__hand day18__hand--min" />
      <span className="day18__clocktext">STEF O’CLOCK</span>
    </div>
  )
}

function Radio({ playing, onToggle }) {
  return (
    <div className="day18__sidetable">
      <button
        type="button"
        className={`day18__radio${playing ? ' day18__radio--on' : ''}`}
        onClick={onToggle}
        aria-label={playing ? 'Turn the music off' : 'Turn the music on'}
        aria-pressed={playing}
      >
        <span className="day18__grille" />
        <span className="day18__dial" />
        <span className="day18__radiolabel">{playing ? 'ON' : 'OFF'}</span>
        {playing && (
          <span className="day18__notes" aria-hidden="true">
            <i>♪</i>
            <i>♫</i>
            <i>♪</i>
          </span>
        )}
      </button>
      <div className="day18__tabletop" />
      <div className="day18__tableleg" />
    </div>
  )
}

// Where each present sits on the stage: two rows fanning out from the
// tree, the back row tucked under the branches.
function layout(count) {
  const size = count <= 6 ? 100 : count <= 10 ? 84 : count <= 16 ? 66 : 52
  const spots = []
  const row = (n, y, spread) => {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1)
      // A little up and down, so they don't look lined up for inspection.
      spots.push({ x: 500 + (t - 0.5) * spread, y: y + ((i * 5) % 3) * 6 - 6 })
    }
  }
  if (count <= 7) {
    row(count, 608, Math.min(660, (count - 1) * (size + 26)))
  } else {
    const front = Math.ceil(count / 2)
    const back = count - front
    row(back, 560, Math.min(600, (back - 1) * (size + 18)))
    row(front, 626, Math.min(740, (front - 1) * (size + 22)))
  }
  // Back row first in the DOM, so the front row draws over it.
  return { size, spots }
}

// ── The card inside a present ───────────────────────────────────────

function Card({ number, challenge, mood, onClose }) {
  const dialogRef = useRef(null)
  const headingRef = useRef(null)
  const pressedOutside = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
    headingRef.current.focus()
  }, [])

  const close = () => dialogRef.current.close()

  return (
    <dialog
      ref={dialogRef}
      className="day18__card"
      aria-labelledby="day18-card-title"
      onClose={onClose}
      onPointerDown={(e) => {
        pressedOutside.current = e.target === dialogRef.current
      }}
      onClick={(e) => {
        if (pressedOutside.current && e.target === dialogRef.current) close()
      }}
    >
      <div className="day18__cardinner">
        <p className="day18__cardnumber">
          Present {number} · from Stef
        </p>
        <p className="day18__mood">{mood}</p>
        <h2 id="day18-card-title" ref={headingRef} className="day18__cardtitle" tabIndex={-1}>
          {challenge.title || `Present ${number}`}
        </h2>
        {challenge.text && <p className="day18__cardtext">{challenge.text}</p>}
        <button type="button" className="day18__close" onClick={close}>
          Survived it
        </button>
      </div>
    </dialog>
  )
}

// ── The room ────────────────────────────────────────────────────────

function useStageScale(ref) {
  useEffect(() => {
    const fit = () => {
      // On a narrow screen, crop the edges of the room (fireplace and
      // radio) so the presents stay big enough to tap.
      const w = window.innerWidth < 760 ? 760 : STAGE_W
      const s = Math.min(window.innerWidth / w, window.innerHeight / STAGE_H)
      ref.current?.style.setProperty('--day18-scale', String(s))
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [ref])
}

function Room({ challenges, onReread, playing, onToggleMusic }) {
  const stageRef = useRef(null)
  const [openIndex, setOpenIndex] = useState(null)
  const [opened, setOpened] = useState(() => new Set())
  useStageScale(stageRef)

  const { size, spots } = layout(challenges.length)
  const allDone = challenges.length > 0 && opened.size === challenges.length

  function open(index) {
    sound.jingle()
    setOpenIndex(index)
    setOpened((before) => new Set(before).add(index))
  }

  return (
    <div className="day18__room">
      <div className="day18__stage" ref={stageRef}>
        <div className="day18__wall" />
        <div className="day18__floorboards" />
        <div className="day18__glow" />
        <Window />
        <div className="day18__stitch" aria-hidden="true">
          <span>LIVE</span>
          <span>LAUGH</span>
          <span>LUNGE</span>
        </div>
        <Clock />
        <div className="day18__poster" aria-hidden="true">
          <span className="day18__sparkle">✦</span>
          <span>LIVE</span>
          <span>LAUGH</span>
          <span className="day18__yaoi">YAOI</span>
          <span className="day18__hearts">♥ ♥ ♥</span>
        </div>
        <FeetPicture />
        <Fireplace />
        <button type="button" className="day18__envmini" onClick={onReread} aria-label="Read Santa’s letter again" />
        <Radio playing={playing} onToggle={onToggleMusic} />
        <div className="day18__rug" />
        <div className={`day18__treewrap${allDone ? ' day18__treewrap--done' : ''}`}>
          <Tree />
        </div>

        {challenges.length === 0 ? (
          <p className="day18__empty">Santa has not delivered yet. Check back soon.</p>
        ) : (
          <ul className="day18__presents" style={{ '--day18-present': `${size}px` }}>
            {challenges.map((_, index) => {
              const isOpened = opened.has(index)
              const { x, y } = spots[index]
              return (
                <li key={index} style={{ left: x - size / 2, top: y - size, width: size, height: size }}>
                  <button
                    type="button"
                    className={`day18__present${isOpened ? ' day18__present--opened' : ''}`}
                    style={{ animationDelay: `${-(index * 0.37) % 3}s` }}
                    aria-haspopup="dialog"
                    aria-label={`Present ${index + 1}${isOpened ? ', opened' : ''}`}
                    onClick={() => open(index)}
                  >
                    <Present index={index} opened={isOpened} />
                    <span className="day18__tag">{index + 1}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        {challenges.length > 0 && (
          <p className="day18__count" aria-live="polite">
            {allDone ? 'All opened. Santa is proud. Santa is also scared.' : `${opened.size} / ${challenges.length} opened`}
          </p>
        )}
      </div>

      {openIndex !== null && (
        <Card
          number={openIndex + 1}
          challenge={challenges[openIndex]}
          mood={MOODS[(openIndex * 7 + 3) % MOODS.length]}
          onClose={() => setOpenIndex(null)}
        />
      )}
    </div>
  )
}

// ── The page ────────────────────────────────────────────────────────

export default function Day18({ secret }) {
  useFadeIn()
  const [scene, setScene] = useState('letter')
  const [playing, setPlaying] = useState(true)

  useEffect(() => () => sound.stop(), [])

  let challenges = readChallenges(secret?.data)
  if (challenges.length === 0) challenges = STEF_CHALLENGES
  const title = asText(secret?.title)

  function toggleMusic() {
    sound.start()
    sound.setMuted(playing)
    setPlaying(!playing)
  }

  return (
    <div className="day18">
      <h1 className="day18__hidden">{title || 'Stef day: presents under the Christmas tree'}</h1>
      {scene === 'letter' ? (
        <Letter onDone={() => setScene('room')} />
      ) : (
        <Room
          challenges={challenges}
          onReread={() => setScene('letter')}
          playing={playing}
          onToggleMusic={toggleMusic}
        />
      )}
    </div>
  )
}
