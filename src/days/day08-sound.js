// Day 8 sound — chiptune music and sound effects, made live with the Web
// Audio API (no audio files).
//
// Browsers only allow sound after a tap, so call unlock() from a tap
// first. Every function here quietly does nothing until then.
//
// MUSIC FORMAT
//   Each track is a tempo plus voices. A voice is a string of tokens, one
//   per step (an eighth note): a note like C5 or F#3, '-' for silence, or
//   '_' to hold the previous note one more step. Drum tokens:
//   k kick, s snare, h hi-hat, b sleigh bell, c horse clop, '-' nothing.

let ctx = null
let master, musicBus, sfxBus
let muted = false
let ducked = false // music held silent for a big moment
let noiseBuf = null

// ── Setup ──────────────────────────────────────────────────────────
export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 1
    master.connect(ctx.destination)
    musicBus = ctx.createGain()
    musicBus.gain.value = 0.32
    musicBus.connect(master)
    sfxBus = ctx.createGain()
    sfxBus.gain.value = 0.55
    sfxBus.connect(master)
    if (wanted) startMusic(wanted)
  }
  if (ctx.state === 'suspended') ctx.resume()
}

export function setMuted(m) {
  muted = m
  if (ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05)
}

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
function freq(name) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name)
  if (!m) return null
  const n = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12
  return 440 * 2 ** ((n - 69) / 12)
}

function tone(f, t, dur, { type = 'square', vol = 0.2, dest = sfxBus, slide = null, attack = 0.005 } = {}) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(f, t)
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(dest)
  o.start(t)
  o.stop(t + dur + 0.05)
}

function noise(t, dur, { vol = 0.2, dest = sfxBus, highpass = 0, lowpass = 0 } = {}) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const src = ctx.createBufferSource()
  src.buffer = noiseBuf
  let node = src
  if (highpass) {
    const f = ctx.createBiquadFilter()
    f.type = 'highpass'
    f.frequency.value = highpass
    node = node.connect(f)
  }
  if (lowpass) {
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = lowpass
    node = node.connect(f)
  }
  const g = ctx.createGain()
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  node.connect(g).connect(dest)
  src.start(t, Math.random() * 0.5)
  src.stop(t + dur + 0.05)
}

