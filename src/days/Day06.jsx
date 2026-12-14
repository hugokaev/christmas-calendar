// Day 6 — Frog Security is guarding your letter.
//
// He just stands there. Press him and he starts talking; once he has
// said his piece, reply buttons appear under him. The whole conversation
// lives in SCRIPT below, so writing more of it means adding lines there.
//
// The old photo walk-through is saved in day06-walk.jsx.
import { useFadeIn } from './gabriel-fade-in.js'
import { useEffect, useRef, useState } from 'react'
import frogBody from '../assets/day06-frog-body.png'
import frogHead from '../assets/day06-frog-head.png'
import pupilLeft from '../assets/day06-frog-pupil-left.png'
import pupilRight from '../assets/day06-frog-pupil-right.png'
import bubble from '../assets/day06-bubble.png'
import gabrielFace from '../assets/day06-gabriel-face.png'
import letterAudio from '../assets/day06-letter.wav'
import '@fontsource/dancing-script/500.css'
import '@fontsource/dancing-script/700.css'
import './Day06.css'

// Gabriel's face, under the first mask. Set to null to show a drawn
// stand-in instead.
const GABRIEL_FACE = gabrielFace

// His ringtone: the old phone waltz (Tárrega's Gran Vals), played as
// square-wave beeps. Each note is [frequency in Hz, length in beats].
const RINGTONE = [
  [659.25, 0.5], [587.33, 0.5], [369.99, 1], [415.3, 1],
  [554.37, 0.5], [493.88, 0.5], [293.66, 1], [329.63, 1],
  [493.88, 0.5], [440, 0.5], [277.18, 1], [329.63, 1],
  [440, 3],
]
const RINGTONE_BEAT_S = 0.18
const RINGTONE_GAP_S = 0.9 // silence before it rings again

const RINGTONE_ROUNDS = 3 // then it stops, like going to voicemail

// Plays the ringtone a few times, then calls onDone. Returns a function
// that stops it early.
function startRinging(onDone) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return () => {}
  const ctx = new AudioCtx()
  const out = ctx.createGain()
  out.gain.value = 0.12
  out.connect(ctx.destination)

  const tuneLength = RINGTONE.reduce((sum, [, beats]) => sum + beats, 0) * RINGTONE_BEAT_S
  let nextStart = ctx.currentTime + 0.05
  let timer
  let rounds = 0

  function scheduleTune() {
    if (rounds === RINGTONE_ROUNDS) {
      onDone()
      return
    }
    rounds += 1
    let t = nextStart
    for (const [freq, beats] of RINGTONE) {
      const length = beats * RINGTONE_BEAT_S
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = 'square'
      osc.frequency.value = freq
      env.gain.setValueAtTime(0, t)
      env.gain.linearRampToValueAtTime(1, t + 0.01)
      env.gain.setValueAtTime(1, t + length * 0.85)
      env.gain.linearRampToValueAtTime(0, t + length * 0.95)
      osc.connect(env).connect(out)
      osc.start(t)
      osc.stop(t + length)
      t += length
    }
    nextStart += tuneLength + RINGTONE_GAP_S
    // Queue the next round a little before this one ends (or, after the
    // last round, report that it has finished).
    const wait = rounds === RINGTONE_ROUNDS ? nextStart - RINGTONE_GAP_S : nextStart - 0.3
    timer = setTimeout(scheduleTune, (wait - ctx.currentTime) * 1000)
  }

  scheduleTune()
  return () => {
    clearTimeout(timer)
    ctx.close()
  }
}

