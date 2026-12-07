// The last three acts of 7 December: dinner, sleep, and the dream.
//
// Dinner is the only one you play. Sleep is an animation — you have
// earned that much — and the dream is where the challenge turns up,
// because the only productive thing left is tomorrow.
//
// The lowercase filename keeps all of this out of the day-finder.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Quest } from './day07-quest.jsx'

const TABLE = new URL('../assets/day07-table.png', import.meta.url).href
const NUGGET = new URL('../assets/day07-nugget.png', import.meta.url).href
const NUGGET_COLD = new URL('../assets/day07-nugget-cold.png', import.meta.url).href
const MONSTER = new URL('../assets/day07-monster.png', import.meta.url).href
const SLEEP = new URL('../assets/day07-sleep.png', import.meta.url).href

// ── dinner ──────────────────────────────────────────────────────────
//
// Twelve nuggets and three cans. The rule that makes it a game
// rather than twelve clicks: a nugget goes cold where it sits, and
// a cold one is worth a third of a hot one. You cannot eat them all
// hot, so you are choosing an order under a clock. A can buys you a
// few seconds of eating twice as fast, which is the only way to get
// a clean plate — so when you drink matters more than that you do.

const NUGGETS = 12
const CANS = 3
const COOL_TIME = 11          // seconds from hot to stone cold
const HOT_WORTH = 10
const COLD_WORTH = 3
const TARGET = 96              // what a good plate is worth
const RUSH_TIME = 4.2          // how long a can keeps you going
const RUSH_MULTIPLIER = 2

// Where the plate actually is in the drawing, as a share of the
// stage: the art is 480x300 and the plate is an ellipse centred on
// (240, 214) with radii 150 and 56. Everything is laid out against
// those numbers, which is why the stage is pinned to the same shape
// as the picture rather than stretched over the whole window.
const PLATE = { cx: 50, cy: 71.3, rx: 31.25, ry: 18.7 }

function layout() {
  // scattered on the plate rather than in a grid, but never on top
  // of each other: a tidy ring with the middle filled in
  const out = []
  for (let i = 0; i < NUGGETS; i++) {
    const ring = i < 7 ? 0 : 1
    const n = ring === 0 ? 7 : 5
    const k = ring === 0 ? i : i - 7
    const a = (k / n) * Math.PI * 2 + (ring ? 0.6 : 0)
    const kx = ring === 0 ? 0.68 : 0.3
    const ky = ring === 0 ? 0.58 : 0.26
    out.push({
      id: i,
      x: PLATE.cx + Math.cos(a) * PLATE.rx * kx,
      y: PLATE.cy + Math.sin(a) * PLATE.ry * ky,
      tilt: (i * 37) % 60 - 30,
      born: null,
      eaten: false,
    })
  }
  return out
}

const MUNCH = ['nice', 'hot one', 'good', 'still warm', 'yes', 'lovely']
const COLDWORDS = ['cold', 'that was cold', 'gone cold', 'stone cold']