// ── Music ──────────────────────────────────────────────────────────
const TRACKS = {
  // A jingly winter street.
  street: {
    bpm: 112,
    voices: [
      { type: 'triangle', vol: 0.5, notes: 'E5 G5 C6 G5 A5 G5 E5 - F5 A5 D6 A5 G5 _ _ - E5 G5 C6 G5 A5 C6 D6 E6 D6 C6 A5 G5 C6 _ _ -' },
      { type: 'square', vol: 0.12, notes: 'C3 - G3 - C3 - G3 - F3 - C4 - G3 - D3 - C3 - G3 - C3 - G3 - F3 - G3 - C3 - G2 -' },
    ],
    drums: 'b - b - b - b b',
  },
  // The street after the power cut: slow and empty.
  dark: {
    bpm: 64,
    voices: [
      { type: 'triangle', vol: 0.4, notes: 'E4 _ _ _ - - - - C4 _ _ _ - - - - D4 _ _ _ - - - - B3 _ _ _ - - - -' },
      { type: 'sine', vol: 0.3, notes: 'E2 _ _ _ _ _ _ _ C2 _ _ _ _ _ _ _ D2 _ _ _ _ _ _ _ B1 _ _ _ _ _ _ _' },
    ],
  },
  // A cosy bakery waltz.
  bakery: {
    bpm: 104,
    voices: [
      { type: 'triangle', vol: 0.5, notes: 'A4 _ C5 _ F5 _ E5 _ D5 _ C5 _ Bb4 _ D5 _ G5 _ F5 _ _ _ _ _ A4 _ C5 _ F5 _ A5 _ G5 _ F5 _ E5 _ G5 _ C5 _ F5 _ _ _ _ _' },
      { type: 'square', vol: 0.1, notes: 'F2 _ A3 - A3 - F2 _ A3 - A3 - G2 _ Bb3 - Bb3 - C3 _ Bb3 - Bb3 - F2 _ A3 - A3 - F2 _ C4 - C4 - C3 _ Bb3 - Bb3 - F2 _ A3 - A3 -' },
    ],
  },
  // The mad scientist's lab: creepy and twitchy.
  lab: {
    bpm: 120,
    voices: [
      { type: 'square', vol: 0.14, notes: 'A4 - C5 - E5 - D#5 - E5 - C5 - A4 - - - G#4 - B4 - E5 - D5 - C5 - B4 - G#4 - - -' },
      { type: 'triangle', vol: 0.45, notes: 'A2 A2 - A2 E2 E2 - E2 F2 F2 - F2 E2 E2 - E2' },
    ],
    drums: 'k - - - s - - - k - k - s - - -',
  },
  // The stable: a plodding country two-step with hooves.
  stable: {
    bpm: 118,
    voices: [
      { type: 'triangle', vol: 0.5, notes: 'G4 - B4 D5 - B4 G4 - A4 - C5 E5 - D5 B4 - G4 - B4 D5 G5 - E5 - D5 - C5 - B4 - A4 -' },
      { type: 'square', vol: 0.11, notes: 'G2 - D3 - G2 - D3 - C3 - G2 - D3 - A2 - G2 - D3 - G2 - D3 - C3 - D3 - G2 - - -' },
    ],
    drums: 'c - c - c - c c',
  },
  // The power plant: a grumpy industrial hum.
  plant: {
    bpm: 124,
    voices: [
      { type: 'square', vol: 0.1, notes: 'E2 E2 E3 E2 E2 E2 D3 E2 C2 C2 C3 C2 D2 D2 D3 D2' },
      { type: 'triangle', vol: 0.4, notes: '- - B4 - - - G4 - - - A4 - B4 - - -' },
    ],
    drums: 'k - s - k k s -',
  },
  // Running in the hamster wheel: same place, much more urgent.
  run: {
    bpm: 158,
    voices: [
      { type: 'square', vol: 0.12, notes: 'E5 G5 B5 G5 E5 G5 B5 D6 C6 B5 A5 G5 F#5 G5 A5 B5' },
      { type: 'triangle', vol: 0.45, notes: 'E2 E3 E2 E3 E2 E3 E2 E3 C2 C3 C2 C3 D2 D3 D2 D3' },
    ],
    drums: 'k h s h k k s h',
  },
  // The egg: a little music box.
  egg: {
    bpm: 92,
    voices: [
      { type: 'triangle', vol: 0.45, notes: 'C6 E6 G6 E6 C6 E6 G6 C7 B5 D6 G6 D6 B5 D6 G6 B6 A5 C6 F6 C6 A5 C6 F6 A6 G5 B5 D6 F6 E6 _ _ -' },
      { type: 'sine', vol: 0.3, notes: 'C4 _ _ _ G3 _ _ _ F3 _ _ _ G3 _ _ _' },
    ],
  },
}

function parse(str) {
  const tokens = str.trim().split(/\s+/)
  const events = []
  tokens.forEach((tok, i) => {
    if (tok === '_' && events.length && events[events.length - 1].end === i) {
      events[events.length - 1].end = i + 1
    } else if (tok !== '-' && tok !== '_') {
      events.push({ step: i, end: i + 1, tok })
    }
  })
  const byStep = new Map(events.map((e) => [e.step, e]))
  return { length: tokens.length, byStep }
}

const PARSED = Object.fromEntries(
  Object.entries(TRACKS).map(([name, t]) => [
    name,
    {
      bpm: t.bpm,
      voices: t.voices.map((v) => ({ ...v, ...parse(v.notes) })),
      drums: t.drums ? parse(t.drums) : null,
    },
  ]),
)

function drum(tok, t) {
  if (tok === 'k') tone(150, t, 0.18, { type: 'sine', vol: 0.9, dest: musicBus, slide: 40 })
  else if (tok === 's') noise(t, 0.12, { vol: 0.35, dest: musicBus, highpass: 1200 })
  else if (tok === 'h') noise(t, 0.04, { vol: 0.18, dest: musicBus, highpass: 7000 })
  else if (tok === 'b') {
    noise(t, 0.09, { vol: 0.14, dest: musicBus, highpass: 8000 })
    tone(2600 + Math.random() * 300, t, 0.08, { type: 'triangle', vol: 0.05, dest: musicBus })
  } else if (tok === 'c') {
    tone(820, t, 0.04, { type: 'square', vol: 0.12, dest: musicBus })
    tone(540, t + 0.06, 0.04, { type: 'square', vol: 0.1, dest: musicBus })
  }
}

