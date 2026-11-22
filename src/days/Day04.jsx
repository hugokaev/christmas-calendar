// Day 4 — the job application.
//
// A careers portal that takes itself far too seriously:
//
//   1. intro     "Thanks for applying..." and a Begin button
//   2. q0..q2    three values questions, two answers each (placeholders)
//   3. stage2    the "next stage" screen
//   4. game      stop the spinning bar inside the target, over and over,
//                faster each time (see Day04Game below)
//   5. passed / failed
//
// The questions live in QUESTIONS below — swap the text for the real ones.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './Day04.css'

const COMPANY = 'Gabgab Inc.'
const ROLE = 'Intern (unpaid)'

// Placeholders — change these whenever you decide on the real ones.
const QUESTIONS = [
  {
    text: 'A colleague takes credit for your work in a meeting. What do you do?',
    options: ['Thank them for the visibility', 'Take credit for theirs back'],
  },
  {
    text: 'Which best describes your relationship with weekends?',
    options: ['What is a weekend?', 'I am open to giving them up'],
  },
  {
    text: 'Where do you see yourself in five years?',
    options: ['In your position', 'Still waiting to hear back'],
  },
]

// ── The game ────────────────────────────────────────────────────────
//
// Fair for the first five hits. After that the dial develops opinions,
// one new bad habit per hit (they stack):
//
//   after 5 hits  the green zone creeps away from the bar
//   after 6       the bar speeds up and slows down on a whim
//   after 7       the bar changes direction when it feels like it
//   after 8       the green zone dodges when the bar gets close
//   after 9       the bar stops dead, thinks about it, then lunges
const HITS_TO_PASS = 10
const START_SPEED = 110 // degrees per second
const SPEED_STEP = 16 // added after every hit…
const SPEED_CAP_HITS = 6 // …but only for the first six, so it stays possible
const START_WIDTH = 54 // degrees of arc the target covers
const WIDTH_STEP = 3.5 // shaved off after every hit
const MIN_WIDTH = 16

const CREEP_FROM = 5
const MOODY_FROM = 6
const FLIP_FROM = 7
const DODGE_FROM = 8
const STALL_FROM = 9

const CREEP_SPEED = 28 // degrees per second the zone sidles away
const DODGES_PER_ROUND = 2

// -180..180, the signed gap between two angles
function wrap(deg) {
  return ((((deg + 180) % 360) + 360) % 360) - 180
}

// Point on the ring, 0° at the top, going clockwise.
function polar(r, deg) {
  const rad = ((deg - 90) * Math.PI) / 180
  return [100 + r * Math.cos(rad), 100 + r * Math.sin(rad)]
}

