// Day 4 — the job application.
//
// A careers portal that takes itself far too seriously:
//
//   1. intro     "Thanks for applying..." and a Begin button
//   2. q0..q4    "personality" sliders: lean towards one statement or the other
//   3. stage2    the "next stage" screen
//   4. game      stop the spinning bar inside the target, over and over,
//                faster each time (see Day04Game below)
//   5. passed / failed
//
// The slider questions live in QUESTIONS below.
import { useFadeIn } from './gabriel-fade-in.js'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import '@fontsource/pixelify-sans/400.css'
import '@fontsource/pixelify-sans/700.css'
// The drawing with the litter on the ground cut out, plus the cut-out bits,
// so they can blow about. day04-outside.png is the untouched original.
import outsideArt from '../assets/day04-outside-bg.png'
import stickArt from '../assets/day04-ground-stick.png'
import paperArt from '../assets/day04-ground-paper.png'
import peelArt from '../assets/day04-ground-peel.png'
import './Day04.css'

const COMPANY = 'Gabgab Inc.'
const ROLE = 'Junior Senior Intern (unpaid) (full-time)'
const TAGLINE = 'We’re like a family (legally distinct)'
// Scrolls along the top of the site, forever.
const TICKER = [
  'Optimising workflows',
  'Now hiring',
  'Competitive salary',
  'Meow meow meow',
]

// Each one is a slider between two statements. Slide towards the one you
// agree with more, or leave it in the middle if you can't decide.
//
// Whichever side you lean towards knocks some push-ups off at the end
// (leftPerk / rightPerk). Sitting in the middle gets you nothing.
const QUESTIONS = [
  {
    text: 'I see myself as more…',
    left: 'Efficient',
    right: 'Lazy',
    leftPerk: { label: 'Efficiency bonus', reps: 5 },
    rightPerk: { label: 'Honesty about laziness', reps: 3 },
  },
  {
    text: 'Which describes you better?',
    left: 'Hard working',
    right: 'Independent',
    leftPerk: { label: 'Hard worker', reps: 4 },
    rightPerk: { label: 'Needs no supervision', reps: 6 },
  },
  {
    text: 'Which describes you better?',
    left: 'Like feet',
    right: 'Have no money',
    leftPerk: { label: 'Toe picture consent', reps: 12 },
    rightPerk: { label: 'Poverty discount', reps: 7 },
  },
  {
    text: 'Would you rather…',
    left: 'Femboy for a day but you have erectile dysfunction',
    right: 'Loving relationship forever but everyone gets cancer',
    leftPerk: { label: 'Femboy for a day', reps: 10 },
    rightPerk: { label: 'Cancer sympathy', reps: 8 },
  },
  {
    text: 'Which describes you better?',
    left: 'Loser',
    right: 'Chud',
    leftPerk: { label: 'Self-awareness', reps: 3 },
    rightPerk: { label: 'Chud allowance', reps: 4 },
  },
]
const SLIDER_STOPS = 3 // stops each side of the middle (7 in all)

// The slider is drawn as pixels on a small grid: a straight track and a
// round knob that slides along it.
const SL_W = 64
const SL_H = 15
const SL_LEFT = 6 // first stop, in grid pixels
const SL_RIGHT = 57 // last stop
const SL_Y = 6 // the track's middle row
const SL_KNOB_R = 4.6 // radius of the round knob

function stopX(step) {
  return Math.round(SL_LEFT + ((step + SLIDER_STOPS) * (SL_RIGHT - SL_LEFT)) / (SLIDER_STOPS * 2))
}

// The knob's pixels around its centre, worked out once.
const SL_KNOB = (() => {
  const pixels = []
  const r = Math.ceil(SL_KNOB_R)
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy)
      if (d > SL_KNOB_R) continue
      let tone = d > SL_KNOB_R - 1.2 ? 'rim' : 'handle'
      if (tone === 'handle' && dx + dy <= -3) tone = 'shine' // light from the top left
      pixels.push({ dx, dy, tone })
    }
  }
  return pixels
})()

