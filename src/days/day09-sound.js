// Day 9 sound — everything made live with the Web Audio API, no files.
//
// A slow, cold loop per room, and short effects over the top. Browsers
// only allow sound after a tap, so unlock() runs on the first click and
// everything here quietly does nothing until then.
//
// Lowercase filename, so index.js does not read it as a day.

let ctx = null
let master = null
let musicBus = null
let sfxBus = null
let muted = false
let timer = 0
let step = 0
let next = 0
let track = null
let wanted = null

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
function freq(name) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name)
  if (!m) return 220
  const n = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12
  return 440 * 2 ** ((n - 69) / 12)
}

// ── the rooms' loops: a bass line, an arpeggio and a pulse ────────
const TRACKS = {
  meadow: { bpm: 80, wave: 'triangle', bass: ['C3', 'G2', 'A2', 'F2'], arp: ['C5', 'E5', 'G5', 'E5'], air: 'G5' },
  gate: { bpm: 72, wave: 'triangle', bass: ['D2', 'D2', 'A2', 'F2'], arp: ['D4', 'F4', 'A4', 'C5', 'A4', 'F4'], air: 'D5' },
  hamlet: { bpm: 84, wave: 'square', bass: ['G2', 'G2', 'D3', 'E3'], arp: ['G4', 'B4', 'D5', 'B4'], air: 'G5' },
  grove: { bpm: 68, wave: 'sine', bass: ['E2', 'E2', 'C3', 'B2'], arp: ['E4', 'G4', 'B4', 'E5', 'B4', 'G4'], air: 'B5' },
  forge: { bpm: 96, wave: 'sawtooth', bass: ['C2', 'C2', 'C2', 'A#2'], arp: ['C4', 'D#4', 'G4', 'A#4'], air: 'C5' },
  barrow: { bpm: 60, wave: 'sine', bass: ['A2', 'A2', 'F2', 'G2'], arp: ['A4', 'C5', 'E5', 'C5'], air: 'E5' },
  ash: { bpm: 112, wave: 'sawtooth', bass: ['D2', 'D2', 'D#2', 'D2'], arp: ['D4', 'F4', 'G#4', 'A4', 'G#4', 'F4'], air: 'A5' },
  boss: { bpm: 132, wave: 'sawtooth', bass: ['D2', 'D2', 'D2', 'D#2', 'D2', 'D2', 'A#2', 'A2'], arp: ['D5', 'A4', 'D5', 'F5', 'G#5', 'F5'], air: 'D6' },
  crown: { bpm: 92, wave: 'triangle', bass: ['C3', 'G2', 'A2', 'F2'], arp: ['C5', 'E5', 'G5', 'C6', 'G5', 'E5'], air: 'E6' },
}

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 1
    master.connect(ctx.destination)
    musicBus = ctx.createGain()
    musicBus.gain.value = 0.26
    musicBus.connect(master)
    sfxBus = ctx.createGain()
    sfxBus.gain.value = 0.5
    sfxBus.connect(master)
    if (wanted) music(wanted)
  }
  if (ctx.state === 'suspended') ctx.resume()
}

export function setMuted(m) {
  muted = m
  if (ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05)
}

export function isMuted() { return muted }

function tone(f, at, dur, { type = 'square', vol = 0.2, bus = sfxBus, slide = null, attack = 0.005 } = {}) {
  if (!ctx) return
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(f, at)
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), at + dur)
  g.gain.setValueAtTime(0.0001, at)
  g.gain.linearRampToValueAtTime(vol, at + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  o.connect(g).connect(bus)
  o.start(at)
  o.stop(at + dur + 0.02)
}

function noise(at, dur, { vol = 0.2, bus = sfxBus, hp = 400, lp = 6000 } = {}) {
  if (!ctx) return
  const n = Math.floor(ctx.sampleRate * dur)
  const buf = ctx.createBuffer(1, Math.max(1, n), ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n)
  const src = ctx.createBufferSource()
  src.buffer = buf
  const hpf = ctx.createBiquadFilter()
  hpf.type = 'highpass'
  hpf.frequency.value = hp
  const lpf = ctx.createBiquadFilter()
  lpf.type = 'lowpass'
  lpf.frequency.value = lp
  const g = ctx.createGain()
  g.gain.setValueAtTime(vol, at)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  src.connect(hpf).connect(lpf).connect(g).connect(bus)
  src.start(at)
}