function arcPath(r, from, to) {
  const [x1, y1] = polar(r, from)
  const [x2, y2] = polar(r, to)
  const large = to - from > 180 ? 1 : 0
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`
}

function newTarget(needle, dir) {
  // Somewhere ahead of the needle, never right on top of it.
  return (needle + dir * (90 + Math.random() * 180) + 360) % 360
}

function widthFor(hits) {
  return Math.max(MIN_WIDTH, START_WIDTH - hits * WIDTH_STEP)
}

function between(a, b) {
  return a + Math.random() * (b - a)
}

// Fresh timers for each new green zone.
function startRound(st) {
  st.clock = 0
  st.moodSeed = Math.random() * 10
  st.nextFlip = between(0.6, 1.4)
  st.dodgesLeft = DODGES_PER_ROUND
  st.stallAt = between(0.5, 1.2)
  st.stallUntil = 0
  st.flipAt = 0 // when a warned-about flip will happen
  st.dodgeAt = 0 // when a warned-about dodge will happen
  st.dodgeBy = 0 // …and how far it will jump
}

// How long each trick is telegraphed for, in seconds.
const FLIP_WARNING = 0.3
const DODGE_WARNING = 0.28
const LUNGE_WARNING = 0.22

// ── Sound ───────────────────────────────────────────────────────────
//
// Everything is made on the spot with the Web Audio API, so there are no
// sound files to load. If sound is unavailable the page works the same.
//
// The game's ping climbs a major scale, one step per hit, so the tenth hit
// is two octaves above the first.
const PING_STEPS = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 19, 24] // semitones above the first note
const PING_BASE = 523.25 // C5, in Hz

let audio = null // one shared AudioContext, made on the first tap (browsers insist)

// One note: a sine wave plus optional overtones, fading out over `ring` seconds.
function tone(freq, { ring = 0.45, level = 0.28, overtones = [[2, 0.35]], delay = 0, type = 'sine' } = {}) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)()
    if (audio.state === 'suspended') audio.resume()
    const now = audio.currentTime + delay

    const out = audio.createGain()
    out.gain.setValueAtTime(0.0001, now)
    out.gain.exponentialRampToValueAtTime(level, now + 0.005)
    out.gain.exponentialRampToValueAtTime(0.0001, now + ring)
    out.connect(audio.destination)

    for (const [mult, amount] of [[1, 1], ...overtones]) {
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      osc.type = type
      osc.frequency.value = freq * mult
      gain.gain.value = amount
      osc.connect(gain).connect(out)
      osc.start(now)
      osc.stop(now + ring + 0.05)
    }
  } catch {
    // No sound available.
  }
}

function ping(hit) {
  const step = PING_STEPS[Math.min(PING_STEPS.length - 1, hit - 1)]
  const last = hit >= HITS_TO_PASS
  tone(PING_BASE * 2 ** (step / 12), {
    ring: last ? 1.2 : 0.45,
    overtones: last ? [[2, 0.35], [3, 0.15]] : [[2, 0.35]],
  })
}

// A tiny click for a counter rolling over.
function tick(freq) {
  tone(freq, { ring: 0.05, level: 0.08, overtones: [], type: 'triangle' })
}

// A punchy smack.
function thwack() {
  tone(55, { ring: 0.7, level: 0.6, overtones: [[1.5, 0.5], [2, 0.3]] }) // the weight
  tone(160, { ring: 0.2, level: 0.25, overtones: [[0.5, 0.8]], type: 'square' }) // the crack
  tone(1800, { ring: 0.04, level: 0.1, overtones: [], type: 'triangle' }) // the snap
}

// A heavy landing.
function thud() {
  tone(90, { ring: 0.5, level: 0.5, overtones: [[1.5, 0.4]] })
}

// Up a major chord and ring out.
function fanfare() {
  ;[0, 4, 7, 12, 16].forEach((semi, i) =>
    tone(PING_BASE * 2 ** (semi / 12), {
      delay: i * 0.08,
      ring: i === 4 ? 1.6 : 0.6,
      level: 0.22,
      overtones: [[2, 0.3], [3, 0.1]],
    }),
  )
}

function Day04Game({ onEnd }) {
  const [phase, setPhase] = useState('ready') // ready | playing | hit | missed
  const [angle, setAngle] = useState(0)
  const [hits, setHits] = useState(0)
  const [target, setTarget] = useState(() => newTarget(0, 1))
  const [flash, setFlash] = useState(null) // 'hit' | 'miss'
  const [stalled, setStalled] = useState(false)
  const [needle, setNeedle] = useState('') // '' | 'flip' | 'lunge' | 'fast' | 'slow'
  const [ghost, setGhost] = useState(null) // where the zone is about to jump to

  const s = useRef({ angle: 0, dir: 1, hits: 0, target, inside: false, last: 0 })
  const raf = useRef(0)
  const phaseRef = useRef(phase)
  phaseRef.current = phase

  const width = widthFor(hits)

  const miss = useCallback(() => {
    cancelAnimationFrame(raf.current)
    setPhase('missed')
    setFlash('miss')
    setStalled(false)
    setNeedle('')
    setGhost(null)
    onEnd(s.current.hits, false)
  }, [onEnd])

  const tick = useCallback(
    (now) => {
      const st = s.current
      const dt = Math.min(0.05, (now - st.last) / 1000)
      st.last = now
      st.clock += dt
      const h = st.hits
      const half = widthFor(h) / 2
      const far = Math.abs(wrap(st.target - st.angle)) > half + 50

      let speed = START_SPEED + Math.min(h, SPEED_CAP_HITS) * SPEED_STEP

      // Moody: surges and sulks. The needle glows hot when it is about to rush.
      let mood = ''
      if (h >= MOODY_FROM) {
        const t = st.clock + st.moodSeed
        const factor = 1 + 0.45 * Math.sin(t * 3.1) + 0.2 * Math.sin(t * 7.3)
        speed *= factor
        if (factor > 1.3) mood = 'fast'
        else if (factor < 0.7) mood = 'slow'
      }

      // Stall: stops dead for a moment, goes red, then lunges.
      if (h >= STALL_FROM && far && st.stallUntil === 0 && st.clock >= st.stallAt) {
        st.stallUntil = st.clock + between(0.55, 0.9)
        setStalled(true)
      }
      let tell = ''
      if (st.stallUntil > 0) {
        if (st.clock < st.stallUntil) {
          speed = 0
          if (st.clock > st.stallUntil - LUNGE_WARNING) tell = 'lunge'
        }
        // The lunge, which calms down as soon as it nears the zone.
        else if (st.clock < st.stallUntil + 0.35 && far) speed *= 2
        else {
          st.stallUntil = 0
          st.stallAt = st.clock + between(1.2, 2.2)
          setStalled(false)
        }
      }

      // Flip: the needle flashes, then it turns round. Only well away from the zone.
      if (h >= FLIP_FROM) {
        if (st.flipAt === 0 && st.clock >= st.nextFlip && far && st.stallUntil === 0) {
          st.flipAt = st.clock + FLIP_WARNING
        }
        if (st.flipAt > 0) {
          if (st.clock >= st.flipAt) {
            if (far) st.dir = -st.dir
            st.flipAt = 0
            st.nextFlip = st.clock + between(0.9, 1.8)
          } else tell = tell || 'flip'
        }
      }
      setNeedle(tell || mood)

      st.angle = (st.angle + st.dir * speed * dt + 360) % 360

      // Creep: the zone sidles away from the bar.
      if (h >= CREEP_FROM) {
        st.target = (st.target + st.dir * CREEP_SPEED * dt + 360) % 360
      }

      // Dodge: as the bar closes in, the zone blinks and an outline shows
      // where it is going — then it jumps there. A couple of times a round.
      const ahead = wrap(st.target - st.angle) * st.dir // how far in front of the bar
      if (
        h >= DODGE_FROM &&
        st.dodgesLeft > 0 &&
        st.dodgeAt === 0 &&
        ahead > half &&
        ahead - half < Math.max(20, speed * 0.32)
      ) {
        st.dodgesLeft -= 1
        st.dodgeAt = st.clock + DODGE_WARNING
        st.dodgeBy = st.dir * between(55, 85)
      }
      if (st.dodgeAt > 0 && st.clock >= st.dodgeAt) {
        st.target = (st.target + st.dodgeBy + 360) % 360
        st.dodgeAt = 0
        st.inside = false
      }
      setGhost(st.dodgeAt > 0 ? (st.target + st.dodgeBy + 360) % 360 : null)

      const inside = Math.abs(wrap(st.angle - st.target)) <= half
      // Sailed straight through the target without stopping: too slow.
      if (st.inside && !inside) {
        st.inside = false
        setAngle(st.angle)
        setTarget(st.target)
        miss()
        return
      }
      st.inside = inside
      setAngle(st.angle)
      setTarget(st.target)
      raf.current = requestAnimationFrame(tick)
    },
    [miss],
  )

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const press = useCallback(() => {
    const st = s.current
    const p = phaseRef.current
    if (p === 'ready') {
      setPhase('playing')
      startRound(st)
      st.last = performance.now()
      raf.current = requestAnimationFrame(tick)
      return
    }
    if (p !== 'playing') return

    if (Math.abs(wrap(st.angle - st.target)) > widthFor(st.hits) / 2) {
      miss()
      return
    }

    st.hits += 1
    setHits(st.hits)
    ping(st.hits)
    if (st.hits >= HITS_TO_PASS) {
      cancelAnimationFrame(raf.current)
      setPhase('hit')
      setStalled(false)
      onEnd(st.hits, true)
      return
    }
    st.dir = -st.dir // it turns round after every hit
    st.target = newTarget(st.angle, st.dir)
    st.inside = false
    startRound(st)
    setStalled(false)
    setNeedle('')
    setGhost(null)
    setTarget(st.target)
  }, [tick, miss, onEnd])

  useEffect(() => {
    function onKey(e) {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault()
        if (!e.repeat) press()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press])

  const [nx, ny] = polar(78, angle)
  const unhinged = phase === 'playing' && hits >= STALL_FROM
  let hubText = HITS_TO_PASS - hits
  if (hits >= STALL_FROM) hubText = stalled ? '…' : '?'

  return (
    <div className="day04__game">
      <div className="day04__gamebar">
        <span>Assessment</span>
        <span>
          {hits} / {HITS_TO_PASS}
        </span>
      </div>

      <button
        type="button"
        className={[
          'day04__dial',
          flash && `day04__dial--${flash}`,
          unhinged && 'day04__dial--unhinged',
          (needle === 'flip' || needle === 'lunge') && `day04__dial--${needle}`,
        ]
          .filter(Boolean)
          .join(' ')}
        onPointerDown={(e) => {
          e.preventDefault()
          press()
        }}
        aria-label="Stop the bar"
      >
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle className="day04__ring" cx="100" cy="100" r="78" />
          {phase !== 'ready' && (
            <path
              className={`day04__target${ghost !== null ? ' day04__target--blink' : ''}`}
              d={arcPath(78, target - width / 2, target + width / 2)}
            />
          )}
          {ghost !== null && (
            <path className="day04__ghost" d={arcPath(78, ghost - width / 2, ghost + width / 2)} />
          )}
          <line
            className={`day04__needle${needle ? ` day04__needle--${needle}` : ''}`}
            x1="100"
            y1="100"
            x2={nx}
            y2={ny}
          />
          <circle className="day04__hub" cx="100" cy="100" r="30" />
          <text className="day04__count" x="100" y="100">
            {hubText}
          </text>
        </svg>
      </button>

      <p className="day04__gamehint">
        {phase === 'ready' && 'Tap or press Space.'}
        {phase === 'playing' && 'Stop the bar in the green.'}
              </p>
    </div>
  )
}

// ── The bill ────────────────────────────────────────────────────────
//
// Nobody is rejected. Everybody gets the job — on the condition that they
// do the push-ups. The results screen counts UP to the worst case, then
// knocks off a chunk for everything you managed:
const PUSHUPS_START = 100 // where the counter climbs to
const PUSHUPS_PER_HIT = 3 // knocked off for every hit on your best go
const PUSHUPS_PER_RETRY = 1 // knocked off for every time you tried again…
const MAX_PERSISTENCE_DISCOUNT = 5 // …up to this many
const PUSHUPS_DIAL_DEFEATED = 30 // knocked off if you actually beat the dial
const LUCK_MIN = 1 // and a random amount, for no reason at all
const LUCK_MAX = 5

const SCORING_MESSAGES = [
  'Scanning application…',
  'Analysing vibes…',
  'Checking star sign…',
  'Calculating score…',
]
const SCORING_SECONDS = 7

function billFor(attempts, bestHits) {
  const deductions = []
  if (bestHits > 0) {
    deductions.push({
      label: `Hits landed (${bestHits} × ${PUSHUPS_PER_HIT})`,
      reps: bestHits * PUSHUPS_PER_HIT,
    })
  }
  const retries = attempts - 1
  if (retries > 0) {
    deductions.push({
      label: `Persistence (${retries} ${retries === 1 ? 'retry' : 'retries'})`,
      reps: Math.min(MAX_PERSISTENCE_DISCOUNT, retries * PUSHUPS_PER_RETRY),
    })
  }
  deductions.push({
    label: 'Pure luck',
    reps: LUCK_MIN + Math.floor(Math.random() * (LUCK_MAX - LUCK_MIN + 1)),
  })
  if (bestHits >= HITS_TO_PASS) {
    deductions.push({ label: 'Dial defeated', reps: PUSHUPS_DIAL_DEFEATED })
  }
  const total = PUSHUPS_START - deductions.reduce((sum, d) => sum + d.reps, 0)
  return { start: PUSHUPS_START, deductions, total }
}

// A suspiciously precise number out of 100.
function scoreFor(attempts, bestHits) {
  const raw = 38 + bestHits * 5.3 + Math.min(5, attempts - 1) * 0.9 + Math.random() * 3
  return Math.max(12.4, Math.min(97.9, raw)).toFixed(1)
}

function Day04Scoring({ onDone }) {
  const [elapsed, setElapsed] = useState(0)
  const finished = elapsed >= SCORING_SECONDS

  useEffect(() => {
    const started = performance.now()
    const timer = setInterval(() => {
      const t = (performance.now() - started) / 1000
      setElapsed(t)
      if (t >= SCORING_SECONDS) clearInterval(timer)
    }, 100)
    return () => clearInterval(timer)
  }, [])

  // Rushes to 90%, then crawls, like every progress bar ever.
  const share = Math.min(1, elapsed / SCORING_SECONDS)
  const percent = finished ? 100 : Math.min(99, share < 0.6 ? share * 150 : 90 + (share - 0.6) * 25)
  const message = finished
    ? 'Review complete.'
    : SCORING_MESSAGES[Math.min(SCORING_MESSAGES.length - 1, Math.floor(share * SCORING_MESSAGES.length))]

  return (
    <div className="day04__scoring">
      {finished ? (
        <div className="day04__tick" aria-hidden="true">
          ✓
        </div>
      ) : (
        <div className="day04__spinner" aria-hidden="true" />
      )}
      <p className="day04__eyebrow">AI review</p>
      <p className="day04__scoremsg" key={message}>
        {message}
      </p>
      <div className="day04__progress day04__progress--ai" aria-hidden="true">
        <div style={{ width: `${percent}%` }} />
      </div>
      <p className="day04__small">{Math.floor(percent)}%</p>
      {finished && (
        <button type="button" className="day04__btn day04__btn--big" onClick={onDone}>
          See results
        </button>
      )}
    </div>
  )
}

// ── The results ─────────────────────────────────────────────────────
//
// The number rolls up to the worst case and slams down. Then each thing
// you achieved slides in and chews a chunk off it, with rising clicks, a
// ping and a burst of sparks. The last number glows green to a fanfare.
const COUNT_UP_MS = 2200
const BETWEEN_MS = 900

function makeBurst(count, spread) {
  return {
    id: Math.random(),
    sparks: Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2
      const distance = spread * (0.5 + Math.random() * 0.7)
      return {
        dx: Math.cos(angle) * distance,
        dy: Math.sin(angle) * distance,
        hue: [140, 48, 210, 330, 25][Math.floor(Math.random() * 5)],
        size: 5 + Math.random() * 6,
        spin: Math.random() * 720 - 360,
      }
    }),
  }
}

function Day04Results({ bill, onDone }) {
  const [value, setValue] = useState(0)
  const [shown, setShown] = useState(0) // how many deductions have slid in
  const [stage, setStage] = useState('counting') // counting | deducting | done
  const [pop, setPop] = useState(0) // bump to replay the number's pop
  const [bursts, setBursts] = useState([])
  const [knock, setKnock] = useState(0) // bump to replay the knocked-back jolt
  const [chunks, setChunks] = useState([]) // "−X" pieces falling off the number
  const [impact, setImpact] = useState(false) // the whole card shudders on each hit

  useEffect(() => {
    let dead = false
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))

    function burst(count, spread) {
      const b = makeBurst(count, spread)
      setBursts((all) => [...all, b])
      setTimeout(() => !dead && setBursts((all) => all.filter((x) => x !== b)), 1200)
    }

    // Roll the number from `from` to `to`, easing out, calling onStep each time it changes.
    function roll(from, to, ms, onStep) {
      return new Promise((resolve) => {
        const t0 = performance.now()
        let last = from
        function frame(now) {
          if (dead) return resolve()
          const p = Math.min(1, (now - t0) / ms)
          const v = Math.round(from + (to - from) * (1 - (1 - p) ** 3))
          if (v !== last) {
            last = v
            setValue(v)
            onStep(v, p)
          }
          if (p < 1) requestAnimationFrame(frame)
          else resolve()
        }
        requestAnimationFrame(frame)
      })
    }

    async function run() {
      await wait(400)
      if (dead) return
      await roll(0, bill.start, COUNT_UP_MS, (v) => tick(160 + (v / bill.start) * 500))
      if (dead) return
      thud()
      setPop((p) => p + 1)
      await wait(BETWEEN_MS + 250)

      let current = bill.start
      for (let i = 0; i < bill.deductions.length; i++) {
        if (dead) return
        setStage('deducting')
        setShown(i + 1)
        tone(330, { ring: 0.12, level: 0.12, overtones: [] }) // the line whooshing in
        await wait(700) // let it hang there a moment before it lands
        if (dead) return

        // Smack: the number gets knocked and a "−X" chunk breaks off and falls.
        const reps = bill.deductions[i].reps
        thwack()
        setKnock((k) => k + 1)
        setImpact(true)
        setTimeout(() => !dead && setImpact(false), 450)
        const chunk = { id: Math.random(), text: `−${reps}`, drift: Math.random() * 80 - 40 }
        setChunks((all) => [...all, chunk])
        setTimeout(() => !dead && setChunks((all) => all.filter((c) => c !== chunk)), 1300)

        const next = current - reps
        await roll(current, next, 600 + reps * 12, (v, p) => tick(520 + p * 700 + i * 120))
        if (dead) return
        current = next
        ping(4 + i * 3)
        setPop((p) => p + 1)
        burst(14, 70)
        await wait(BETWEEN_MS)
      }

      if (dead) return
      setStage('done')
      setPop((p) => p + 1)
      fanfare()
      burst(42, 150)
    }

    run()
    return () => {
      dead = true
    }
  }, [bill])

  return (
    <div className={`day04__results day04__results--${stage}${impact ? ' day04__results--impact' : ''}`}>
      <p className="day04__eyebrow">Push-ups required</p>

      <div className="day04__bignum-wrap">
        <span className={knock ? 'day04__knock' : ''} key={`k${knock}`}>
          <span className="day04__bignum" key={pop}>
            {value}
          </span>
        </span>
        {chunks.map((c) => (
          <span className="day04__chunk" key={c.id} style={{ '--drift': `${c.drift}px` }}>
            {c.text}
          </span>
        ))}
        {bursts.map((b) => (
          <span className="day04__burst" key={b.id} aria-hidden="true">
            {b.sparks.map((s, i) => (
              <i
                key={i}
                style={{
                  '--dx': `${s.dx}px`,
                  '--dy': `${s.dy}px`,
                  '--spin': `${s.spin}deg`,
                  width: s.size,
                  height: s.size * 0.6,
                  background: `hsl(${s.hue} 85% 55%)`,
                }}
              />
            ))}
          </span>
        ))}
      </div>

      <ul className="day04__deductions">
        {bill.deductions.slice(0, shown).map((d) => (
          <li key={d.label} className="day04__deduction">
            <span>{d.label}</span>
            <strong>−{d.reps}</strong>
          </li>
        ))}
      </ul>

      {stage === 'done' && bill.deductions.length === 0 && (
        <p className="day04__small">No deductions.</p>
      )}
      {stage === 'done' && (
        <button type="button" className="day04__btn" onClick={onDone}>
          Done
        </button>
      )}
    </div>
  )
}

// ── The page ────────────────────────────────────────────────────────
export default function Day04() {
  // intro | q0 | q1 | q2 | stage2 | game | scoring | offer | hired
  const [step, setStep] = useState('intro')
  const [attempt, setAttempt] = useState(0)
  const [gameOver, setGameOver] = useState(null) // { hits, passed } once the dial wins (or you do)
  const [bestHits, setBestHits] = useState(0)
  const [score, setScore] = useState(null)
  const [bill, setBill] = useState(null)

  const attempts = attempt + 1
  const qIndex = step.startsWith('q') ? Number(step.slice(1)) : null
  const progress =
    step === 'intro'
      ? 0
      : qIndex !== null
        ? (qIndex + 1) / 6
        : step === 'stage2' || step === 'game'
          ? 4 / 6
          : step === 'scoring'
            ? 5 / 6
            : 1

  function answer() {
    setStep(qIndex < QUESTIONS.length - 1 ? `q${qIndex + 1}` : 'stage2')
  }

  // Start the game again from scratch, counting the attempt.
  function retry(event) {
    event?.currentTarget.blur() // so Space goes to the game, not this button
    setAttempt((a) => a + 1)
    setGameOver(null)
    setStep('game')
  }

  const onEnd = useCallback((hits, passed) => {
    setGameOver({ hits, passed })
    setBestHits((best) => Math.max(best, hits))
  }, [])

  function submit() {
    setScore(scoreFor(attempts, bestHits))
    setBill(billFor(attempts, bestHits))
    setStep('scoring')
  }

  const onScored = useCallback(() => setStep('offer'), [])

  return (
    <div className="day04">
      <header className="day04__top">
        <Link className="day04__back" to="/">
          ← Calendar
        </Link>
        <span className="day04__logo">{COMPANY}</span>
      </header>

      <main className="day04__card">
        <p className="day04__role">{ROLE}</p>
        <div className="day04__progress" aria-hidden="true">
          <div style={{ width: `${progress * 100}%` }} />
        </div>

        {step === 'intro' && (
          <section className="day04__step" key="intro">
            <h1>Thanks for applying.</h1>
            <p>
              To determine whether you&rsquo;re a good fit, we will ask a few questions about
              your character and our company values.
            </p>
            <button type="button" className="day04__btn" onClick={() => setStep('q0')}>
              Begin
            </button>
          </section>
        )}

        {qIndex !== null && (
          <section className="day04__step" key={step}>
            <p className="day04__eyebrow">
              Question {qIndex + 1} of {QUESTIONS.length}
            </p>
            <h2>{QUESTIONS[qIndex].text}</h2>
            <div className="day04__options">
              {QUESTIONS[qIndex].options.map((opt) => (
                <button key={opt} type="button" className="day04__option" onClick={answer}>
                  {opt}
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 'stage2' && (
          <section className="day04__step" key="stage2">
            <p className="day04__eyebrow">Stage 2</p>
            <h2>Reaction assessment</h2>
            <p>Stop the bar in the green.</p>
            <button type="button" className="day04__btn" onClick={() => setStep('game')}>
              Start
            </button>
          </section>
        )}

        {step === 'game' && (
          <section className="day04__step" key={`game${attempt}`}>
            <Day04Game onEnd={onEnd} />

            {gameOver && (
              <div className="day04__over">
                <p>
                  {gameOver.hits} / {HITS_TO_PASS}
                </p>
                <div className="day04__overbtns">
                  {!gameOver.passed && (
                    <button type="button" className="day04__retry" onClick={retry}>
                      Play again
                    </button>
                  )}
                  <button type="button" className="day04__btn" onClick={submit}>
                    Submit application
                  </button>
                </div>
              </div>
            )}

            <footer className="day04__attempts">
              <span>
                Attempt <strong>{attempts}</strong>
              </span>
              {!gameOver && (
                <button type="button" className="day04__retry" onClick={retry}>
                  ↻ Retry
                </button>
              )}
            </footer>
          </section>
        )}

        {step === 'scoring' && (
          <section className="day04__step" key="scoring">
            <Day04Scoring onDone={onScored} />
          </section>
        )}

        {step === 'offer' && (
          <section className="day04__step" key="offer">
            <p className="day04__eyebrow">Score</p>
            <div className="day04__score">
              <span>{score}</span>
              <small>/ 100</small>
            </div>
            <h2>You got the role.</h2>
            <p>Conditional on:</p>

            <Day04Results bill={bill} onDone={() => setStep('hired')} />
          </section>
        )}

        {step === 'hired' && (
          <section className="day04__step" key="hired">
            <p className="day04__eyebrow">Hired</p>
            <h2>Welcome to {COMPANY}</h2>
            <p>Salary: exposure.</p>
          </section>
        )}
      </main>
    </div>
  )
}