function Day04Slider({ question, onNext }) {
  const [value, setValue] = useState(0) // −3 … 3, 0 = right in the middle
  const valueRef = useRef(0)
  const boxRef = useRef(null)
  const dragging = useRef(false)

  // Move to a stop, with a little click if it actually moved.
  function moveTo(next) {
    const clamped = Math.max(-SLIDER_STOPS, Math.min(SLIDER_STOPS, next))
    if (clamped === valueRef.current) return
    valueRef.current = clamped
    setValue(clamped)
    tone(1500 + clamped * 70, { ring: 0.03, level: 0.05, overtones: [], type: 'triangle' })
  }

  // Snap to the stop nearest the pointer.
  function slideTo(e) {
    const box = boxRef.current.getBoundingClientRect()
    const gridX = ((e.clientX - box.left) / box.width) * SL_W - 0.5
    const per = (SL_RIGHT - SL_LEFT) / (SLIDER_STOPS * 2)
    moveTo(Math.round((gridX - SL_LEFT) / per) - SLIDER_STOPS)
  }

  function onKey(e) {
    const nudge = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]
    if (!nudge) return
    e.preventDefault()
    moveTo(value + nudge)
  }

  const knobX = stopX(value)
  const midX = stopX(0)
  const fillFrom = Math.min(knobX, midX)
  const fillTo = Math.max(knobX, midX)

  return (
    <div className="day04__sliderwrap">
      <div className="day04__ends">
        <span className={value < 0 ? 'day04__end--on' : ''}>{question.left}</span>
        <span className={value > 0 ? 'day04__end--on' : ''}>{question.right}</span>
      </div>

      <div
        ref={boxRef}
        className="day04__slider"
        role="slider"
        tabIndex={0}
        aria-label={`${question.left} or ${question.right}`}
        aria-valuemin={-SLIDER_STOPS}
        aria-valuemax={SLIDER_STOPS}
        aria-valuenow={value}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          e.preventDefault()
          e.currentTarget.setPointerCapture(e.pointerId)
          e.currentTarget.focus()
          dragging.current = true
          slideTo(e)
        }}
        onPointerMove={(e) => dragging.current && slideTo(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <svg viewBox={`0 0 ${SL_W} ${SL_H}`} shapeRendering="crispEdges" aria-hidden="true">
          {/* the track: dark outline, grey inside, yellow from the middle to the knob */}
          <rect className="day04__px--rim" x={SL_LEFT - 3} y={SL_Y - 2} width={SL_RIGHT - SL_LEFT + 7} height="5" />
          <rect className="day04__px--face" x={SL_LEFT - 2} y={SL_Y - 1} width={SL_RIGHT - SL_LEFT + 5} height="3" />
          {value !== 0 && (
            <rect className="day04__px--fill" x={fillFrom} y={SL_Y - 1} width={fillTo - fillFrom + 1} height="3" />
          )}
          {/* a notch under every stop, the middle one a bit longer */}
          {Array.from({ length: SLIDER_STOPS * 2 + 1 }, (_, i) => (
            <rect
              key={i}
              className="day04__notch--off"
              x={stopX(i - SLIDER_STOPS)}
              y={SL_Y + 5}
              width="1"
              height={i === SLIDER_STOPS ? 4 : 3}
            />
          ))}
          {/* the round knob */}
          {SL_KNOB.map((p) => (
            <rect
              key={`${p.dx},${p.dy}`}
              className={`day04__px--${p.tone}`}
              x={knobX + p.dx}
              y={SL_Y + p.dy}
              width="1"
              height="1"
            />
          ))}
        </svg>
      </div>

      <button type="button" className="day04__btn" onClick={() => onNext(value)}>
        Next
      </button>
    </div>
  )
}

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

// Phones (iPhones especially) only allow sound if it's switched on during a
// tap, so call this straight from a click handler.
function unlockAudio() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)()
    if (audio.state !== 'running') audio.resume()
  } catch {
    // No sound available.
  }
}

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

// The big blows for beating the dial: deeper, louder and longer each time
// (power 1, 2, 3).
function heavyThwack(power) {
  const weight = 55 - power * 8
  tone(weight, { ring: 0.8 + power * 0.35, level: 0.45 + power * 0.12, overtones: [[1.5, 0.5], [2, 0.3]] })
  tone(weight / 2, { ring: 0.6 + power * 0.3, level: 0.3 + power * 0.1, overtones: [] }) // the rumble
  tone(140 - power * 15, { ring: 0.25, level: 0.25, overtones: [[0.5, 0.8]], type: 'square' }) // the crack
  tone(1800, { ring: 0.05, level: 0.12, overtones: [], type: 'triangle' }) // the snap
  if (power >= 3) tone(40, { ring: 1.6, level: 0.5, overtones: [[1.5, 0.3]], delay: 0.08 }) // aftershock
}

// A heavy landing.
function thud() {
  tone(90, { ring: 0.5, level: 0.5, overtones: [[1.5, 0.4]] })
}

// The little brass bell over a shop door: a few quick, uneven jingles.
// The odd overtones (2.76×, 5.4×) are what make it sound like a bell.
const BELL_FREQ = 2350 // Hz
function doorBell() {
  const bell = [[2.76, 0.35], [5.4, 0.12]]
  tone(BELL_FREQ, { ring: 1.4, level: 0.16, overtones: bell })
  tone(BELL_FREQ * 1.06, { ring: 1.1, level: 0.1, overtones: bell, delay: 0.11 })
  tone(BELL_FREQ * 0.97, { ring: 0.9, level: 0.07, overtones: bell, delay: 0.24 })
  tone(BELL_FREQ * 1.03, { ring: 0.7, level: 0.04, overtones: bell, delay: 0.4 })
}

