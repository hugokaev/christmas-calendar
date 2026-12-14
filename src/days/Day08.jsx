// Day 8 — the lab and the shops.
//
// Everything the characters say and make you do lives in
// day08-script.js. This file is the machinery: the street, the shop
// interiors, the dialogue, the exercises, the power cut, the hamster
// wheel and the egg. The pixel art lives in day08-art.jsx (outside),
// day08-rooms-a/b.jsx (inside) and day08-people.jsx (characters).
import { useEffect, useState } from 'react'
import '@fontsource/pixelify-sans/400.css'
import '@fontsource/pixelify-sans/700.css'
import { useFadeIn } from './gabriel-fade-in.js'
import { PLACES, MENTIONS, SCRIPT, INTRO, EGG, CLOSED_LINE, defaultWrong } from './day08-script.js'
import { giveEgg } from './day08-egg.js'
import * as sound from './day08-sound.js'
import { Building, Portrait, Egg } from './day08-art.jsx'
import { RoomA, SPOTS_A } from './day08-rooms-a.jsx'
import { RoomB, SPOTS_B, WHEEL_SPOT, WHEEL_SIZE, WHEEL_RUNNER, HamsterWheel } from './day08-rooms-b.jsx'
import { Person, PERSON_SIZE, Runner, RUNNER_SIZE } from './day08-people.jsx'
import './Day08.css'

const SAVE_KEY = 'day08-progress'
const MUTE_KEY = 'day08-muted'
const FRESH = {
  started: false,
  step: 0,
  powerOut: false,
  runStart: null,
  finished: false,
}
const DARK = 0.85 // how dark it gets when the power is out
const TYPE_MS = 28 // per letter
const STREET = ['bakery', 'lab', 'stable']
const CUT_STEP = SCRIPT.findIndex((v) => v.event === 'powercut')
const RUN_SECONDS = SCRIPT.find((v) => v.exercise?.run)?.exercise.seconds ?? 1800

// Room art is 128 x 80 pixels.
const ROOM_W = 128
const ROOM_H = 80
const SPOTS = { ...SPOTS_A, ...SPOTS_B }
const PERSON = { bakery: 'baker', lab: 'scientist', stable: 'stable', plant: 'worker' }

function Room({ kind }) {
  return kind === 'bakery' || kind === 'lab' ? <RoomA kind={kind} /> : <RoomB kind={kind} />
}

function load() {
  try {
    return { ...FRESH, ...JSON.parse(localStorage.getItem(SAVE_KEY)) }
  } catch {
    return FRESH
  }
}

function norm(lines, place) {
  return lines.map((l) => (typeof l === 'string' ? { who: place, text: l } : l))
}

function clock(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function useNow(active, ms = 250) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [active, ms])
  return now
}

function useFrame(ms, frames = 2, active = true) {
  const [f, setF] = useState(0)
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setF((n) => (n + 1) % frames), ms)
    return () => clearInterval(id)
  }, [ms, frames, active])
  return f
}

// Place an item on the room by its centre-bottom, in room pixels.
function at(x, y, w) {
  return {
    left: `${(x / ROOM_W) * 100}%`,
    bottom: `${((ROOM_H - y) / ROOM_H) * 100}%`,
    width: `${(w / ROOM_W) * 100}%`,
  }
}

// Builds what happens when you talk to the person at `place`.
function buildVisit(place, game) {
  const v = SCRIPT[game.step]
  if (place !== v.at) {
    const sender = game.step > 0 ? SCRIPT[game.step - 1].at : null
    const lines = v.wrong?.[place] ?? defaultWrong(place, v.at, sender)
    return { place, correct: false, segments: [{ type: 'talk', lines: norm(lines, place) }] }
  }

  const segments = []
  const resumingRun = v.exercise?.run && game.runStart
  if (v.lines && !resumingRun) segments.push({ type: 'talk', lines: norm(v.lines, place) })
  if (v.exercise) segments.push({ type: v.exercise.run ? 'run' : 'exercise', exercise: v.exercise })
  if (v.after) segments.push({ type: 'talk', lines: norm(v.after, place) })
  if (v.event) segments.push({ type: 'event', event: v.event })
  if (v.eventLines) segments.push({ type: 'talk', lines: norm(v.eventLines, place) })
  return { place, correct: true, segments }
}