// Each step is one moment in the conversation.
//   say      his words (null = no speech bubble)
//   next     press him to go to this step
//   options  reply buttons instead: { label, go, doing, retry }
//            (doing: true = an action, shown in italics)
//            (retry: true = never greyed out after trying it)
//   back     on a step with options: the Back button goes to this step
//   reply    after this line, keep showing that step's buttons under it
//            (so you can carry on without pressing him)
//   note     what's happening, shown in italics under him
//   act      a pose: 'lookDown' or 'down' (tackled, lying flat)
//   auto     go to `next` by itself after this many ms
//   ringing  true = his pocket is ringing (it stops after a few rings)
//   ringNote like note, but only while the phone is still ringing
//   tense    true = the screen darkens and a heartbeat plays
//   flash    true = a white flash as this step starts
//   face     switch his face from here on: 'gabriel' or 'frog'
//            (the old one flies off like a mask being pulled away)
//   qte      true = the tackle quick time event; win → `win`, lose → `lose`
//   letter   true = he hands over the letter; closing it goes to `next`
const SCRIPT = {
  idle: { say: null, next: 'dots1' },
  dots1: { say: '...', next: 'dots2' },
  dots2: { say: '...', next: 'what' },
  what: {
    say: 'what.',
    options: [
      { label: "I'm here to pick up my letter.", go: 'whatLetter' },
      { label: 'Wheres Gabriel.', go: 'gabriel' },
      { label: 'try to walk past him', doing: true, go: 'no' },
    ],
  },

  // ── left: the letter ──
  whatLetter: {
    say: 'what letter.',
    options: [
      { label: "It's in a red envelope.", go: 'redEnvelope' },
      { label: 'Gabriel left it for me.', go: 'gabrielLeft' },
      { label: 'Just give me the letter.', go: 'justGive' },
    ],
    back: 'what',
  },
  redEnvelope: { say: 'I have many red envelopes. I am security.', reply: 'whatLetter' },
  gabrielLeft: { say: 'Gabriel is not here.', reply: 'whatLetter' },
  justGive: { say: 'no.', reply: 'whatLetter' },

  // ── middle: where is Gabriel ──
  gabriel: {
    say: 'Hes not here.',
    options: [
      { label: 'Is he okay?', go: 'okayDots' },
      { label: 'Why are you wearing his shoes?', go: 'shoesLook' },
    ],
    back: 'what',
  },
  okayDots: { say: '...', auto: 900, next: 'okay' },
  okay: { say: 'he is fine. do not ask again.', reply: 'gabriel' },

  shoesLook: { say: null, act: 'lookDown', auto: 2400, next: 'shoes' },
  shoes: {
    say: 'these are my shoes.',
    options: [
      { label: 'Sure they are.', go: 'sureThey' },
      { label: 'call Gabriel', doing: true, go: 'ring' },
    ],
    back: 'gabriel',
  },
  sureThey: { say: 'they are.', reply: 'shoes' },

  ring: {
    say: '...',
    ringing: true,
    ringNote: 'his pocket is ringing',
    options: [
      { label: "That's Gabriel's ringtone.", go: 'sameRingtone' },
      { label: 'confront him', doing: true, go: 'confront' },
    ],
    back: 'shoes',
  },
  confront: { say: 'that is not my phone.', ringing: true, reply: 'ring' },

  // Once you've pointed out the ringtone, you can tackle him.
  sameRingtone: {
    say: 'We just both like the same ringtone',
    ringing: true,
    note: 'he looks nervous',
    options: [
      { label: 'tackle him', doing: true, retry: true, go: 'tackle' },
      { label: 'confront him', doing: true, go: 'confrontAgain' },
    ],
    back: 'ring',
  },
  confrontAgain: { say: 'that is not my phone.', ringing: true, reply: 'sameRingtone' },

  tackle: { say: null, ringing: true, qte: true, win: 'tackled', lose: 'dodged' },
  dodged: { say: 'no.', ringing: true, note: 'he steps aside', reply: 'sameRingtone' },
  tackled: { say: null, act: 'down', note: 'you tackle him to the ground', auto: 1600, next: 'pinned' },
  pinned: {
    say: null,
    act: 'down',
    options: [{ label: 'take off his mask', doing: true, go: 'unmasked' }],
  },
  unmasked: { say: 'fine you got me. here is the letter', face: 'gabriel', next: 'giveLetter' },
  giveLetter: { say: null, face: 'gabriel', letter: true, next: 'afterLetter' },
  afterLetter: {
    say: null,
    face: 'gabriel',
    options: [{ label: 'wait if gabriel is at a gymnastics competition, who are you?', go: 'whoDots' }],
  },
  // The build-up: silence, the lights dim, a heartbeat, his hand goes up...
  whoDots: { say: '...', face: 'gabriel', tense: true, auto: 1800, next: 'whoReach' },
  whoReach: {
    say: null,
    face: 'gabriel',
    tense: true,
    act: 'tremble',
    note: 'he slowly reaches for his face',
    auto: 3400,
    next: 'secondMask',
  },
  secondMask: { say: null, face: 'frog', flash: true, note: 'he rips off another mask', auto: 2000, next: 'frogEnd' },
  frogEnd: { say: 'ribbit.', note: 'it was the frog the whole time' },

  // ── right: walk past ──
  no: { say: 'no.', reply: 'what' },
}