let wanted = null // track that should be playing
let playing = null
let timer = null
let step = 0
let nextTime = 0

function tick() {
  const track = PARSED[playing]
  const stepDur = 60 / track.bpm / 2
  while (nextTime < ctx.currentTime + 0.15) {
    for (const v of track.voices) {
      const e = v.byStep.get(step % v.length)
      if (e) {
        const f = freq(e.tok)
        if (f) tone(f, nextTime, (e.end - e.step) * stepDur * 0.95, { type: v.type, vol: v.vol, dest: musicBus, attack: 0.01 })
      }
    }
    if (track.drums) {
      const d = track.drums.byStep.get(step % track.drums.length)
      if (d) drum(d.tok, nextTime)
    }
    nextTime += stepDur
    step++
  }
}

function startMusic(name) {
  clearInterval(timer)
  playing = name
  if (!name || !ctx) return
  step = 0
  nextTime = ctx.currentTime + 0.12
  musicBus.gain.cancelScheduledValues(ctx.currentTime)
  musicBus.gain.setValueAtTime(0.0001, ctx.currentTime)
  musicBus.gain.linearRampToValueAtTime(ducked ? 0.0001 : 0.32, ctx.currentTime + 0.6)
  timer = setInterval(tick, 30)
}

// Switch the background music. Pass null for silence.
export function music(name) {
  if (name === wanted) return
  wanted = name
  startMusic(name)
}

export function stopAll() {
  wanted = null
  startMusic(null)
}

// ── Sound effects ──────────────────────────────────────────────────
const ready = () => ctx && ctx.state === 'running'

// One letter of speech. Each person has their own voice.
export function blip(who) {
  if (!ready()) return
  const t = ctx.currentTime
  const r = Math.random()
  if (who === 'bakery') tone(520 + r * 140, t, 0.05, { vol: 0.07 })
  else if (who === 'lab') tone(700 + r * 380, t, 0.04, { vol: 0.06 })
  else if (who === 'stable') tone(170 + r * 70, t, 0.07, { type: 'triangle', vol: 0.22 })
  else if (who === 'plant') tone(130 + r * 30, t, 0.09, { type: 'triangle', vol: 0.22 })
  else tone(420, t, 0.03, { type: 'sine', vol: 0.08 })
}

export function door() {
  if (!ready()) return
  const t = ctx.currentTime
  noise(t, 0.08, { vol: 0.15, lowpass: 900 })
  tone(330, t, 0.08, { type: 'triangle', vol: 0.2 })
  tone(494, t + 0.08, 0.12, { type: 'triangle', vol: 0.2 })
}

export function pop() {
  if (!ready()) return
  tone(500, ctx.currentTime, 0.07, { vol: 0.12, slide: 950 })
}

export function whistle() {
  if (!ready()) return
  const t = ctx.currentTime
  tone(880, t, 0.14, { type: 'triangle', vol: 0.25, slide: 1320 })
  tone(1320, t + 0.16, 0.2, { type: 'triangle', vol: 0.25 })
}

export function done() {
  if (!ready()) return
  const t = ctx.currentTime
  ;['C6', 'E6', 'G6', 'C7'].forEach((n, i) => tone(freq(n), t + i * 0.07, 0.18, { vol: 0.12 }))
}

export function whirr() {
  if (!ready()) return
  const t = ctx.currentTime
  tone(55, t, 1.4, { type: 'sawtooth', vol: 0.18, slide: 480, attack: 0.3 })
  tone(110, t, 1.4, { type: 'square', vol: 0.06, slide: 960, attack: 0.3 })
  for (let i = 0; i < 6; i++) noise(t + i * 0.22, 0.06, { vol: 0.12, highpass: 3000 })
}