// One keyboard key: a 25 ms tick of noise, filtered so it sounds like
// plastic. `big` is the space bar (lower). `at` is an audio-clock time,
// or leave it out for "now".
let keyBuffer = null
function keyClick({ at, level = 0.05, pan = 0, big = false } = {}) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)()
    if (audio.state === 'suspended') audio.resume()
    if (!keyBuffer) {
      keyBuffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.025), audio.sampleRate)
      const data = keyBuffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    const when = at ?? audio.currentTime
    const src = audio.createBufferSource()
    src.buffer = keyBuffer
    src.playbackRate.value = between(0.8, 1.2)
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = big ? between(700, 1000) : between(1800, 3200)
    filter.Q.value = 1.2
    const gain = audio.createGain()
    gain.gain.setValueAtTime(level * between(0.5, 1) * (big ? 1.3 : 1), when)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.03)
    let chain = src.connect(filter).connect(gain)
    if (audio.createStereoPanner) {
      const panner = audio.createStereoPanner()
      panner.pan.value = pan
      chain = chain.connect(panner)
    }
    chain.connect(audio.destination)
    src.start(when)
  } catch {
    // No sound available.
  }
}

// A quiet office: somebody, somewhere, typing. Short bursts of soft key
// clicks with long pauses between, each burst from a slightly different
// spot left or right, like different desks. Returns a function to stop it.
const OFFICE_LEVEL = 0.025 // very quiet on purpose
const OFFICE_PAUSE_MS = [2500, 9000] // silence between bursts
const OFFICE_BURST_KEYS = [4, 22] // keys per burst
function startOffice() {
  let timer
  let stopped = false
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)()

    function burst() {
      if (stopped) return
      const pan = between(-0.6, 0.6)
      const keys = Math.round(between(...OFFICE_BURST_KEYS))
      let at = audio.currentTime + 0.05
      for (let i = 0; i < keys; i++) {
        keyClick({ at, level: OFFICE_LEVEL, pan, big: Math.random() < 0.15 })
        at += between(0.07, 0.2) + (Math.random() < 0.1 ? between(0.2, 0.5) : 0) // the odd hesitation
      }
      const burstMs = (at - audio.currentTime) * 1000
      timer = setTimeout(burst, burstMs + between(...OFFICE_PAUSE_MS))
    }
    timer = setTimeout(burst, between(1200, 3000))
  } catch {
    // No sound available.
  }
  return function stopOffice() {
    stopped = true
    clearTimeout(timer)
  }
}

// The street: a car going by every so often, swooshing from one side to the
// other, and now and then somebody beeps their horn. Returns a function that
// fades it all out and stops it.
const CAR_LEVEL = 0.06
const HONK_LEVEL = 0.03
const CAR_GAP_S = [4, 13] // seconds between cars
const HONK_CHANCE = 0.3 // share of cars that beep
function startStreet() {
  let timer
  let stopped = false
  let out = null
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)()
    out = audio.createGain()
    out.gain.value = 1
    out.connect(audio.destination)

    // Two seconds of rumbly noise for the tyres, looped.
    const road = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
    const data = road.getChannelData(0)
    let last = 0
    for (let i = 0; i < data.length; i++) {
      last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04
      data[i] = last * 3
    }

    // A beep (or two) of a car horn, from where the car is.
    function honk(at, pan) {
      const times = Math.random() < 0.5 ? [0] : [0, 0.22]
      const pitch = between(0.85, 1.15)
      for (const t of times) {
        const len = t === 0 && times.length === 1 ? between(0.25, 0.5) : 0.14
        const gain = audio.createGain()
        gain.gain.setValueAtTime(0.0001, at + t)
        gain.gain.exponentialRampToValueAtTime(HONK_LEVEL, at + t + 0.02)
        gain.gain.setValueAtTime(HONK_LEVEL, at + t + len)
        gain.gain.exponentialRampToValueAtTime(0.0001, at + t + len + 0.05)
        const muffle = audio.createBiquadFilter()
        muffle.type = 'lowpass'
        muffle.frequency.value = 1800
        let chain = muffle.connect(gain)
        if (audio.createStereoPanner) {
          const p = audio.createStereoPanner()
          p.pan.value = pan
          chain = chain.connect(p)
        }
        chain.connect(out)
        for (const f of [392 * pitch, 494 * pitch]) {
          const osc = audio.createOscillator()
          osc.type = 'square'
          osc.frequency.value = f
          osc.connect(muffle)
          osc.start(at + t)
          osc.stop(at + t + len + 0.1)
        }
      }
    }

    function car() {
      if (stopped) return
      const now = audio.currentTime + 0.05
      const dur = between(3, 5.5) // seconds from faint to gone
      const mid = now + dur * between(0.45, 0.55) // when it's right in front
      const dir = Math.random() < 0.5 ? -1 : 1 // left→right or right→left
      const loud = CAR_LEVEL * between(0.6, 1.2)

      // Swells as it comes, fades as it goes.
      const gain = audio.createGain()
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(loud, mid)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur)

      // Brighter up close, muffled far away.
      const distance = audio.createBiquadFilter()
      distance.type = 'lowpass'
      distance.frequency.setValueAtTime(300, now)
      distance.frequency.exponentialRampToValueAtTime(1400, mid)
      distance.frequency.exponentialRampToValueAtTime(300, now + dur)

      let chain = distance.connect(gain)
      if (audio.createStereoPanner) {
        const p = audio.createStereoPanner()
        p.pan.setValueAtTime(-0.9 * dir, now)
        p.pan.linearRampToValueAtTime(0.9 * dir, now + dur)
        chain = chain.connect(p)
      }
      chain.connect(out)

      // Tyres on the road.
      const tyres = audio.createBufferSource()
      tyres.buffer = road
      tyres.loop = true
      tyres.connect(distance)
      tyres.start(now, Math.random() * 2)
      tyres.stop(now + dur + 0.1)

      // The engine hum, dropping in pitch as it passes (the "neeeoww").
      const engine = audio.createOscillator()
      const engineLevel = audio.createGain()
      engine.type = 'sawtooth'
      const hz = between(70, 115)
      engine.frequency.setValueAtTime(hz * 1.08, now)
      engine.frequency.linearRampToValueAtTime(hz * 1.04, mid - 0.15)
      engine.frequency.linearRampToValueAtTime(hz * 0.94, mid + 0.15)
      engine.frequency.linearRampToValueAtTime(hz * 0.92, now + dur)
      engineLevel.gain.value = 0.25
      engine.connect(engineLevel).connect(distance)
      engine.start(now)
      engine.stop(now + dur + 0.1)

      if (Math.random() < HONK_CHANCE) honk(mid - between(0.6, 0.1), 0.5 * dir * between(-1, 1))

      timer = setTimeout(car, (dur * 0.5 + between(...CAR_GAP_S)) * 1000)
    }
    timer = setTimeout(car, between(1500, 4000))
  } catch {
    // No sound available.
  }

  return function stopStreet(fadeSeconds = 0.3) {
    if (stopped) return
    stopped = true
    clearTimeout(timer)
    if (!out) return
    try {
      const t = audio.currentTime
      out.gain.setValueAtTime(out.gain.value, t)
      out.gain.linearRampToValueAtTime(0, t + fadeSeconds)
      setTimeout(() => out.disconnect(), (fadeSeconds + 0.2) * 1000)
    } catch {
      // Already gone.
    }
  }
}