const LETTER = {
  greeting: 'Dear friends,',
  paragraphs: [
    'I am away today as I am doing a gymnastics competition.',
    "For today's day, your challenge is to come up with a gymnastics routine. I will score it on originality, complexity, flow and creativity. I will deduct points if you do not point your toes or bend your knees ETC. Also pick a good song to do it to. Minimum 8 moves.",
  ],
  closing: 'Kind regards,',
  signature: 'Gabriel',
}

// Gabriel's recording, played while the letter is open. It has been
// cleaned up and made louder from the original letter.wav.
const LETTER_AUDIO_FADE_MS = 700

// Soft music under the recording: slow, rolling chords, kept quiet.
// Chords are MIDI note numbers: [bass, ...arpeggio, high melody note].
const LETTER_CHORDS = [
  [48, [60, 64, 67, 71, 67, 64], 76], // C major 7
  [45, [57, 60, 64, 67, 64, 60], 72], // A minor 7
  [41, [53, 57, 60, 64, 60, 57], 69], // F major 7
  [43, [55, 59, 62, 69, 62, 59], 74], // G add 9
]
const LETTER_BAR_S = 3.6
const LETTER_MUSIC_VOLUME = 0.06

const midiToHz = (note) => 440 * 2 ** ((note - 69) / 12)

// Starts the letter music. Returns a function that fades it out.
function startLetterMusic() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return () => {}
  const ctx = new AudioCtx()

  // A quiet master volume that fades in, and a soft echo for warmth.
  const master = ctx.createGain()
  master.gain.setValueAtTime(0, ctx.currentTime)
  master.gain.linearRampToValueAtTime(LETTER_MUSIC_VOLUME, ctx.currentTime + 2.5)
  master.connect(ctx.destination)
  const echo = ctx.createDelay()
  echo.delayTime.value = 0.42
  const feedback = ctx.createGain()
  feedback.gain.value = 0.35
  const echoTone = ctx.createBiquadFilter()
  echoTone.type = 'lowpass'
  echoTone.frequency.value = 1800
  echo.connect(echoTone).connect(feedback).connect(echo)
  echoTone.connect(master)

  function tone(note, start, length, volume, type) {
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = type
    osc.frequency.value = midiToHz(note)
    env.gain.setValueAtTime(0, start)
    env.gain.linearRampToValueAtTime(volume, start + 0.04)
    env.gain.exponentialRampToValueAtTime(0.0001, start + length)
    osc.connect(env)
    env.connect(master)
    env.connect(echo)
    osc.start(start)
    osc.stop(start + length + 0.05)
  }

  let bar = 0
  let nextStart = ctx.currentTime + 0.1
  let timer

  function scheduleBar() {
    const [bass, arpeggio, melody] = LETTER_CHORDS[bar % LETTER_CHORDS.length]
    const step = LETTER_BAR_S / arpeggio.length
    tone(bass, nextStart, LETTER_BAR_S * 1.2, 0.5, 'sine')
    arpeggio.forEach((note, i) => tone(note, nextStart + i * step, step * 3, 0.22, 'triangle'))
    if (bar % 2 === 1) tone(melody, nextStart + step * 2, LETTER_BAR_S, 0.12, 'sine')
    bar += 1
    nextStart += LETTER_BAR_S
    timer = setTimeout(scheduleBar, (nextStart - ctx.currentTime - 0.5) * 1000)
  }

  scheduleBar()
  return () => {
    clearTimeout(timer)
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setValueAtTime(master.gain.value, now)
    master.gain.linearRampToValueAtTime(0, now + 1)
    setTimeout(() => ctx.close(), 1100)
  }
}