// Fade the music out (true) or back in (false), for big moments.
export function duck(on) {
  ducked = on
  if (!ctx) return
  const t = ctx.currentTime
  musicBus.gain.cancelScheduledValues(t)
  musicBus.gain.setValueAtTime(musicBus.gain.value, t)
  musicBus.gain.linearRampToValueAtTime(on ? 0.0001 : 0.32, t + (on ? 0.25 : 1.2))
}

// A big heavy lever: clunk.
export function lever() {
  if (!ready()) return
  const t = ctx.currentTime
  noise(t, 0.18, { vol: 0.5, lowpass: 700 })
  tone(90, t, 0.25, { vol: 0.3, slide: 55 })
  tone(1400, t + 0.02, 0.05, { type: 'triangle', vol: 0.12 })
}

// The machine charging up for `seconds`: a rising roar with crackles
// that come faster and faster.
export function charge(seconds) {
  if (!ready()) return
  const t = ctx.currentTime
  tone(40, t, seconds, { type: 'sawtooth', vol: 0.22, slide: 900, attack: 0.4 })
  tone(80, t, seconds, { type: 'square', vol: 0.07, slide: 1800, attack: 0.4 })
  tone(60, t, seconds, { type: 'sine', vol: 0.35, slide: 140, attack: 0.2 })
  let at = 0.3
  let gap = 0.45
  while (at < seconds) {
    noise(t + at, 0.05 + Math.random() * 0.05, { vol: 0.15 + (at / seconds) * 0.3, highpass: 2500 })
    if (Math.random() < 0.5) tone(1200 + Math.random() * 2400, t + at, 0.04, { vol: 0.06, slide: 300 })
    at += gap
    gap = Math.max(0.05, gap * 0.86)
  }
}

// Everything blows: a huge boom, then nothing.
export function bang() {
  if (!ready()) return
  const t = ctx.currentTime
  noise(t, 0.35, { vol: 0.8, highpass: 1500 })
  noise(t, 1.6, { vol: 0.9, lowpass: 1800 })
  tone(140, t, 1.5, { type: 'sine', vol: 0.9, slide: 25 })
  tone(70, t, 1.2, { type: 'square', vol: 0.2, slide: 20 })
  tone(480, t + 0.1, 1.2, { type: 'sawtooth', vol: 0.12, slide: 28 })
}

export function powerDown() {
  if (!ready()) return
  const t = ctx.currentTime
  noise(t, 0.5, { vol: 0.5, lowpass: 600 })
  tone(480, t, 1.1, { type: 'sawtooth', vol: 0.2, slide: 28 })
  tone(240, t, 1.1, { type: 'square', vol: 0.08, slide: 20 })
}

export function powerUp() {
  if (!ready()) return
  const t = ctx.currentTime
  tone(60, t, 0.8, { type: 'sawtooth', vol: 0.12, slide: 320, attack: 0.1 })
  ;['E5', 'G5', 'B5', 'E6', 'G6', 'B6'].forEach((n, i) => tone(freq(n), t + 0.3 + i * 0.07, 0.16, { vol: 0.1 }))
}

export function closed() {
  if (!ready()) return
  const t = ctx.currentTime
  tone(160, t, 0.12, { vol: 0.12 })
  tone(120, t + 0.14, 0.2, { vol: 0.12 })
}

// The egg hatching: three wobbles, a crack, then a little fanfare.
// Matches the timings of the egg animation in Day08.css.
export function egg() {
  if (!ready()) return
  const t = ctx.currentTime
  ;[0.2, 0.75, 1.3].forEach((d, i) => {
    tone(300 + i * 60, t + d, 0.06, { type: 'triangle', vol: 0.25 })
    tone(260 + i * 60, t + d + 0.12, 0.06, { type: 'triangle', vol: 0.25 })
  })
  noise(t + 1.8, 0.25, { vol: 0.45, highpass: 1500 })
  tone(1800, t + 1.8, 0.12, { type: 'square', vol: 0.08, slide: 600 })
  ;['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].forEach((n, i) =>
    tone(freq(n), t + 2.05 + i * 0.08, 0.3, { type: 'triangle', vol: 0.22 }),
  )
  tone(freq('C7'), t + 2.6, 0.9, { type: 'triangle', vol: 0.18 })
}