// Wind: soft noise through a filter that slowly drifts. It comes in gusts
// with near-quiet lulls between them, rather than a constant whoosh. Returns a function that fades it out and stops it.
const WIND_LEVEL = 0.07
function startWind() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)()
    const now = audio.currentTime

    // Two seconds of random noise, looped.
    const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < data.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02 // softened ("brown") noise
      data[i] = last * 3.5
    }
    const noise = audio.createBufferSource()
    noise.buffer = buffer
    noise.loop = true

    // The whistle: a band of the noise that wanders up and down.
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 500
    filter.Q.value = 0.8
    const drift = audio.createOscillator()
    const driftAmount = audio.createGain()
    drift.frequency.value = 0.07
    driftAmount.gain.value = 300
    drift.connect(driftAmount).connect(filter.frequency)

    // Gusts: the volume rises and falls on two slow, out-of-step waves.
    const gust = audio.createGain()
    gust.gain.value = 0.45
    const gustA = audio.createOscillator()
    const gustB = audio.createOscillator()
    const gustAAmount = audio.createGain()
    const gustBAmount = audio.createGain()
    gustA.frequency.value = 0.09 // a gust every ~11 s…
    gustB.frequency.value = 0.031 // …some much bigger than others
    gustAAmount.gain.value = 0.27
    gustBAmount.gain.value = 0.18
    gustA.connect(gustAAmount).connect(gust.gain)
    gustB.connect(gustBAmount).connect(gust.gain)

    // Fade in gently.
    const out = audio.createGain()
    out.gain.setValueAtTime(0.0001, now)
    out.gain.exponentialRampToValueAtTime(WIND_LEVEL, now + 2.5)

    noise.connect(filter).connect(gust).connect(out).connect(audio.destination)
    const sources = [noise, drift, gustA, gustB]
    sources.forEach((s) => s.start(now))

    // Browsers keep sound muted until the first tap or key press.
    function wake() {
      if (audio.state === 'suspended') audio.resume()
    }
    wake()
    const events = ['pointerdown', 'keydown']
    events.forEach((e) => window.addEventListener(e, wake))

    let stopped = false
    return function stopWind(fadeSeconds = 0.3) {
      if (stopped) return
      stopped = true
      events.forEach((e) => window.removeEventListener(e, wake))
      const t = audio.currentTime
      out.gain.cancelScheduledValues(t)
      out.gain.setValueAtTime(Math.max(out.gain.value, 0.0001), t)
      out.gain.exponentialRampToValueAtTime(0.0001, t + fadeSeconds)
      sources.forEach((s) => s.stop(t + fadeSeconds + 0.05))
    }
  } catch {
    return () => {} // No sound available.
  }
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
const PUSHUPS_START = 250 // where the counter climbs to
const PUSHUPS_PER_HIT = 8 // knocked off for every hit on your best go
const PUSHUPS_PER_RETRY = 3 // knocked off for every time you tried again…
const MAX_PERSISTENCE_DISCOUNT = 15 // …up to this many
// Beating the dial lands as three heavy blows, the last one the heaviest.
// Even a perfect run (10 hits, max persistence, max luck, the biggest perk
// on every question) leaves 13.
const PUSHUPS_DIAL_DEFEATED = [25, 30, 35]
const LUCK_MIN = 5 // and a random amount, for no reason at all
const LUCK_MAX = 15