function Dinner({ onDone }) {
  const [nuggets, setNuggets] = useState(layout)
  const [cans, setCans] = useState(() => Array.from({ length: CANS }, (_, i) => ({ id: i, drunk: false })))
  const [score, setScore] = useState(0)
  const [rush, setRush] = useState(0)        // seconds of caffeine left
  const [pops, setPops] = useState([])
  const [done, setDone] = useState(false)
  const [, redraw] = useState(0)

  const startedAt = useRef(performance.now())
  const rushRef = useRef(0)
  const popId = useRef(0)

  // the plate is served all at once, so everything starts cooling now
  useEffect(() => {
    const now = performance.now()
    setNuggets((list) => list.map((n) => ({ ...n, born: now })))
  }, [])

  // one clock for the whole plate: cooling is drawn from it and the
  // caffeine runs down on it
  useEffect(() => {
    let frame = 0
    let last = performance.now()
    const tick = (now) => {
      const dt = (now - last) / 1000
      last = now
      if (rushRef.current > 0) {
        rushRef.current = Math.max(0, rushRef.current - dt)
        setRush(rushRef.current)
      }
      redraw((n) => (n + 1) % 1000)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const heat = useCallback((n) => {
    if (!n.born) return 1
    const age = (performance.now() - n.born) / 1000
    return Math.max(0, 1 - age / COOL_TIME)
  }, [])

  const pop = useCallback((x, y, text, warm) => {
    popId.current += 1
    const p = { id: popId.current, x, y, text, warm }
    setPops((all) => [...all, p])
    setTimeout(() => setPops((all) => all.filter((q) => q.id !== p.id)), 850)
  }, [])

  const eat = useCallback((n) => {
    if (n.eaten || done) return
    const h = heat(n)
    const worth = Math.round(COLD_WORTH + (HOT_WORTH - COLD_WORTH) * h)
    const got = rushRef.current > 0 ? worth * RUSH_MULTIPLIER : worth
    setScore((s) => s + got)
    pop(n.x, n.y, `+${got}`, h > 0.45)
    setNuggets((list) => list.map((m) => (m.id === n.id ? { ...m, eaten: true } : m)))
  }, [done, heat, pop])

  const drink = useCallback((can) => {
    if (can.drunk || done) return
    rushRef.current = RUSH_TIME
    setRush(RUSH_TIME)
    setCans((list) => list.map((c) => (c.id === can.id ? { ...c, drunk: true } : c)))
  }, [done])

  const left = nuggets.filter((n) => !n.eaten).length
  const cansLeft = cans.filter((c) => !c.drunk).length

  // the plate is cleared when there is nothing left to put in you
  useEffect(() => {
    if (left === 0 && cansLeft === 0 && !done) {
      const t = setTimeout(() => setDone(true), 650)
      return () => clearTimeout(t)
    }
    return undefined
  }, [left, cansLeft, done])

  if (done) {
    const good = score >= TARGET
    const secs = Math.round((performance.now() - startedAt.current) / 1000)
    return (
      <div className="day07e day07e--done">
        <div className="day07e__stage">
          <img className="day07e__room" src={TABLE} alt="" draggable="false" />
        </div>
        <div className="day07e__card">
          <p className="day07e__eyebrow">dinner</p>
          <h1 className="day07e__title">{good ? 'A clean plate.' : 'Mostly cold.'}</h1>
          <p className="day07e__score">{score}<small>a good plate is {TARGET}</small></p>
          <p className="day07e__sub">
            {good
              ? `Twelve nuggets and three cans in ${secs} seconds. Nutritionally this is a crime.`
              : `You let them go cold. ${secs} seconds and most of it was room temperature.`}
          </p>
          <button className="day07e__btn" type="button" onClick={onDone}>
            Go to bed
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={`day07e${rush > 0 ? ' day07e--rush' : ''}`}>
      <div className="day07e__stage">
        <img className="day07e__room" src={TABLE} alt="" draggable="false" />

      <div className="day07e__hud">
        <div className="day07e__meter">
          <span>Eaten</span>
          <div className="day07e__bar"><i style={{ width: `${Math.min(100, (score / TARGET) * 100)}%` }} /></div>
          <b>{score}</b>
        </div>
        <p className="day07e__hint">
          {rush > 0
            ? `CAFFEINE · ${rush.toFixed(1)}s · everything counts double`
            : 'Eat them while they are hot. A can doubles you for four seconds.'}
        </p>
      </div>

      {nuggets.filter((n) => !n.eaten).map((n) => {
        const h = heat(n)
        return (
          <button
            key={n.id}
            type="button"
            className={`day07e__nug${h < 0.3 ? ' is-cold' : ''}`}
            style={{
              left: `${n.x}%`,
              top: `${n.y}%`,
              transform: `translate(-50%, -50%) rotate(${n.tilt}deg)`,
            }}
            onClick={() => eat(n)}
            aria-label="Eat a nugget"
          >
            <img src={h < 0.3 ? NUGGET_COLD : NUGGET} alt="" draggable="false" />
            <span className="day07e__track" aria-hidden="true">
              <i style={{ width: `${h * 100}%` }} />
            </span>
          </button>
        )
      })}

      {cans.filter((c) => !c.drunk).map((c) => (
        <button
          key={c.id}
          type="button"
          className="day07e__can"
          style={{ left: `${9 + c.id * 7}%`, bottom: '5%' }}
          onClick={() => drink(c)}
          aria-label="Drink a Monster"
        >
          <img src={MONSTER} alt="" draggable="false" />
        </button>
      ))}

      {pops.map((p) => (
        <span
          key={p.id}
          className={`day07e__pop${p.warm ? ' is-warm' : ''}`}
          style={{ left: `${p.x}%`, top: `${p.y}%` }}
        >
          {p.text}
          <b>{p.warm ? MUNCH[p.id % MUNCH.length] : COLDWORDS[p.id % COLDWORDS.length]}</b>
        </span>
      ))}
      </div>
    </div>
  )
}

// ── sleep ───────────────────────────────────────────────────────────
//
// Nothing to play. The lights go down, the Zs come up, and after a
// few seconds you are gone.

const SLEEP_LINES = [
  'You put the phone face down.',
  'You actually put it face down.',
  'The room goes quiet.',
  'That is one productive thing.',
]

function Sleep({ onDone }) {
  const [line, setLine] = useState(0)
  const [out, setOut] = useState(false)

  useEffect(() => {
    const timers = SLEEP_LINES.map((_, i) => setTimeout(() => setLine(i), 700 + i * 1750))
    const fade = setTimeout(() => setOut(true), 700 + SLEEP_LINES.length * 1750)
    const end = setTimeout(onDone, 700 + SLEEP_LINES.length * 1750 + 1400)
    return () => {
      timers.forEach(clearTimeout)
      clearTimeout(fade)
      clearTimeout(end)
    }
  }, [onDone])

  return (
    <div className={`day07s${out ? ' day07s--out' : ''}`}>
      <img className="day07s__room" src={SLEEP} alt="" draggable="false" />
      <div className="day07s__zzz" aria-hidden="true">
        {['z', 'z', 'Z', 'Z'].map((z, i) => (
          <span key={i} style={{ animationDelay: `${i * 0.8}s` }}>{z}</span>
        ))}
      </div>
      <p className="day07s__line" key={line}>{SLEEP_LINES[line]}</p>
      <div className="day07s__fade" aria-hidden="true" />
    </div>
  )
}

// ── the dream ───────────────────────────────────────────────────────

const DREAM = new URL('../assets/day07-dream.png', import.meta.url).href

function Dream({ challenge, onAgain }) {
  return (
    <div className="day07d">
      <img className="day07d__sky" src={DREAM} alt="" draggable="false" />
      <div className="day07d__card">
        <p className="day07d__eyebrow">you are asleep · this is a dream</p>
        <h1 className="day07d__title">{challenge.title}</h1>
        <p className="day07d__sub">
          Your phone kept the receipt. A rep a minute, push-ups or sit-ups,
          and the dream is not open to negotiation about the total.
        </p>
        <div className="day07d__quests">
          {challenge.items.map((item, i) => (
            <Quest key={i} line={item} index={i} />
          ))}
        </div>
        <button className="day07d__btn" type="button" onClick={onAgain}>
          Do the whole day again
        </button>
      </div>
    </div>
  )
}

export { Dinner, Sleep, Dream }