// ── the loop ──────────────────────────────────────────────────────
function pump() {
  if (!ctx || !track) return
  const beat = 60 / track.bpm / 2
  while (next < ctx.currentTime + 0.3) {
    const t = Math.max(next, ctx.currentTime + 0.02)
    const b = track.bass[step % track.bass.length]
    if (step % 2 === 0) tone(freq(b) / 2, t, beat * 2.2, { type: 'triangle', vol: 0.26, bus: musicBus })
    tone(freq(track.arp[step % track.arp.length]), t, beat * 0.9, { type: track.wave, vol: 0.09, bus: musicBus })
    if (step % 8 === 0) tone(freq(track.air), t, beat * 6, { type: 'sine', vol: 0.05, bus: musicBus })
    if (step % 4 === 2) noise(t, 0.05, { vol: 0.06, bus: musicBus, hp: 3000 })
    next += beat
    step += 1
  }
}

export function music(id) {
  wanted = id
  if (!ctx) return
  track = TRACKS[id] || TRACKS.gate
  if (!timer) {
    next = ctx.currentTime + 0.05
    timer = setInterval(pump, 120)
  }
}

export function stop() {
  if (timer) clearInterval(timer)
  timer = 0
  track = null
  wanted = null
}

// ── the effects ───────────────────────────────────────────────────
const now = () => (ctx ? ctx.currentTime : 0)

export function step_() { if (ctx) noise(now(), 0.05, { vol: 0.09, hp: 900, lp: 2600 }) }
export function blip(low) { if (ctx) tone(low ? 320 : 660, now(), 0.045, { type: 'square', vol: 0.07 }) }
export function door() {
  if (!ctx) return
  noise(now(), 0.4, { vol: 0.2, hp: 200, lp: 1400 })
  tone(90, now(), 0.5, { type: 'sine', vol: 0.3, slide: 50 })
}
export function chime() {
  if (!ctx) return
  const t = now();
  [0, 4, 7, 12].forEach((s, i) => tone(523.25 * 2 ** (s / 12), t + i * 0.07, 0.6, { type: 'triangle', vol: 0.18 }))
}
export function growl() {
  if (!ctx) return
  tone(130, now(), 0.6, { type: 'sawtooth', vol: 0.22, slide: 70 })
  noise(now(), 0.5, { vol: 0.14, hp: 150, lp: 900 })
}
export function thud(big) {
  if (!ctx) return
  tone(big ? 70 : 110, now(), big ? 0.45 : 0.25, { type: 'sine', vol: 0.4, slide: 32 })
  noise(now(), big ? 0.3 : 0.15, { vol: 0.25, hp: 120, lp: 2200 })
}
export function roar() {
  if (!ctx) return
  const t = now()
  tone(70, t, 1.6, { type: 'sawtooth', vol: 0.3, slide: 40 })
  tone(104, t, 1.5, { type: 'square', vol: 0.12, slide: 62 })
  noise(t, 1.4, { vol: 0.22, hp: 100, lp: 1500 })
}
export function gust() { if (ctx) noise(now(), 1.4, { vol: 0.12, hp: 500, lp: 3000 }) }
export function spark() { if (ctx) tone(1200, now(), 0.1, { type: 'square', vol: 0.07, slide: 2400 }) }
export function fanfare() {
  if (!ctx) return
  const t = now()
  const line = ['G4', 'C5', 'E5', 'G5', 'E5', 'G5', 'C6']
  line.forEach((n, i) => {
    tone(freq(n), t + i * 0.16, 0.5, { type: 'square', vol: 0.22 })
    tone(freq(n) / 2, t + i * 0.16, 0.5, { type: 'triangle', vol: 0.14 })
  })
  for (let i = 0; i < 6; i++) noise(t + 1.1 + i * 0.08, 0.3, { vol: 0.1, hp: 2000 })
}

// ── the ambience: one-off noises that belong to a place ───────────
export function chirp() {
  if (!ctx) return
  const t = now()
  const base = 1400 + Math.random() * 700
  tone(base, t, 0.07, { type: 'sine', vol: 0.05, slide: base * 1.5 })
  tone(base * 1.2, t + 0.1, 0.06, { type: 'sine', vol: 0.04, slide: base })
}
export function clang() {
  if (!ctx) return
  const t = now()
  tone(880, t, 0.5, { type: 'square', vol: 0.06, slide: 440 })
  tone(1320, t, 0.4, { type: 'triangle', vol: 0.04, slide: 700 })
  noise(t, 0.12, { vol: 0.05, hp: 2000 })
}
export function moan() {
  if (!ctx) return
  tone(180, now(), 1.8, { type: 'sine', vol: 0.07, slide: 120 })
  noise(now(), 1.6, { vol: 0.04, hp: 300, lp: 1200 })
}
export function rumble() {
  if (!ctx) return
  tone(48, now(), 2.2, { type: 'sine', vol: 0.12, slide: 36 })
  noise(now(), 2, { vol: 0.05, hp: 60, lp: 400 })
}
export function creak() {
  if (!ctx) return
  tone(320, now(), 0.7, { type: 'sawtooth', vol: 0.03, slide: 180 })
}