const SCORING_MESSAGES = [
  'Scanning application…',
  'Analysing vibes…',
  'Checking star sign…',
  'Calculating score…',
]
const SCORING_SECONDS = 7

function billFor(attempts, bestHits, answers) {
  const deductions = []
  // The slider answers come first: one line for each side you leaned towards.
  QUESTIONS.forEach((q, i) => {
    const lean = answers[i] || 0
    const perk = lean < 0 ? q.leftPerk : lean > 0 ? q.rightPerk : null
    if (perk) deductions.push({ ...perk, quick: true }) // small ones land faster
  })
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
    deductions.push({
      label: 'Dial defeated',
      reps: PUSHUPS_DIAL_DEFEATED.reduce((a, b) => a + b, 0),
      blows: PUSHUPS_DIAL_DEFEATED,
    })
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
const COUNT_UP_MS = 1100 // how long the number takes to climb to the start
const BETWEEN_MS = 1500 // pause after each line lands, before the next slides in
const HANG_MS = 1300 // how long a line sits there before it lands
const ROLL_SLOWDOWN = 1.8 // how much slower the number rolls down on each hit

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
        const quick = bill.deductions[i].quick
        await wait(quick ? HANG_MS / 2 : HANG_MS) // let it hang there a moment before it lands
        if (dead) return

        // Smack: the number gets knocked and a "−X" chunk breaks off and falls.
        // Most lines land as one blow; beating the dial lands as several,
        // each heavier than the last.
        const blows = bill.deductions[i].blows || [bill.deductions[i].reps]
        for (let b = 0; b < blows.length; b++) {
          if (dead) return
          const reps = blows[b]
          const heavy = blows.length > 1 ? b + 1 : 0 // 0 = a normal hit, 1–3 = heavier and heavier
          if (heavy) heavyThwack(heavy)
          else thwack()
          setKnock((k) => k + 1)
          setImpact(heavy || 'normal')
          setTimeout(() => !dead && setImpact(false), 450 + heavy * 150)
          const chunk = {
            id: Math.random(),
            text: `−${reps}`,
            drift: Math.random() * 80 - 40,
            size: 1 + heavy * 0.35,
          }
          setChunks((all) => [...all, chunk])
          setTimeout(() => !dead && setChunks((all) => all.filter((c) => c !== chunk)), 1300)
          if (heavy) burst(14 + heavy * 10, 70 + heavy * 30)

          const next = current - reps
          await roll(current, next, (heavy ? 450 : 600 + reps * 12) * (quick ? 1 : ROLL_SLOWDOWN), (v, p) =>
            tick(520 + p * 700 + i * 120),
          )
          if (dead) return
          current = next
          if (b < blows.length - 1) await wait(900 + heavy * 300) // wind up for the next one
        }
        // Each line pings a step higher; only the last one gets the long ring.
        const isLast = i === bill.deductions.length - 1
        ping(isLast ? 12 : Math.min(3 + i, 9))
        setPop((p) => p + 1)
        burst(14, 70)
        await wait(quick ? BETWEEN_MS / 2 : BETWEEN_MS)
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
    <div
      className={`day04__results day04__results--${stage}${
        impact ? ` day04__results--impact day04__results--impact-${impact}` : ''
      }`}
    >
      <p className="day04__eyebrow">Push-ups required</p>

      <div className="day04__bignum-wrap">
        <span className={knock ? 'day04__knock' : ''} key={`k${knock}`}>
          <span className="day04__bignum" key={pop}>
            {value}
          </span>
        </span>
        {chunks.map((c) => (
          <span
            className="day04__chunk"
            key={c.id}
            style={{ '--drift': `${c.drift}px`, fontSize: `calc(clamp(2rem, 8vw, 3rem) * ${c.size})` }}
          >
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
          Accept offer
        </button>
      )}
    </div>
  )
}

// ── Typed text ──────────────────────────────────────────────────────
//
// Types out every bit of text inside it, one letter at a time, like a
// slow page loading. Buttons stay hidden until the typing finishes.
// Click anywhere on it to skip ahead.
const TYPE_MS = 22 // per letter
const PAGE_LOAD_MS = 450 // blank page before the typing starts

