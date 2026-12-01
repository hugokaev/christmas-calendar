// 5 December — metamorphosis.
//
// Night vision, a hand-held camera and an elf who is not well. Drag
// the skin off him and the challenge is written on what is underneath.
// Four patches, four exercises.
//
// The game is the old one about doing something while nobody is
// watching. Santa is in the chair behind, and he cycles:
//
//   ASLEEP   — peel as fast as you like
//   STIRRING — a short warning; get your hand off
//   LOOKING  — half a second of peeling and he has you
//
// Nothing settles down while he is looking, so you cannot bluff it.
// Get caught and he is suddenly very large, very close, and you owe
// double.
//
// The flies are friendly and have nothing to do with any of this.
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  BOX, Creature, Fly, Room, SantaLooming, SantaLump, paintSkin,
} from './day05-art.jsx'
import './Day05.css'

// Each patch of skin covers one exercise. Rectangles are in the
// 360x560 space the artwork is drawn in.
const ZONES = [
  { id: 'head',  need: 0.6, at: [50, 15], rects: [[106, 10, 148, 148]] },
  { id: 'torso', need: 0.6, at: [50, 43], rects: [[98, 158, 164, 166]] },
  { id: 'arms',  need: 0.6, at: [50, 61], rects: [[20, 176, 90, 182], [250, 176, 90, 182]] },
  { id: 'legs',  need: 0.6, at: [50, 84], rects: [[104, 326, 152, 230]] },
]

const DEFAULT_ITEMS = [
  '15 burpees',
  '30 mountain climbers',
  '20 press-ups',
  '40 jump squats',
]

// What the flies have to say. Nothing to do, just nice to hear.
const PHRASES = [
  'HO HO HO',
  'MERRY CHRISTMAS',
  'FA LA LA LA LA',
  'DECK THE HALLS',
  'LET IT SNOW',
  'JINGLE ALL THE WAY',
  'TIS THE SEASON',
  'BE JOLLY',
  'SEASONS GREETINGS',
  'CHESTNUTS ROASTING',
  'PEACE ON EARTH',
  'GOODWILL TO ALL',
]

// How long each of his states lasts. Randomised, so it cannot be
// counted — you have to watch him.
const PHASE_MS = {
  asleep: () => 2600 + Math.random() * 2600,
  stirring: () => 700 + Math.random() * 420,
  looking: () => 1300 + Math.random() * 1500,
}

const NEXT_PHASE = { asleep: 'stirring', stirring: 'looking', looking: 'asleep' }

const TICK = 100

// Noise added per tick while you are peeling, by what he is doing.
const NOISE_UP = { asleep: 0.006, stirring: 0.08, looking: 0.2 }
// And what settles back down when you are not. Nothing, while he is
// looking at you.
const NOISE_DOWN = { asleep: 0.05, stirring: 0.01, looking: 0 }
const FLY_NOISE = { asleep: 0.03, stirring: 0.12, looking: 0.3 }

// The brush. Narrower and stickier than a scratch card — skin does not
// come away in a smooth sweep.
const CORE = 22
const STICK = 4

function stillPlease() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

/** Wake him and you owe twice as much of everything. */
function twice(line) {
  return line.replace(/\d+/, (n) => String(Number(n) * 2))
}

function clock(ms) {
  const total = Math.floor(ms / 1000)
  const mm = String(Math.floor(total / 60)).padStart(2, '0')
  const ss = String(total % 60).padStart(2, '0')
  const ff = String(Math.floor((ms % 1000) / 40)).padStart(2, '0')
  return `${mm}:${ss}:${ff}`
}

const BANNER = {
  asleep: 'ASLEEP — PEEL',
  stirring: 'HE IS STIRRING',
  looking: 'HE IS LOOKING — STOP',
}