// A heartbeat that slowly speeds up, for the final reveal.
// Returns a function that stops it.
function startHeartbeat() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return () => {}
  const ctx = new AudioCtx()
  const out = ctx.createGain()
  out.gain.setValueAtTime(0, ctx.currentTime)
  out.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 1)
  out.connect(ctx.destination)

  function thump(t, volume) {
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(70, t)
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.15)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(volume, t + 0.01)
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
    osc.connect(env).connect(out)
    osc.start(t)
    osc.stop(t + 0.22)
  }

  let next = ctx.currentTime + 0.1
  let gap = 1.0
  let timer
  function beat() {
    thump(next, 0.9) // lub
    thump(next + 0.22, 0.6) // dub
    next += gap
    gap = Math.max(0.5, gap * 0.9)
    timer = setTimeout(beat, (next - ctx.currentTime - 0.2) * 1000)
  }
  beat()

  return () => {
    clearTimeout(timer)
    const now = ctx.currentTime
    out.gain.cancelScheduledValues(now)
    out.gain.setValueAtTime(out.gain.value, now)
    out.gain.linearRampToValueAtTime(0, now + 0.15)
    setTimeout(() => ctx.close(), 300)
  }
}

// Frog noises while he talks: a short, low, buzzy croak.
let croakCtx = null
export function croak() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return
  croakCtx ??= new AudioCtx()
  const ctx = croakCtx
  if (ctx.state === 'suspended') ctx.resume()
  const t = ctx.currentTime
  const pitch = 150 + Math.random() * 60

  const osc = ctx.createOscillator()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(pitch * 1.25, t)
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.8, t + 0.09)

  // A fast flutter in the volume makes it rattle like a croak.
  const flutter = ctx.createOscillator()
  flutter.frequency.value = 38
  const flutterDepth = ctx.createGain()
  flutterDepth.gain.value = 0.5
  const body = ctx.createGain()
  body.gain.value = 0.5
  flutter.connect(flutterDepth).connect(body.gain)

  const tone = ctx.createBiquadFilter()
  tone.type = 'bandpass'
  tone.frequency.value = 900
  tone.Q.value = 2.5

  const env = ctx.createGain()
  env.gain.setValueAtTime(0, t)
  env.gain.linearRampToValueAtTime(0.35, t + 0.01)
  env.gain.exponentialRampToValueAtTime(0.001, t + 0.1)

  osc.connect(body).connect(tone).connect(env).connect(ctx.destination)
  osc.start(t)
  flutter.start(t)
  osc.stop(t + 0.11)
  flutter.stop(t + 0.11)
}

// The tackle: press each key before its ring closes in.
const QTE_KEYS = [
  { key: 'q', label: 'Q', ms: 1500, left: 8, top: 18 },
  { key: 'w', label: 'W', ms: 1200, left: 40, top: 48 },
  { key: ' ', label: 'SPACE', ms: 1100, left: 22, top: 78, wide: true },
]
const QTE_GAP_MS = 250

const TYPE_SPEED_MS = 70 // per letter

// Reveals `text` one letter at a time. `skip` shows it all at once.
export function useTypewriter(text, key) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    setCount(0)
    if (!text) return
    const interval = setInterval(() => {
      setCount((n) => {
        if (n + 1 >= text.length) clearInterval(interval)
        return n + 1
      })
    }, TYPE_SPEED_MS)
    return () => clearInterval(interval)
  }, [text, key])

  const full = text ?? ''
  return {
    shown: full.slice(0, count),
    done: count >= full.length,
    skip: () => setCount(full.length),
  }
}

// Phones and tablets have no keyboard: there you tap the circles instead.
const isTouchScreen = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(hover: none) and (pointer: coarse)').matches