// ── Coloured mentions ("the baker" in red, etc.) ──
const MENTION_RE = new RegExp(`(${MENTIONS.map(([p]) => p).join('|')})`, 'gi')
const MENTION_OF = Object.fromEntries(MENTIONS.map(([p, k]) => [p, k]))

function colourise(text) {
  return text
    .split(MENTION_RE)
    .filter(Boolean)
    .map((part) => {
      const key = MENTION_OF[part.toLowerCase()]
      return { text: part, colour: key ? PLACES[key].colour : null }
    })
}

function Typed({ text, shown }) {
  let budget = shown
  return colourise(text).map((part, i) => {
    if (budget <= 0) return null
    const piece = part.text.slice(0, budget)
    budget -= part.text.length
    return part.colour ? (
      <span key={i} className="day08__mention" style={{ color: part.colour }}>
        {piece}
      </span>
    ) : (
      <span key={i}>{piece}</span>
    )
  })
}

// ── Dialogue: letter by letter, tap to finish, tap again for the next ──
function Dialogue({ lines, onDone }) {
  const [i, setI] = useState(0)
  const [shown, setShown] = useState(0)
  const line = lines[i]
  const full = shown >= line.text.length

  useEffect(() => {
    if (full) return
    const id = setTimeout(() => setShown((n) => n + 1), TYPE_MS)
    return () => clearTimeout(id)
  }, [shown, full])

  // A little voice blip every other letter.
  useEffect(() => {
    const ch = line.text[shown - 1]
    if (shown % 2 === 1 && ch && ch !== ' ') sound.blip(line.who)
  }, [shown, line])

  function tap() {
    if (!full) setShown(line.text.length)
    else if (i + 1 < lines.length) {
      setI(i + 1)
      setShown(0)
    } else onDone()
  }

  const who = line.who ? PLACES[line.who] : null

  return (
    <button type="button" className="day08__dialogue" onClick={tap}>
      {who && (
        <span className="day08__portrait" style={{ borderColor: who.colour }} aria-hidden="true">
          <Portrait who={line.who} />
        </span>
      )}
      <span className="day08__speech">
        {who && (
          <span className="day08__name" style={{ background: who.colour }}>
            {who.name}
          </span>
        )}
        <span className="day08__text">
          <Typed text={line.text} shown={shown} />
        </span>
        {full && <span className="day08__more">▼</span>}
      </span>
    </button>
  )
}

// ── An exercise: locked button for reps, countdown for timed ones ──
function Exercise({ exercise, canSkip, onDone: finish }) {
  const [start, setStart] = useState(Date.now)
  useEffect(() => sound.whistle(), [])
  const onDone = () => {
    sound.done()
    finish()
  }
  const lockSeconds = exercise.reps ?? exercise.seconds
  const now = useNow(true)
  const left = lockSeconds - (now - start) / 1000
  const ready = left <= 0

  return (
    <div className="day08__card">
      <p className="day08__card-kicker">Exercise</p>
      <p className="day08__card-title">{exercise.name}</p>
      {exercise.reps ? (
        <p className="day08__card-big">{exercise.reps} reps</p>
      ) : (
        <p className="day08__card-big">{clock(left)}</p>
      )}
      <button type="button" className="day08__go" disabled={!ready} onClick={onDone}>
        {ready || !exercise.reps ? 'I did it' : `I did it (${Math.ceil(left)})`}
      </button>
      {exercise.retry && !ready && (
        <button
          type="button"
          className="day08__retry"
          onClick={() => {
            sound.closed()
            setStart(Date.now())
          }}
        >
          I dropped — start again
        </button>
      )}
      {canSkip && !ready && (
        <button type="button" className="day08__skip" onClick={onDone}>
          skip (testing only)
        </button>
      )}
    </div>
  )
}

// ── The run panel: the wheel itself is drawn in the power plant room ──
function RunPanel({ runStart, now, canSkip, onSkip, onDone: finish }) {
  const onDone = () => {
    sound.done()
    finish()
  }
  const left = RUN_SECONDS - (now - runStart) / 1000
  const ready = left <= 0

  return (
    <div className="day08__runpanel">
      <p className="day08__card-kicker">Keep running</p>
      <p className="day08__run-clock">{clock(left)}</p>
      <button type="button" className="day08__go" disabled={!ready} onClick={onDone}>
        I have done the run
      </button>
      {canSkip && !ready && (
        <button type="button" className="day08__skip" onClick={onSkip}>
          skip (testing only)
        </button>
      )}
    </div>
  )
}