function TypeIn({ children, delay = PAGE_LOAD_MS, onDone }) {
  const ref = useRef(null)
  const skip = useRef(null)
  const [done, setDone] = useState(false)
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  useLayoutEffect(() => {
    const walker = document.createTreeWalker(ref.current, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) =>
        n.parentElement.closest('button') || !n.nodeValue.trim()
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    })
    const parts = []
    while (walker.nextNode()) parts.push({ node: walker.currentNode, full: walker.currentNode.nodeValue })
    parts.forEach((p) => (p.node.nodeValue = ''))

    let i = 0
    let shown = 0
    let timer
    let finished = false
    function finish() {
      if (finished) return
      finished = true
      clearTimeout(timer)
      parts.forEach((p) => (p.node.nodeValue = p.full))
      setDone(true)
      onDoneRef.current?.()
    }
    function tick() {
      while (i < parts.length && shown >= parts[i].full.length) {
        i++
        shown = 0
      }
      if (i >= parts.length) return finish()
      shown++
      parts[i].node.nodeValue = parts[i].full.slice(0, shown)
      timer = setTimeout(tick, TYPE_MS)
    }
    skip.current = finish
    timer = setTimeout(tick, delay)
    return () => {
      clearTimeout(timer)
      parts.forEach((p) => (p.node.nodeValue = p.full))
    }
  }, [delay])

  return (
    <div
      ref={ref}
      className={`day04-type${done ? '' : ' day04-type--busy'}`}
      onClick={() => skip.current?.()}
    >
      {children}
    </div>
  )
}

// ── The opening ─────────────────────────────────────────────────────
//
// Black screen. A line types out (with key clicks), fades away, a second
// line types out with a long pause in the middle, then a Continue button.
// Continue fades into the outside scene.
const OPENING_LINE_1 = 'this day was inspired by my frustrations when applying to a job.'
const OPENING_LINE_2 = ['why', ' is it like this...'] // a pause between the two parts
const OPENING_TYPE_MS = 55 // per letter
const OPENING_PAUSE_MS = 1300 // the "why … " pause
const OPENING_HOLD_MS = 1600 // how long the first line stays before fading
const OPENING_FADE_MS = 900

function Day04Opening({ onDone }) {
  const [line, setLine] = useState(1) // which line is showing
  const [text, setText] = useState('')
  const [fading, setFading] = useState(false) // the first line fading out
  const [ready, setReady] = useState(false) // Continue is showing

  useEffect(() => {
    let dead = false
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))

    async function type(prefix, part) {
      for (let i = 1; i <= part.length; i++) {
        if (dead) return
        setText(prefix + part.slice(0, i))
        const ch = part[i - 1]
        if (ch !== ' ') keyClick({ level: 0.05 })
        else keyClick({ level: 0.05, big: true })
        await wait(OPENING_TYPE_MS * between(0.6, 1.5) + (/[.,]/.test(ch) ? 200 : 0))
      }
    }

    async function run() {
      await wait(1000) // a moment of black first
      await type('', OPENING_LINE_1)
      await wait(OPENING_HOLD_MS)
      if (dead) return
      setFading(true)
      await wait(OPENING_FADE_MS + 500)
      if (dead) return
      setFading(false)
      setLine(2)
      setText('')
      await wait(300)
      await type('', OPENING_LINE_2[0])
      await wait(OPENING_PAUSE_MS)
      await type(OPENING_LINE_2[0], OPENING_LINE_2[1])
      await wait(700)
      if (!dead) setReady(true)
    }
    run()
    return () => {
      dead = true
    }
  }, [])

  return (
    <div className="day04-open">
      <Link className="day04-out__back" to="/">
        ← Calendar
      </Link>
      <p className={`day04-open__line${fading ? ' day04-open__line--gone' : ''}`} key={line}>
        {text}
        {!ready && <span className="day04-open__caret" aria-hidden="true" />}
      </p>
      {ready && (
        <button
          type="button"
          className="day04-open__go"
          onClick={() => {
            unlockAudio() // during the tap, so phones let the wind and cars play
            onDone()
          }}
        >
          Continue
        </button>
      )}
    </div>
  )
}

// ── The outside scene ───────────────────────────────────────────────
//
// Shown before the portal. Click the door → "Apply to job?" → fade to
// black → the portal fades in.
//
// The drawing is src/assets/day04-outside.png (100 × 100 pixels). If you
// redraw it, move DOOR so the clickable box sits over the door. Turn on
// SHOW_DOOR_BOX to see the box while you line it up.
const OUTSIDE_ART = outsideArt // null = a plain placeholder scene
const OUTSIDE_RATIO = 1 // the drawing's width ÷ height
const ART_SIZE = 100 // the drawing's width in pixels

// Litter that shuffles in the wind. x, y, w, h are in the drawing's own
// pixels; each one moves by whole pixels only, so it stays crisp.
const GROUND_BITS = [
  { name: 'stick', art: stickArt, x: 7, y: 78, w: 9, h: 11 },
  { name: 'paper', art: paperArt, x: 61, y: 71, w: 13, h: 11 },
  { name: 'peel', art: peelArt, x: 83, y: 76, w: 14, h: 19 },
]
const DOOR = { left: 16, top: 16, width: 29, height: 51 } // % of the scene
const SHOW_DOOR_BOX = false
const FADE_MS = 900

const IDLE_HINT_MS = 10000 // door starts pulsing after this long with no activity