// Shows each key in turn with a ring shrinking onto it. Press the key (or
// tap the circle) before the ring lands, or the tackle fails.
function TackleQte({ onEnd }) {
  const [touch] = useState(isTouchScreen)
  const [index, setIndex] = useState(0)
  const [between, setBetween] = useState(true)
  const ended = useRef(false)
  const prompt = QTE_KEYS[index]

  function finish(won) {
    if (ended.current) return
    ended.current = true
    onEnd(won)
  }

  function hit() {
    if (between || ended.current) return
    if (index === QTE_KEYS.length - 1) return finish(true)
    setBetween(true)
    setIndex((n) => n + 1)
  }

  // A short pause before each key appears.
  useEffect(() => {
    if (!between) return
    const timer = setTimeout(() => setBetween(false), QTE_GAP_MS)
    return () => clearTimeout(timer)
  }, [between, index])

  // Too slow.
  useEffect(() => {
    if (between) return
    const timer = setTimeout(() => finish(false), prompt.ms)
    return () => clearTimeout(timer)
  }, [between, index]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    function onKey(event) {
      if (event.key === ' ') event.preventDefault() // no scrolling or button presses
      if (event.repeat || between) return
      if (event.key.toLowerCase() === prompt.key) hit()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  return (
    <div className="day06__qte">
      {!between && (
        <button
          type="button"
          key={index}
          className={[
            'day06__qte-key',
            prompt.wide && !touch && 'day06__qte-key--wide',
            touch && 'day06__qte-key--tap',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{ left: `${prompt.left}%`, top: `${prompt.top}%`, '--day06-qte-ms': `${prompt.ms}ms` }}
          onPointerDown={hit} // fires on touch straight away, no click delay
          tabIndex={-1}
        >
          <span className="day06__qte-ring" />
          {touch ? 'TAP' : prompt.label}
        </button>
      )}
    </div>
  )
}

export default function Day06() {
  useFadeIn()
  const [stepId, setStepId] = useState('idle')
  const [visit, setVisit] = useState(0) // retypes a line seen before
  const [letterOpen, setLetterOpen] = useState(false)
  const [face, setFace] = useState('frog')
  const [tried, setTried] = useState(() => new Set()) // options already picked
  const [oldFace, setOldFace] = useState(null) // the mask flying off
  const sceneRef = useRef(null)
  const step = SCRIPT[stepId]
  const { shown, done, skip } = useTypewriter(step.say, visit)

  function goTo(id) {
    const nextStep = SCRIPT[id]
    if (nextStep.face && nextStep.face !== face) {
      setOldFace({ face, id: Date.now() })
      setFace(nextStep.face)
    }
    setStepId(id)
    setVisit((n) => n + 1)
    if (nextStep.letter) setLetterOpen(true)
  }

  function closeLetter() {
    setLetterOpen(false)
    if (step.letter && step.next) goTo(step.next)
  }

  function endQte(won) {
    if (won) {
      sceneRef.current?.animate(
        [
          { transform: 'translate(0, 0)' },
          { transform: 'translate(-10px, 6px)' },
          { transform: 'translate(8px, -6px)' },
          { transform: 'translate(-5px, 3px)' },
          { transform: 'translate(0, 0)' },
        ],
        { duration: 350, easing: 'ease-out' },
      )
    }
    goTo(won ? step.win : step.lose)
  }

  // The phone rings a few times once the steps say it is ringing.
  const ringing = Boolean(step.ringing)
  const [rangOut, setRangOut] = useState(false)
  useEffect(() => {
    if (!ringing) return
    setRangOut(false)
    return startRinging(() => setRangOut(true))
  }, [ringing])
  const phoneRinging = ringing && !rangOut

  // A heartbeat during the final build-up.
  const tense = Boolean(step.tense)
  useEffect(() => {
    if (!tense) return
    return startHeartbeat()
  }, [tense])

  // A croak on every other letter as he types (not when a line is skipped).
  const lastCount = useRef(0)
  useEffect(() => {
    const count = shown.length
    if (count === lastCount.current + 1) {
      const char = shown[count - 1]
      const short = (step.say?.length ?? 0) <= 4
      if (char !== ' ' && (short || count % 2 === 1)) croak()
    }
    lastCount.current = count
  }, [shown]) // eslint-disable-line react-hooks/exhaustive-deps

  // Gabriel's recording, with quiet music under it, plays while the
  // letter is open. Both fade out when it is closed.
  useEffect(() => {
    if (!letterOpen) return
    const audio = new Audio(letterAudio)
    audio.play().catch(() => {}) // a browser may refuse; the letter still works
    const stopMusic = startLetterMusic()
    return () => {
      stopMusic()
      const start = audio.volume
      const fade = setInterval(() => {
        audio.volume = Math.max(0, audio.volume - start / 14)
        if (audio.volume <= 0) {
          clearInterval(fade)
          audio.pause()
        }
      }, LETTER_AUDIO_FADE_MS / 14)
    }
  }, [letterOpen])

  // Steps with `auto` move on by themselves once he has finished.
  useEffect(() => {
    if (!step.auto || !done) return
    const timer = setTimeout(() => goTo(step.next), step.auto)
    return () => clearTimeout(timer)
  }, [stepId, visit, done]) // eslint-disable-line react-hooks/exhaustive-deps

  function pressFrog() {
    if (!done) return skip() // a press while he talks finishes the line
    if (step.next && !step.letter) goTo(step.next)
  }

  const pressable = step.next && !step.auto && !step.letter

  // The buttons on show: this step's own, or the ones it replies under.
  const menu = step.options ? step : step.reply ? SCRIPT[step.reply] : null

  function pick(option) {
    if (!option.retry) setTried((old) => new Set(old).add(option.go))
    goTo(option.go)
  }

  return (
    <div className={`day06${step.qte ? ' day06--qte' : ''}${tense ? ' day06--tense' : ''}`}>
      {step.flash && <div className="day06__flash" key={`flash-${visit}`} />}
      <div className="day06__scene" ref={sceneRef}>
        <button
          type="button"
          className={[
            'day06__frog',
            pressable && 'day06__frog--pressable',
            step.act === 'lookDown' && 'day06__frog--look-down',
            step.act === 'down' && 'day06__frog--down',
            step.act === 'tremble' && 'day06__frog--tremble',
          ]
            .filter(Boolean)
            .join(' ')}
          onClick={pressFrog}
          aria-label="Frog Security"
        >
          <img src={frogBody} alt="" draggable={false} />
          <Face which={face} />
          {oldFace && (
            <Face
              which={oldFace.face}
              key={oldFace.id}
              flying
              onDone={() => setOldFace(null)}
            />
          )}
        </button>

        {phoneRinging && (
          <p className="day06__ring" aria-label="Ringing">
            ring ring!
          </p>
        )}

        {step.say && (
          <div className="day06__speech" key={visit}>
            <img className="day06__bubble" src={bubble} alt="" draggable={false} />
            <p className="day06__said" aria-live="polite">
              {shown}
            </p>
          </div>
        )}

        {step.qte && <TackleQte key={visit} onEnd={endQte} />}
      </div>

      <div className="day06__options">
        {(step.note || (phoneRinging && step.ringNote)) && (
          <p className="day06__note" key={`note-${visit}`}>
            {step.note || step.ringNote}
          </p>
        )}
        {done &&
          menu?.options.map((option) => (
            <button
              key={option.label}
              type="button"
              className={[
                'day06__option',
                option.doing && 'day06__option--doing',
                tried.has(option.go) && 'day06__option--tried',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => pick(option)}
            >
              {option.label}
            </button>
          ))}
        {done && menu?.back && (
          <button
            type="button"
            className="day06__option day06__option--back"
            onClick={() => goTo(menu.back)}
          >
            ← Back
          </button>
        )}
      </div>

      {letterOpen && (
        <div className="day06__letter-back" onClick={closeLetter}>
          <div className="day06__letter" onClick={(e) => e.stopPropagation()}>
            <p className="day06__letter-greeting">{LETTER.greeting}</p>
            {LETTER.paragraphs.map((text) => (
              <p key={text}>{text}</p>
            ))}
            <p className="day06__letter-closing">
              {LETTER.closing}
              <br />
              <span className="day06__letter-signature">{LETTER.signature}</span>
            </p>
            <button type="button" className="day06__option day06__letter-done" onClick={closeLetter}>
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// His head: the frog drawing, or Gabriel's face. `flying` sends it up and
// away like a pulled-off mask.
export function Face({ which, flying, onDone }) {
  const className = `day06__head${flying ? ' day06__head--flying' : ''}`
  const props = { onAnimationEnd: flying ? onDone : undefined }

  if (which === 'frog') {
    return (
      <span className={`${className} day06__frog-face`} {...props}>
        <img src={frogHead} alt="" draggable={false} />
        <img className="day06__pupil day06__pupil--left" src={pupilLeft} alt="" draggable={false} />
        <img className="day06__pupil day06__pupil--right" src={pupilRight} alt="" draggable={false} />
      </span>
    )
  }
  return (
    <span className={`${className} day06__face`} {...props}>
      {GABRIEL_FACE ? (
        <img src={GABRIEL_FACE} alt="Gabriel's face" draggable={false} />
      ) : (
        <span className="day06__face-stand-in">Gabriel's face here</span>
      )}
    </span>
  )
}