/** Opaque skin pixels left in a zone. Sampled sparsely — this runs often. */
function countSkin(ctx, canvas, zone) {
  const sx = canvas.width / BOX.w
  const sy = canvas.height / BOX.h
  let solid = 0
  for (const [rx, ry, rw, rh] of zone.rects) {
    const px = Math.max(0, Math.round(rx * sx))
    const py = Math.max(0, Math.round(ry * sy))
    const pw = Math.min(canvas.width - px, Math.round(rw * sx))
    const ph = Math.min(canvas.height - py, Math.round(rh * sy))
    if (pw <= 0 || ph <= 0) continue
    const data = ctx.getImageData(px, py, pw, ph).data
    for (let i = 3; i < data.length; i += 4 * 9) {
      if (data[i] > 40) solid++
    }
  }
  return solid
}

export default function Day05({ secret }) {
  // Nothing moves until you have read the briefing and pressed START.
  const [started, setStarted] = useState(false)
  const [revealed, setRevealed] = useState([])   // zone ids, in order
  const [phrases, setPhrases] = useState([])
  const [flies, setFlies] = useState([])
  const [noise, setNoise] = useState(0)
  const [watch, setWatch] = useState('asleep')   // asleep | stirring | looking
  const [glitch, setGlitch] = useState(false)
  const [woke, setWoke] = useState(false)
  const [done, setDone] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [peeling, setPeeling] = useState(false)

  const canvasRef = useRef(null)
  const painted = useRef(false)
  const dragging = useRef(false)
  const last = useRef(null)
  const lastCheck = useRef(0)
  const baseline = useRef(null)
  const revealedRef = useRef([])
  const wokeRef = useRef(false)
  const watchRef = useRef('asleep')
  const flyId = useRef(0)

  const title = secret?.title?.trim() || 'METAMORPHOSIS'
  const saved = (secret?.instructions ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const items = saved.length >= ZONES.length ? saved.slice(0, ZONES.length) : DEFAULT_ITEMS

  // ── the skin ──────────────────────────────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    function fit() {
      const { width, height } = canvas.getBoundingClientRect()
      if (!width || !height) return
      // Only ever paint once. A repaint would hand back skin already
      // peeled off, which would be cheating in your favour.
      if (painted.current) return
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      paintSkin(ctx, width, height)
      painted.current = true
      // How much skin each zone started with. Progress is measured
      // against this, not against the rectangle: most of a zone's
      // rectangle is empty background, which would otherwise count as
      // already peeled and hand you the exercise for nothing.
      baseline.current = ZONES.map((zone) => countSkin(ctx, canvas, zone))
    }

    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  /**
   * Take a strip of skin off.
   *
   * Three passes. The first erases, stretched along the direction you
   * are dragging, so it comes away in strips rather than dots. The
   * other two paint back on with source-atop, which only lands on skin
   * that is still there — a wide dark one for the raw edge underneath,
   * then a narrower pale one for the lifted flap catching the light.
   */
  function tearAt(x, y) {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const from = last.current
    const angle = from ? Math.atan2(y - from[1], x - from[0]) : 0

    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    // 1 — the skin comes away
    ctx.globalCompositeOperation = 'destination-out'
    if (from) {
      ctx.lineWidth = CORE
      ctx.beginPath()
      ctx.moveTo(from[0], from[1])
      ctx.lineTo(x, y)
      ctx.stroke()
    }
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI * 2
      const d = Math.random() * 9
      ctx.save()
      ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d)
      ctx.rotate(angle)
      ctx.beginPath()
      ctx.ellipse(0, 0, CORE * 0.55 + Math.random() * 7, CORE * 0.3 + Math.random() * 4, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    // 2 — raw underneath, hugging the tear
    ctx.globalCompositeOperation = 'source-atop'
    const rim = (width, colour) => {
      ctx.strokeStyle = colour
      ctx.fillStyle = colour
      ctx.lineWidth = width
      if (from) {
        ctx.beginPath()
        ctx.moveTo(from[0], from[1])
        ctx.lineTo(x, y)
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.arc(x, y, width / 2, 0, Math.PI * 2)
      ctx.fill()
    }
    rim(CORE + 17, 'rgba(104, 24, 19, 0.85)')
    rim(CORE + 9, 'rgba(168, 54, 42, 0.8)')
    // 3 — the flap itself, pale where it has lifted
    rim(CORE + 3.5, 'rgba(235, 183, 158, 0.72)')

    ctx.globalCompositeOperation = 'source-over'
    last.current = [x, y]
  }

  /** How much of a zone has gone. Sampled sparsely — this runs often. */
  const checkZones = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !canvas.width || !baseline.current) return
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const found = []

    ZONES.forEach((zone, i) => {
      if (revealedRef.current.includes(zone.id)) return
      const had = baseline.current[i]
      if (!had) return
      const left = countSkin(ctx, canvas, zone)
      if (1 - left / had >= zone.need) found.push(zone.id)
    })

    if (found.length > 0) {
      revealedRef.current = [...revealedRef.current, ...found]
      setRevealed(revealedRef.current)
    }
  }, [])

  function point(event) {
    const rect = canvasRef.current.getBoundingClientRect()
    return [event.clientX - rect.left, event.clientY - rect.top]
  }

  const stop = useCallback(() => {
    if (!dragging.current) return
    dragging.current = false
    last.current = null
    setPeeling(false)
    checkZones()
  }, [checkZones])

  const handlers = {
    onPointerDown(event) {
      if (!started || done || wokeRef.current) return
      dragging.current = true
      last.current = null
      setPeeling(true)
      event.currentTarget.setPointerCapture?.(event.pointerId)
      const [x, y] = point(event)
      tearAt(x, y)
    },
    onPointerMove(event) {
      if (!started || !dragging.current || done || wokeRef.current) return
      const [x, y] = point(event)
      // Sticky: skin does not give way to a twitch.
      const from = last.current
      if (from && Math.hypot(x - from[0], y - from[1]) < STICK) return
      tearAt(x, y)
      const now = performance.now()
      if (now - lastCheck.current > 220) {
        lastCheck.current = now
        checkZones()
      }
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onPointerLeave: stop,
  }

  // ── Santa ─────────────────────────────────────────────────────────

  useEffect(() => { watchRef.current = watch }, [watch])

  // asleep -> stirring -> looking -> asleep, on randomised timers.
  useEffect(() => {
    if (!started || woke || done) return undefined
    const t = setTimeout(() => {
      setWatch((current) => NEXT_PHASE[current])
      setGlitch(true)
    }, PHASE_MS[watch]())
    return () => clearTimeout(t)
  }, [started, watch, woke, done])

  // A frame or two of interference every time he changes.
  useEffect(() => {
    if (!glitch) return undefined
    const t = setTimeout(() => setGlitch(false), 260)
    return () => clearTimeout(t)
  }, [glitch])

  // The meter. It reads his state through a ref so the timer is set up
  // once and ticks evenly instead of restarting on every change.
  useEffect(() => {
    if (!started || woke) return undefined
    const timer = setInterval(() => {
      setNoise((current) => {
        const state = watchRef.current
        const making = dragging.current ? NOISE_UP[state] : -NOISE_DOWN[state]
        const next = Math.max(0, current + making)
        if (next >= 1) {
          wokeRef.current = true
          setWoke(true)
          return 1
        }
        return next
      })
    }, TICK)
    return () => clearInterval(timer)
  }, [started, woke])

  // Caught: the skin drops off at once and you owe double.
  useEffect(() => {
    if (!woke) return undefined
    dragging.current = false
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvasRef.current.getContext('2d', { willReadFrequently: true })
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
    revealedRef.current = ZONES.map((z) => z.id)
    setRevealed(revealedRef.current)
    setFlies([])
    const t = setTimeout(() => setDone(true), 3000)
    return () => clearTimeout(t)
  }, [woke])

  // Peeled the lot and he slept through it.
  useEffect(() => {
    if (woke || done) return undefined
    if (revealed.length < ZONES.length) return undefined
    const t = setTimeout(() => setDone(true), 900)
    return () => clearTimeout(t)
  }, [revealed, woke, done])

  // ── the flies ─────────────────────────────────────────────────────

  useEffect(() => {
    if (!started || done || woke) return undefined
    const spawn = setInterval(() => {
      setFlies((current) => {
        if (current.length >= 3) return current
        flyId.current += 1
        return [...current, {
          id: flyId.current,
          x: 12 + Math.random() * 76,
          y: 18 + Math.random() * 62,
          caught: false,
        }]
      })
    }, 5200)
    return () => clearInterval(spawn)
  }, [started, done, woke])

  useEffect(() => {
    if (!started || done || woke) return undefined
    const drift = setInterval(() => {
      setFlies((current) => current.map((f) => (
        f.caught ? f : { ...f, x: 10 + Math.random() * 78, y: 14 + Math.random() * 66 }
      )))
    }, 1700)
    return () => clearInterval(drift)
  }, [started, done, woke])

  function catchFly(id) {
    if (woke || done) return
    setFlies((current) => current.map((f) => (f.id === id ? { ...f, caught: true } : f)))
    setPhrases((current) => {
      const pool = PHRASES.filter((b) => !current.includes(b))
      if (pool.length === 0) return current
      return [...current, pool[Math.floor(Math.random() * pool.length)]]
    })
    // Even a friendly fly makes a noise on the way out, and how much
    // that costs depends on what Santa is doing.
    setNoise((n) => Math.min(0.99, n + FLY_NOISE[watchRef.current]))
    setTimeout(() => setFlies((current) => current.filter((f) => f.id !== id)), 700)
  }

  // ── the camera's own clock ────────────────────────────────────────

  useEffect(() => {
    if (!started) return undefined
    const from = performance.now()
    const timer = setInterval(() => setElapsed(performance.now() - from), 40)
    return () => clearInterval(timer)
  }, [started])

  const stage = revealed.length
  const edgy = noise > 0.55 && !woke
  const list = items.map((line) => (woke ? twice(line) : line))
  const santaState = woke ? 'awake' : watch

  return (
    <div
      className={[
        'day05',
        `day05--watch-${santaState}`,
        woke ? 'day05--woke' : '',
        edgy ? 'day05--edgy' : '',
        peeling ? 'day05--peeling' : '',
        done ? 'day05--done' : '',
        started ? '' : 'day05--briefing',
        glitch && !stillPlease() ? 'day05--glitch' : '',
      ].filter(Boolean).join(' ')}
    >
      <div className="day05__room" aria-hidden="true">
        <Room />
        <div className="day05__santa-slot">
          <SantaLump state={santaState} />
        </div>
      </div>

      {/* once he has you, he is the whole room */}
      {woke && (
        <div className="day05__loom-slot" aria-hidden="true">
          <SantaLooming />
        </div>
      )}

      <div className="day05__figure">
        <Creature stage={stage} />

        <canvas
          ref={canvasRef}
          className="day05__skin"
          aria-label="Peel the skin away"
          {...handlers}
        />

        {ZONES.map((zone, i) => (
          revealed.includes(zone.id) && (
            <p
              key={zone.id}
              className="day05__etch"
              style={{ left: `${zone.at[0]}%`, top: `${zone.at[1]}%` }}
            >
              {list[i]}
            </p>
          )
        ))}
      </div>

      {/* The green comes from here: the scene is painted in ordinary
          colours, turned to grey, and then tinted — so the modelling
          survives instead of flattening into one bright green. */}
      <div className="day05__nv" aria-hidden="true" />

      {/* the edge of the picture says what he is doing */}
      <div className="day05__edge" aria-hidden="true" />

      {flies.map((fly) => (
        <button
          key={fly.id}
          type="button"
          className={`day05__fly${fly.caught ? ' day05__fly--caught' : ''}`}
          style={{ left: `${fly.x}%`, top: `${fly.y}%` }}
          onClick={() => catchFly(fly.id)}
          aria-label="Catch the fly"
        >
          <Fly caught={fly.caught} />
        </button>
      ))}

      {/* the camcorder's own furniture */}
      <div className="day05__hud" aria-hidden="true">
        <div className="day05__hud-row">
          <span className="day05__rec"><i />REC</span>
          <span>{clock(elapsed)}</span>
          <span className="day05__spacer" />
          <span>NIGHT SHOT</span>
          <span className="day05__batt"><i /><i /><i /></span>
        </div>
      </div>

      {!done && (
        <p className={`day05__banner day05__banner--${santaState}`} aria-live="polite">
          {woke ? 'HE HAS YOU' : BANNER[watch]}
        </p>
      )}

      <div className="day05__meterwrap">
        <div className="day05__meterlabel">
          <span>NOISE</span>
          <span className="day05__state">
            {woke ? 'CAUGHT' : watch === 'asleep' ? 'SAFE' : watch === 'stirring' ? 'WAIT' : 'FREEZE'}
          </span>
        </div>
        <div className="day05__meter">
          <div className="day05__meterfill" style={{ width: `${Math.round(noise * 100)}%` }} />
        </div>
      </div>

      {!done && (
        <p className="day05__tell">
          {revealed.length === 0
            ? 'DRAG TO PEEL'
            : `${revealed.length} OF ${ZONES.length} — KEEP GOING`}
        </p>
      )}

      {phrases.length > 0 && !done && (
        <div className="day05__bonusbar">
          {phrases.map((b, i) => <span key={i}>{b}</span>)}
        </div>
      )}

      {woke && !done && <p className="day05__slam">YOU WOKE HIM</p>}

      {/* The briefing. Everything above is frozen behind it. */}
      {!started && (
        <div className="day05__brief" role="dialog" aria-modal="true" aria-label="How to play">
          <p className="day05__brieftag">NIGHT SHOT — 05 DEC</p>
          <h1 className="day05__title">METAMORPHOSIS</h1>
          <p className="day05__sub">SANTA IS ASLEEP IN THE CHAIR BEHIND HIM</p>
          <ol className="day05__briefsteps">
            <li><b>DRAG ON THE ELF</b> TO PEEL HIS SKIN AWAY. THE CHALLENGE IS WRITTEN UNDERNEATH — FOUR PATCHES, FOUR EXERCISES.</li>
            <li><b>WATCH THE NOISE BAR.</b> PEELING MAKES NOISE. FILL IT AND HE WAKES UP.</li>
            <li><b>WATCH SANTA.</b> <span className="day05__safe">ASLEEP</span> — PEEL FREELY. <span className="day05__wait">STIRRING</span> — GET OFF HIM. <span className="day05__freeze">LOOKING</span> — TOUCH NOTHING, AND NOTHING CALMS DOWN UNTIL HE SLEEPS AGAIN.</li>
            <li><b>THE FLIES ARE FRIENDLY.</b> TAP ONE FOR A CHRISTMAS GREETING — BUT IT BUZZES ON THE WAY OUT, SO NOT WHILE HE IS LOOKING.</li>
          </ol>
          <p className="day05__warn">WAKE HIM AND YOU DO EVERY EXERCISE TWICE</p>
          <button type="button" className="day05__start" onClick={() => setStarted(true)}>
            START
          </button>
        </div>
      )}

      {done && (
        <div className="day05__card">
          <h1 className="day05__title">{title}</h1>
          <p className="day05__sub">
            {woke ? 'HE SAW YOU. EVERYTHING IS DOUBLED.' : 'HE NEVER STIRRED'}
          </p>
          <ul className="day05__list">
            {list.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
          {phrases.length > 0 && (
            <>
              <p className="day05__sub day05__sub--bonus">WHAT THE FLIES SAID</p>
              <ul className="day05__list day05__list--bonus">
                {phrases.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}