function Day04Outside({ onEnter }) {
  const [asking, setAsking] = useState(false)
  const [idle, setIdle] = useState(false)
  const stopWind = useRef(null)

  // Wind blowing the whole time you're outside.
  useEffect(() => {
    stopWind.current = startWind()
    return () => stopWind.current?.()
  }, [])

  // Cars going by (and the odd horn) while you're outside.
  const stopStreet = useRef(null)
  useEffect(() => {
    stopStreet.current = startStreet()
    return () => stopStreet.current?.()
  }, [])

  // Through the door: the bell jingles and the street fades with the screen.
  const entered = useRef(false)
  function enter() {
    if (entered.current) return // one jingle, even on a double click
    entered.current = true
    doorBell()
    stopWind.current?.(FADE_MS / 1000)
    stopStreet.current?.(FADE_MS / 1000)
    onEnter()
  }

  // Any mouse, touch or key activity resets the timer and stops the pulse.
  useEffect(() => {
    let timer
    function wake() {
      setIdle(false)
      clearTimeout(timer)
      timer = setTimeout(() => setIdle(true), IDLE_HINT_MS)
    }
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll']
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }))
    wake()
    return () => {
      clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, wake))
    }
  }, [])

  return (
    <div className="day04-out">
      <Link className="day04-out__back" to="/">
        ← Calendar
      </Link>

      <div
        className={`day04-out__scene${OUTSIDE_ART ? '' : ' day04-out__scene--placeholder'}`}
        style={{
          aspectRatio: OUTSIDE_RATIO,
          '--ratio': OUTSIDE_RATIO,
          backgroundImage: OUTSIDE_ART ? `url(${OUTSIDE_ART})` : undefined,
        }}
      >
        {OUTSIDE_ART &&
          GROUND_BITS.map((bit) => (
            <img
              key={bit.name}
              src={bit.art}
              alt=""
              aria-hidden="true"
              className={`day04-out__bit day04-out__bit--${bit.name}`}
              style={{
                left: `${(bit.x / ART_SIZE) * 100}%`,
                top: `${(bit.y / (ART_SIZE / OUTSIDE_RATIO)) * 100}%`,
                width: `${(bit.w / ART_SIZE) * 100}%`,
                height: `${(bit.h / (ART_SIZE / OUTSIDE_RATIO)) * 100}%`,
                '--px-x': `${100 / bit.w}%`, // one drawing pixel, sideways
                '--px-y': `${100 / bit.h}%`, // one drawing pixel, up and down
              }}
            />
          ))}

        {!OUTSIDE_ART && (
          <div className="day04-out__placeholder" aria-hidden="true">
            <div className="day04-out__building" />
            <span className="day04-out__sign">JOB CENTRE</span>
            <div className="day04-out__ground" />
          </div>
        )}

        <button
          type="button"
          className={`day04-out__door${SHOW_DOOR_BOX ? ' day04-out__door--debug' : ''}${
            OUTSIDE_ART ? '' : ' day04-out__door--drawn'
          }${idle && !asking ? ' day04-out__door--hint' : ''}`}
          style={{
            left: `${DOOR.left}%`,
            top: `${DOOR.top}%`,
            width: `${DOOR.width}%`,
            height: `${DOOR.height}%`,
          }}
          aria-label="Door"
          onClick={() => setAsking(true)}
        />
      </div>

      {asking && (
        <div className="day04-out__popup-wrap" onClick={() => setAsking(false)}>
          <div
            className="day04-out__popup"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <TypeIn delay={0}>
              <p>Apply to job?</p>
            </TypeIn>
            <div className="day04-out__choices">
              <button type="button" className="day04__btn" onClick={enter} autoFocus>
                Yes
              </button>
              <button type="button" className="day04__retry" onClick={() => setAsking(false)}>
                Nah
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── The page ────────────────────────────────────────────────────────
export default function Day04() {
  useFadeIn()
  // opening → outside-in → outside → fading-out → fading-in → inside
  const [scene, setScene] = useState('opening')

  // Each fade moves on to the next scene by itself.
  useEffect(() => {
    const next = { 'outside-in': 'outside', 'fading-out': 'fading-in', 'fading-in': 'inside' }[scene]
    if (!next) return
    const t = setTimeout(() => setScene(next), FADE_MS)
    return () => clearTimeout(t)
  }, [scene])

  // 'in' = fading to black, 'out' = fading up from black.
  const black =
    scene === 'fading-out' ? 'in' : scene === 'fading-in' || scene === 'outside-in' ? 'out' : null

  let page
  if (scene === 'opening') page = <Day04Opening onDone={() => setScene('outside-in')} />
  else if (scene === 'outside-in' || scene === 'outside' || scene === 'fading-out')
    page = <Day04Outside onEnter={() => setScene((s) => (s === 'outside' ? 'fading-out' : s))} />
  else page = <Day04Portal />

  return (
    <>
      {page}
      {black && <div className={`day04-fade day04-fade--${black}`} aria-hidden="true" />}
    </>
  )
}

function Day04Portal() {
  // intro | q0 … q4 | stage2 | game | scoring | offer | hired
  const [step, setStep] = useState('intro')

  // Faint office typing in the background the whole time you're applying.
  useEffect(() => startOffice(), [])
  const [attempt, setAttempt] = useState(0)
  const [gameOver, setGameOver] = useState(null) // { hits, passed } once the dial wins (or you do)
  const [bestHits, setBestHits] = useState(0)
  const [score, setScore] = useState(null)
  const [bill, setBill] = useState(null)

  const attempts = attempt + 1
  const qIndex = step.startsWith('q') ? Number(step.slice(1)) : null
  const totalSteps = QUESTIONS.length + 3
  const progress =
    step === 'intro'
      ? 0
      : qIndex !== null
        ? (qIndex + 1) / totalSteps
        : step === 'stage2' || step === 'game'
          ? (QUESTIONS.length + 1) / totalSteps
          : step === 'scoring'
            ? (QUESTIONS.length + 2) / totalSteps
            : 1

  const [answers, setAnswers] = useState([]) // each slider's final position, −3 … 3

  function answer(value) {
    setAnswers((all) => {
      const next = [...all]
      next[qIndex] = value
      return next
    })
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
    setBill(billFor(attempts, bestHits, answers))
    setStep('scoring')
  }

  const onScored = useCallback(() => setStep('offer'), [])
  const [offerTyped, setOfferTyped] = useState(false)

  return (
    <div className="day04">
      <Link className="day04__back" to="/">
        ← Calendar
      </Link>

      {/* A pretend browser window. The X does nothing, on purpose. */}
      <div className="day04-win">
        <div className="day04-win__titlebar">
          <span className="day04-win__tab">{COMPANY} | Careers</span>
          <button type="button" className="day04-win__x" aria-label="Close" tabIndex={-1}>
            X
          </button>
        </div>
        <div className="day04-win__nav" aria-hidden="true">
          <span className="day04-win__navbtn">&lt;</span>
          <span className="day04-win__navbtn">&gt;</span>
          <span className="day04-win__url">
            https://careers.gabgab.inc/apply
            <span className="day04-win__load" key={step} />
          </span>
        </div>

        <div className="day04-win__page">
          <header className="day04__top">
            <div className="day04__brand">
              <span className="day04__logo">
                {COMPANY}
                <sup>™</sup>
              </span>
              <span className="day04__tagline">{TAGLINE}</span>
            </div>
            <nav className="day04__fakenav" aria-hidden="true">
              <span>Synergy</span>
              <span>Careers</span>
              <span>Our Feelings</span>
            </nav>
          </header>

          <div className="day04__ticker" aria-hidden="true">
            <div>
              {[0, 1, 2, 3].map((copy) => (
                <span key={copy}>
                  {TICKER.map((t) => (
                    <span key={t}>★ {t} </span>
                  ))}
                </span>
              ))}
            </div>
          </div>

          <main className="day04__card">
            <p className="day04__role">{ROLE}</p>
            <div className="day04__progress" aria-hidden="true">
              <div style={{ width: `${progress * 100}%` }} />
            </div>

            {step === 'intro' && (
              <section className="day04__step" key="intro">
                <TypeIn delay={FADE_MS}>
                  <h1>Thanks for applying.</h1>
                  <p>
                    To determine whether you&rsquo;re a good fit, we will ask a few questions about
                    your character and our company values.
                  </p>
                  <button type="button" className="day04__btn" onClick={() => setStep('q0')}>
                    Begin
                  </button>
                </TypeIn>
              </section>
            )}

            {qIndex !== null && (
              <section className="day04__step" key={step}>
                <TypeIn>
                  <p className="day04__eyebrow">
                    Question {qIndex + 1} of {QUESTIONS.length}
                  </p>
                  <h2>{QUESTIONS[qIndex].text}</h2>
                  <Day04Slider question={QUESTIONS[qIndex]} onNext={answer} />
                </TypeIn>
              </section>
            )}

            {step === 'stage2' && (
              <section className="day04__step" key="stage2">
                <TypeIn>
                  <p className="day04__eyebrow">Stage 2</p>
                  <h2>Reaction assessment</h2>
                  <p>Stop the bar in the green.</p>
                  <button type="button" className="day04__btn" onClick={() => setStep('game')}>
                    Start
                  </button>
                </TypeIn>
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
              <section className="day04__step day04__step--plain" key="offer">
                <TypeIn onDone={() => setOfferTyped(true)}>
                  <p className="day04__eyebrow">Score</p>
                  <div className="day04__score">
                    <span>{score}</span>
                    <small>/ 100</small>
                  </div>
                  <h2>You got the role.</h2>
                  <p>Conditional on:</p>
                </TypeIn>

                {offerTyped && <Day04Results bill={bill} onDone={() => setStep('hired')} />}
              </section>
            )}

            {step === 'hired' && (
              <section className="day04__step day04__step--plain" key="hired">
                <TypeIn>
                  <p className="day04__eyebrow">Hired</p>
                  <h2>Welcome to {COMPANY}</h2>
                  <p>Salary: exposure.</p>
                </TypeIn>
              </section>
            )}
          </main>

          <footer className="day04__footer">
            GabGab Inc may store toe pictures for up to 120 days for legal reasons
          </footer>
        </div>
      </div>
    </div>
  )
}
