// 18 December — the music in the living room.
//
// No audio files: a music box plays Silent Night (Gruber, 1818, long out
// of copyright) over a soft organ pad, through a wobbly old-radio filter,
// with the fire crackling underneath. Everything is made on the spot.
// The browser stays silent until the page is clicked, so start() must be
// called from a press.

let ctx = null
let master = null
let radio = null // the music goes through this; the fire does not
let noiseBuf = null
let timer = null
let nextBar = 0
let barIndex = 0
let muted = false

const BAR = 2.1 // seconds per 6/8 bar: slow and sleepy
const EIGHTH = BAR / 6
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12)

// Melody, one bar each: [midi note, length in eighths]
const G4 = 67, A4 = 69, E4 = 64, D5 = 74, B4 = 71, C5 = 72, F5 = 77, E5 = 76
const C4 = 60, F4 = 65, D4 = 62
const MELODY = [
  [[G4, 3], [A4, 1], [G4, 2]], [[E4, 6]],
  [[G4, 3], [A4, 1], [G4, 2]], [[E4, 6]],
  [[D5, 4], [D5, 2]], [[B4, 6]],
  [[C5, 4], [C5, 2]], [[G4, 6]],
  [[A4, 4], [A4, 2]], [[C5, 3], [B4, 1], [A4, 2]],
  [[G4, 3], [A4, 1], [G4, 2]], [[E4, 6]],
  [[A4, 4], [A4, 2]], [[C5, 3], [B4, 1], [A4, 2]],
  [[G4, 3], [A4, 1], [G4, 2]], [[E4, 6]],
  [[D5, 4], [D5, 2]], [[F5, 3], [D5, 1], [B4, 2]],
  [[C5, 6]], [[E5, 6]],
  [[C5, 3], [G4, 1], [E4, 2]], [[G4, 3], [F4, 1], [D4, 2]],
  [[C4, 6]], [],
]
const C = [48, 55, 64], F = [41, 57, 65], G7 = [43, 53, 59]
const CHORDS = [C, C, C, C, G7, G7, C, C, F, F, C, C, F, F, C, C, G7, G7, C, C, C, G7, C, C]

export function isMuted() {
  return muted
}

export function setMuted(m) {
  muted = m
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.7, ctx.currentTime, 0.1)
}

/** Call from a click. Safe to call more than once. */
export function start() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    return
  }
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  ctx = new AC()

  master = ctx.createGain()
  master.gain.value = 0
  master.gain.setTargetAtTime(muted ? 0 : 0.7, ctx.currentTime, 1.2) // fade in
  master.connect(ctx.destination)

  // The old radio: a gentle band-pass and a slow tape wobble on a delay.
  const low = ctx.createBiquadFilter()
  low.type = 'lowpass'
  low.frequency.value = 3200
  const high = ctx.createBiquadFilter()
  high.type = 'highpass'
  high.frequency.value = 120
  const wobble = ctx.createDelay(0.05)
  wobble.delayTime.value = 0.012
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 0.6
  const depth = ctx.createGain()
  depth.gain.value = 0.0025
  lfo.connect(depth).connect(wobble.delayTime)
  lfo.start()
  radio = ctx.createGain()
  radio.gain.value = 0.9
  radio.connect(wobble).connect(low).connect(high).connect(master)

  // A short echo so the music box rings in the room.
  const echo = ctx.createDelay(1)
  echo.delayTime.value = 0.33
  const feedback = ctx.createGain()
  feedback.gain.value = 0.28
  const echoOut = ctx.createGain()
  echoOut.gain.value = 0.22
  radio.connect(echo)
  echo.connect(feedback).connect(echo)
  echo.connect(echoOut).connect(low)

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noiseBuf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

  startFire()
  nextBar = ctx.currentTime + 0.6
  barIndex = 0
  timer = setInterval(schedule, 200)
}

export function stop() {
  clearInterval(timer)
  timer = null
  if (ctx) ctx.close()
  ctx = null
}

// Keep a little over one bar queued up ahead.
function schedule() {
  if (!ctx) return
  while (nextBar < ctx.currentTime + BAR * 1.5) {
    const i = barIndex % MELODY.length
    const verse = Math.floor(barIndex / MELODY.length)
    let t = nextBar
    for (const [note, len] of MELODY[i]) {
      // Every other verse, the music box plays an octave up. Sometimes a
      // note comes out a semitone wrong, because the box is very old.
      const oops = Math.random() < 0.015 ? 1 : 0
      musicBox(hz(note + (verse % 2 ? 12 : 0) + oops), t, len * EIGHTH)
      t += len * EIGHTH
    }
    pad(CHORDS[i], nextBar, BAR)
    nextBar += BAR
    barIndex++
  }
}

function musicBox(freq, t, len) {
  const out = ctx.createGain()
  out.gain.setValueAtTime(0.0001, t)
  out.gain.exponentialRampToValueAtTime(0.22, t + 0.005)
  out.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(1.4, len * 1.4))
  out.connect(radio)
  // A sine with a bright, quickly fading overtone: a tine being plucked.
  for (const [mult, level] of [[1, 1], [2.76, 0.35], [5.4, 0.12]]) {
    const osc = ctx.createOscillator()
    osc.frequency.value = freq * mult
    const g = ctx.createGain()
    g.gain.setValueAtTime(level, t)
    if (mult > 1) g.gain.exponentialRampToValueAtTime(0.001, t + 0.25)
    osc.connect(g).connect(out)
    osc.start(t)
    osc.stop(t + Math.max(1.5, len * 1.5))
  }
}

function pad(notes, t, len) {
  for (const note of notes) {
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.value = hz(note)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.035, t + 0.5)
    g.gain.setValueAtTime(0.035, t + len - 0.3)
    g.gain.linearRampToValueAtTime(0.0001, t + len + 0.2)
    osc.connect(g).connect(radio)
    osc.start(t)
    osc.stop(t + len + 0.3)
  }
}

// The fireplace: a low rumble and random little pops.
function startFire() {
  const rumble = ctx.createBufferSource()
  rumble.buffer = noiseBuf
  rumble.loop = true
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 400
  const g = ctx.createGain()
  g.gain.value = 0.05
  rumble.connect(lp).connect(g).connect(master)
  rumble.start()

  const pop = () => {
    if (!ctx) return
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = noiseBuf
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 1500 + Math.random() * 3000
    const pg = ctx.createGain()
    pg.gain.setValueAtTime(0.05 + Math.random() * 0.12, t)
    pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.03 + Math.random() * 0.05)
    src.connect(bp).connect(pg).connect(master)
    src.start(t, Math.random())
    src.stop(t + 0.1)
    setTimeout(pop, 60 + Math.random() * (Math.random() < 0.2 ? 90 : 700))
  }
  pop()
}

// A little bell when a present is opened.
export function jingle() {
  if (!ctx) return
  const t = ctx.currentTime
  ;[88, 91, 96].forEach((n, i) => musicBox(hz(n), t + i * 0.07, 0.4))
}