// ── The big moment: pull the lever, the machine charges, everything blows ──
const CHARGE_MS = 5200
const SHOUTS = [
  [300, "It's working..."],
  [1500, "IT'S WORKING!"],
  [2700, 'MORE POWER!'],
  [3800, "IT'S ALIIIIVE—"],
]

function PowerCut({ onPowerCut, onShake, onDone }) {
  const [phase, setPhase] = useState('lever') // lever → charging → bang
  const [shout, setShout] = useState(null)

  const charging = phase !== 'lever'

  // Started once by the lever. Changing phase mid-way must not cancel it,
  // so it only depends on `charging`, which never goes back to false.
  useEffect(() => {
    if (!charging) return
    const timers = [
      ...SHOUTS.map(([ms, text]) => setTimeout(() => setShout(text), ms)),
      setTimeout(() => onShake(2), 1700),
      setTimeout(() => onShake(3), 3400),
      setTimeout(() => {
        onShake(0)
        setShout(null)
        setPhase('bang')
        sound.bang()
        onPowerCut()
      }, CHARGE_MS),
      setTimeout(() => {
        sound.duck(false)
        onDone()
      }, CHARGE_MS + 2200),
    ]
    return () => {
      timers.forEach(clearTimeout)
      sound.duck(false) // never leave the music stuck silent
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [charging])

  function pull() {
    sound.lever()
    sound.duck(true)
    sound.charge(CHARGE_MS / 1000)
    onShake(1)
    setPhase('charging')
  }

  if (phase === 'lever') {
    return (
      <div className="day08__overlay day08__overlay--clear">
        <button type="button" className="day08__lever" onClick={pull}>
          PULL THE LEVER
        </button>
      </div>
    )
  }

  return (
    <>
      {phase === 'charging' && <div className="day08__flicker" />}
      {shout && (
        <p key={shout} className="day08__shout">
          {shout}
        </p>
      )}
      {phase === 'bang' && <div className="day08__bang" />}
    </>
  )
}

// ── Special moments ──
function Event({ event, onPowerCut, onPowerBack, onShake, onDone }) {
  useEffect(() => {
    if (event === 'powercut') return
    const timers = []
    if (event === 'powerback') {
      sound.powerUp()
      onPowerBack()
      timers.push(setTimeout(onDone, 600))
    } else {
      onDone()
    }
    return () => timers.forEach(clearTimeout)
    // Runs once per event.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (event === 'powercut') {
    return <PowerCut onPowerCut={onPowerCut} onShake={onShake} onDone={onDone} />
  }
  return null
}

function MuteButton({ muted, onToggle }) {
  return (
    <button
      type="button"
      className="day08__mute"
      onClick={(e) => {
        e.stopPropagation()
        onToggle()
      }}
      aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
    >
      {muted ? '🔇' : '🔊'}
    </button>
  )
}

function Marker({ colour }) {
  return (
    <span className="day08__marker" style={{ '--c': colour }} aria-hidden="true">
      !
    </span>
  )
}

export default function Day08({ isPreview }) {
  useFadeIn()

  // Skip buttons on exercises: on /preview/8, or anywhere while running
  // the dev server on your computer. Never on the real site.
  const canSkip = isPreview || import.meta.env.DEV

  const [game, setGame] = useState(load)
  const [scene, setScene] = useState('street') // 'street' or a place you're inside
  const [visit, setVisit] = useState(null) // { place, correct, segments, index }
  const [view, setView] = useState('town')
  const [shake, setShake] = useState(0) // 0 still … 3 violent
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem(MUTE_KEY) === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    sound.setMuted(muted)
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0')
    } catch {
      // Storage blocked: the setting just isn't remembered.
    }
  }, [muted])

  // Leaving the day stops the music.
  useEffect(() => () => sound.stopAll(), [])

  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(game))
    } catch {
      // Storage blocked: progress just isn't saved.
    }
  }, [game])

  const seg = visit?.segments[visit.index]
  const onWheel = seg?.type === 'run' && game.runStart !== null

  const running = game.powerOut && game.runStart !== null
  const now = useNow(running)
  const idle = useFrame(600)
  const spin = useFrame(110, 4, onWheel)
  const stride = useFrame(160, 2, onWheel)

  const runProgress = running ? Math.min(1, (now - game.runStart) / 1000 / RUN_SECONDS) : 0
  const darkness = game.powerOut ? DARK * (1 - runProgress) : 0
  const plantOpen = game.powerOut || (CUT_STEP >= 0 && game.step > CUT_STEP)
  const target = game.step < SCRIPT.length ? SCRIPT[game.step].at : null

  // Background music for wherever you are.
  let track = null
  if (game.finished) track = 'egg'
  else if (!game.started) track = null
  else if (scene === 'plant' && onWheel) track = 'run'
  else if (game.powerOut && scene !== 'plant') track = 'dark'
  else if (scene !== 'street') track = scene
  else track = game.powerOut ? 'dark' : 'street'
  useEffect(() => sound.music(track), [track])

  // The egg hatches when the end screen appears.
  useEffect(() => {
    if (game.finished) sound.egg()
  }, [game.finished])

  // Start the 30-minute clock the first time you step on the wheel.
  useEffect(() => {
    if (seg?.type === 'run' && game.runStart === null) {
      setGame((g) => ({ ...g, runStart: Date.now() }))
    }
  }, [seg, game.runStart])

  function goInto(place) {
    if (visit) return
    if (game.powerOut && (place === 'bakery' || place === 'stable')) {
      sound.closed()
      setVisit({
        place,
        correct: false,
        index: 0,
        segments: [{ type: 'talk', lines: [{ who: null, text: CLOSED_LINE }] }],
      })
      return
    }
    sound.door()
    setScene(place)
  }

  function talkTo(place) {
    if (visit) return
    sound.pop()
    setVisit({ ...buildVisit(place, game), index: 0 })
  }

  function next() {
    const s = visit.segments[visit.index]
    if (s.type === 'event' && s.event === 'egg') {
      giveEgg()
      setGame((g) => ({ ...g, step: g.step + 1, finished: true }))
      setVisit(null)
      setScene('street')
      return
    }
    if (visit.index + 1 < visit.segments.length) {
      setVisit({ ...visit, index: visit.index + 1 })
      return
    }
    if (visit.correct) setGame((g) => ({ ...g, step: g.step + 1 }))
    setVisit(null)
  }

  if (!game.started) {
    return (
      <div
        className="day08 day08--black"
        onClick={() => {
          sound.unlock()
          setGame((g) => ({ ...g, started: true }))
        }}
      >
        <div className="day08__intro">
          <p className="day08__intro-text">{INTRO}</p>
          <p className="day08__intro-note">Your progress is saved on this device.</p>
          <p className="day08__intro-tap">Tap to continue</p>
        </div>
      </div>
    )
  }

  if (game.finished) {
    return (
      <div className="day08 day08--black" onPointerDown={sound.unlock}>
        <MuteButton muted={muted} onToggle={() => setMuted((m) => !m)} />
        <div className="day08__end">
          <div className="day08__egg" aria-hidden="true">
            <Egg />
            <span className="day08__egg-flash" />
          </div>
          <p className="day08__end-title">{EGG.title}</p>
          <p className="day08__end-text">{EGG.text}</p>
          <button type="button" className="day08__restart" onClick={() => setGame(FRESH)}>
            Start over
          </button>
        </div>
      </div>
    )
  }

  const inside = scene !== 'street'

  return (
    <div className={`day08${game.powerOut ? ' day08--out' : ''}`} onPointerDown={sound.unlock}>
      <MuteButton muted={muted} onToggle={() => setMuted((m) => !m)} />
      {!inside && (
        <>
          <div className="day08__stars" />
          <div className={`day08__track day08__track--${view}`}>
            <section className="day08__section">
              <div className="day08__row">
                {STREET.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className="day08__place"
                    style={{ '--c': PLACES[p].colour }}
                    onClick={() => goInto(p)}
                    disabled={!!visit}
                    aria-label={`Go into the ${PLACES[p].label.toLowerCase()}`}
                  >
                    {target === p && !visit && <Marker colour={PLACES[p].colour} />}
                    <span className="day08__label">{PLACES[p].label}</span>
                    <span className="day08__box">
                      <Building kind={p} powerOut={game.powerOut} />
                    </span>
                    {game.powerOut && p !== 'lab' && <span className="day08__closed">CLOSED</span>}
                  </button>
                ))}
              </div>
              <div className="day08__ground" />
            </section>

            <section className="day08__section">
              <div className="day08__row">
                <button
                  type="button"
                  className="day08__place"
                  style={{ '--c': PLACES.plant.colour }}
                  onClick={() => goInto('plant')}
                  disabled={!!visit}
                  aria-label="Go into the power plant"
                >
                  {target === 'plant' && !visit && <Marker colour={PLACES.plant.colour} />}
                  <span className="day08__label">{PLACES.plant.label}</span>
                  <span className="day08__box">
                    <Building kind="plant" powerOut={game.powerOut} />
                  </span>
                </button>
              </div>
              <div className="day08__ground" />
            </section>
          </div>
          <div className="day08__snow" />
          <div className="day08__snow day08__snow--b" />
        </>
      )}

      {inside && (
        <div className="day08__inside">
          <div className={`day08__room${scene !== 'plant' ? ' day08__room--zoom' : ''}${shake ? ` is-shaking is-shaking-${shake}` : ''}`}>
            <Room kind={scene} />

            {scene === 'plant' && (
              <div className="day08__wheel" style={at(WHEEL_SPOT.x, WHEEL_SPOT.y, WHEEL_SIZE.w)}>
                <HamsterWheel frame={onWheel ? spin : 0} />
                {onWheel && (
                  <span
                    className="day08__runner"
                    style={{
                      left: `${(WHEEL_RUNNER.x / WHEEL_SIZE.w) * 100}%`,
                      bottom: `${((WHEEL_SIZE.h - WHEEL_RUNNER.y) / WHEEL_SIZE.h) * 100}%`,
                      width: `${(RUNNER_SIZE.w / WHEEL_SIZE.w) * 100}%`,
                    }}
                  >
                    <Runner frame={stride} />
                  </span>
                )}
              </div>
            )}

            <button
              type="button"
              className="day08__person"
              style={at(SPOTS[scene].x, SPOTS[scene].y, PERSON_SIZE.w)}
              onClick={() => talkTo(scene)}
              disabled={!!visit}
              aria-label={`Talk to ${PLACES[scene].name.toLowerCase()}`}
            >
              {target === scene && !visit && <Marker colour={PLACES[scene].colour} />}
              <Person who={PERSON[scene]} frame={idle} />
            </button>
          </div>

          {!visit && (
            <button
              type="button"
              className="day08__exit"
              onClick={() => {
                sound.door()
                setScene('street')
              }}
            >
              ← Street
            </button>
          )}
          {!visit && (
            <p className="day08__hint">Tap {PLACES[scene].name.toLowerCase()} to talk</p>
          )}
        </div>
      )}

      <div className="day08__dark" style={{ opacity: darkness }} />

      {!inside && plantOpen && !visit && view === 'town' && (
        <button type="button" className="day08__arrow day08__arrow--right" onClick={() => setView('plant')} aria-label="Go to the power plant">
          →
        </button>
      )}
      {!inside && !visit && view === 'plant' && (
        <button type="button" className="day08__arrow day08__arrow--left" onClick={() => setView('town')} aria-label="Back down the street">
          ←
        </button>
      )}

      {seg?.type === 'talk' && (
        <Dialogue key={`${visit.place}-${visit.index}`} lines={seg.lines} onDone={next} />
      )}
      {seg?.type === 'exercise' && (
        <div className="day08__overlay">
          <Exercise key={visit.index} exercise={seg.exercise} canSkip={canSkip} onDone={next} />
        </div>
      )}
      {onWheel && (
        <RunPanel
          runStart={game.runStart}
          now={now}
          canSkip={canSkip}
          onSkip={() => setGame((g) => ({ ...g, runStart: Date.now() - RUN_SECONDS * 1000 }))}
          onDone={next}
        />
      )}
      {seg?.type === 'event' && (
        <Event
          key={visit.index}
          event={seg.event}
          onShake={setShake}
          onPowerCut={() => setGame((g) => ({ ...g, powerOut: true }))}
          onPowerBack={() => setGame((g) => ({ ...g, powerOut: false, runStart: null }))}
          onDone={next}
        />
      )}
    </div>
  )
}
