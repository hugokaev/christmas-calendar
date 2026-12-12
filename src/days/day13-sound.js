// 13 December — every sound in ORB RNG, made on the spot.
//
// There are no audio files. Everything is oscillators and noise put
// through filters, the same way day 9 does it. The browser will not
// make a sound until the page has been clicked or tapped, so unlock()
// is called from the first press.

let ctx = null
let master = null
let musicBus = null
let sfxBus = null
let noiseBuf = null
let verbBus = null // a long hall for the big hits to ring out in
let crunch = null // gentle distortion, for bass that you feel
let muted = false
let padTimer = null
let padVoices = []

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12)
// everything is pitched down this far (cents) and noise darkened, so the
// whole game sounds deep and serious rather than bright and toy-like
const DEEP = -700
const DARK = 0.65

export function isMuted() {
  return muted
}

export function setMuted(m) {
  muted = m
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.05)
}

/** Call from a click or key press. Safe to call any number of times. */
export function unlock() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    return
  }
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  ctx = new AC()
  master = ctx.createGain()
  master.gain.value = muted ? 0 : 0.8
  // a hard limiter at the end, so the big hits can be pushed loud
  // without clipping
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -6
  comp.knee.value = 4
  comp.ratio.value = 14
  comp.attack.value = 0.002
  comp.release.value = 0.18
  const makeup = ctx.createGain()
  makeup.gain.value = 1.35
  master.connect(comp).connect(makeup).connect(ctx.destination)
  musicBus = ctx.createGain()
  musicBus.gain.value = 0.32
  musicBus.connect(master)
  sfxBus = ctx.createGain()
  sfxBus.gain.value = 0.9
  sfxBus.connect(master)

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const d = noiseBuf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1

  // reverb: a made-up impulse, 3.5 seconds of noise dying away
  const len = Math.floor(ctx.sampleRate * 3.5)
  const ir = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const b = ir.getChannelData(ch)
    for (let i = 0; i < len; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2)
  }
  const conv = ctx.createConvolver()
  conv.buffer = ir
  verbBus = ctx.createGain()
  verbBus.gain.value = 0.7
  verbBus.connect(conv).connect(master)

  // a soft-clipping curve, for bass that growls
  crunch = new Float32Array(1024)
  for (let i = 0; i < 1024; i++) {
    const x = (i / 1023) * 2 - 1
    crunch[i] = Math.tanh(x * 3.2)
  }

  startPad()
}

export function stop() {
  clearInterval(padTimer)
  padTimer = null
  if (ctx) ctx.close()
  ctx = null
  padVoices = []
}

// ── small builders ──────────────────────────────────────────────────

function tone(type, freq, at, dur, vol, bus = sfxBus, attack = 0.005) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, at)
  if (bus === sfxBus) o.detune.value = DEEP
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(vol, at + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  o.connect(g).connect(bus)
  o.start(at)
  o.stop(at + dur + 0.05)
  return o
}

function noise(at, dur, vol, filterType, f0, f1, q = 1) {
  const s = ctx.createBufferSource()
  s.buffer = noiseBuf
  s.loop = true
  const f = ctx.createBiquadFilter()
  f.type = filterType
  f.Q.value = q
  f.frequency.setValueAtTime(f0 * DARK, at)
  f.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * DARK), at + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(vol, at + Math.min(0.03, dur * 0.2))
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  s.connect(f).connect(g).connect(sfxBus)
  s.start(at, Math.random())
  s.stop(at + dur + 0.05)
}

/** A tone that can be driven through the distortion and into the hall. */
function heavy(type, f0, f1, at, dur, vol, { drive = false, verb = 0, glide = 0.9 } = {}) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.detune.value = DEEP
  o.frequency.setValueAtTime(f0, at)
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur * glide)
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(vol, at + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  let node = o
  if (drive) {
    const ws = ctx.createWaveShaper()
    ws.curve = crunch
    ws.oversample = '2x'
    node = node.connect(ws)
  }
  node.connect(g)
  g.connect(sfxBus)
  if (verb) {
    const v = ctx.createGain()
    v.gain.value = verb
    g.connect(v).connect(verbBus)
  }
  o.start(at)
  o.stop(at + dur + 0.05)
}

/** Noise with a send to the hall. */
function heavyNoise(at, dur, vol, type, f0, f1, verb = 0, q = 0.8) {
  const s = ctx.createBufferSource()
  s.buffer = noiseBuf
  s.loop = true
  const f = ctx.createBiquadFilter()
  f.type = type
  f.Q.value = q
  f.frequency.setValueAtTime(f0 * DARK, at)
  f.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * DARK), at + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(vol, at + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  s.connect(f).connect(g).connect(sfxBus)
  if (verb) {
    const v = ctx.createGain()
    v.gain.value = verb
    g.connect(v).connect(verbBus)
  }
  s.start(at, Math.random())
  s.stop(at + dur + 0.05)
}

// ── the music ───────────────────────────────────────────────────────
// A bouncy chiptune loop: the same 2-bar hook, over and over.
// The world cuts it for the very rare rolls.

const BPM = 152
const STEP = 60 / BPM / 4
const LEAD = [
  76, 0, 79, 0, 81, 0, 79, 76, 0, 74, 76, 0, 72, 0, 0, 0,
  76, 0, 79, 0, 81, 0, 84, 81, 0, 79, 76, 0, 79, 0, 0, 0,
]
const BASS = [48, 55, 48, 55, 45, 52, 45, 52, 41, 48, 41, 48, 43, 50, 43, 50]
const KICK = 'x...x...x...x...'
const HAT = '..x...x...x...xx'
const CLAP = '....x.......x...'

function startPad() {
  let step = 0
  let next = ctx.currentTime + 0.1
  const schedule = () => {
    if (!ctx) return
    while (next < ctx.currentTime + 0.2) {
      const at = next
      const i = step % 32
      if (LEAD[i]) {
        tone('square', NOTE(LEAD[i]), at, STEP * 1.6, 0.05, musicBus, 0.003)
        tone('square', NOTE(LEAD[i]) * 1.006, at, STEP * 1.2, 0.02, musicBus, 0.003)
      }
      if (step % 2 === 0) tone('triangle', NOTE(BASS[(step / 2) % 16] - 12), at, STEP * 1.8, 0.16, musicBus, 0.003)
      const d = step % 16
      if (KICK[d] === 'x') {
        const o = tone('sine', 150, at, 0.16, 0.35, musicBus, 0.002)
        o.frequency.exponentialRampToValueAtTime(45, at + 0.12)
      }
      if (HAT[d] === 'x') noiseTo(at, 0.04, 0.06, 'highpass', 8000)
      if (CLAP[d] === 'x') noiseTo(at, 0.12, 0.12, 'bandpass', 1500)
      if (i === 30) tone('square', NOTE(85), at, 0.12, 0.04, musicBus)
      step++
      next += STEP
    }
  }
  schedule()
  padTimer = setInterval(schedule, 50)
}

function noiseTo(at, dur, vol, type, f) {
  const src = ctx.createBufferSource()
  src.buffer = noiseBuf
  const fl = ctx.createBiquadFilter()
  fl.type = type
  fl.frequency.value = f
  const g = ctx.createGain()
  g.gain.setValueAtTime(vol, at)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  src.connect(fl).connect(g).connect(musicBus)
  src.start(at, Math.random())
  src.stop(at + dur + 0.02)
}

/** Fade the music down (0) or back up (1). */
export function music(level, time = 0.6) {
  if (!ctx) return
  musicBus.gain.setTargetAtTime(0.32 * level, ctx.currentTime, time / 3)
}

// ── the effects ─────────────────────────────────────────────────────

export function sfx(name, arg = 0) {
  if (!ctx || muted) return
  const t = ctx.currentTime + 0.01
  switch (name) {
    case 'tick': {
      // arg 0..1: how far up the counter is
      tone('square', 500 + arg * 1400, t, 0.05, 0.05)
      break
    }
    case 'luck': {
      // arg is which doubling this is: 1 = x2, 2 = x4 …
      const base = 72 + Math.min(arg, 10) * 2
      ;[0, 4, 7, 12].forEach((s, k) => {
        tone('triangle', NOTE(base + s), t + k * 0.045, 0.5, 0.11)
        tone('sine', NOTE(base + s + 12), t + k * 0.045, 0.35, 0.05)
      })
      noise(t, 0.4, 0.05, 'highpass', 6000, 9000)
      break
    }
    case 'select': {
      tone('sine', 880, t, 0.12, 0.08)
      tone('sine', 1320, t + 0.04, 0.12, 0.05)
      break
    }
    case 'pop': {
      const o = tone('sine', 260, t, 0.22, 0.22)
      o.frequency.exponentialRampToValueAtTime(900, t + 0.12)
      noise(t, 0.08, 0.1, 'bandpass', 3000, 2000, 2)
      break
    }
    case 'crack': {
      for (let k = 0; k < 6; k++) noise(t + k * 0.018, 0.06, 0.14, 'bandpass', 5000 + k * 600, 3000, 6)
      tone('triangle', 1760, t, 0.4, 0.07)
      break
    }
    case 'whoosh': {
      const dur = arg || 0.8
      noise(t, dur, 0.28, 'bandpass', 300, 3000, 1.4)
      break
    }
    case 'riser': {
      const dur = arg || 3
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(90, t)
      o.frequency.exponentialRampToValueAtTime(900, t + dur)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.16, t + dur)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1)
      const f = ctx.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.setValueAtTime(400, t)
      f.frequency.exponentialRampToValueAtTime(5000, t + dur)
      o.connect(f).connect(g).connect(sfxBus)
      o.start(t)
      o.stop(t + dur + 0.2)
      noise(t, dur, 0.2, 'highpass', 400, 7000)
      // a shepard-ish climb of three octaves underneath, so it never stops rising
      ;[45, 57, 69].forEach((n, k) => heavy('sawtooth', NOTE(n), NOTE(n + 24), t, dur, 0.05 + k * 0.01, { drive: true, verb: 0.3, glide: 1 }))
      break
    }
    case 'boom': {
      const size = arg || 1
      const o = tone('sine', 120, t, 1.2 + size * 0.8, 0.5 + size * 0.2)
      o.frequency.exponentialRampToValueAtTime(28, t + 0.9 + size * 0.5)
      noise(t, 0.6 + size * 0.9, 0.35 + size * 0.15, 'lowpass', 1800, 60)
      noise(t, 0.2, 0.2, 'highpass', 3000, 1000)
      break
    }
    case 'thunder': {
      // the crack: a split-second of bright noise, then the sky rolling
      heavyNoise(t, 0.09, 0.9, 'highpass', 2500, 1200, 0.5)
      for (let k = 0; k < 6; k++) heavyNoise(t + 0.02 + Math.random() * 0.25, 0.05, 0.5, 'bandpass', 3000 + Math.random() * 3000, 1500, 0.3, 3)
      heavyNoise(t + 0.03, 2.6, 0.7, 'lowpass', 1400, 50, 0.6)
      heavy('sine', 90, 32, t, 1.4, 0.8, { drive: true, verb: 0.3 })
      break
    }
    case 'zap': {
      // the little crackle of lightning off the orb
      for (let k = 0; k < 3; k++) heavyNoise(t + k * 0.03, 0.04, 0.35, 'bandpass', 4000 + Math.random() * 4000, 2500, 0.15, 5)
      heavy('square', 1800 + Math.random() * 1200, 300, t, 0.12, 0.06)
      break
    }
    case 'sub': {
      // a bass drop you feel in your chest; arg 1..5 for size
      const n = arg || 1
      heavy('sine', 70 + n * 10, 28, t, 1.2 + n * 0.5, 0.9, { drive: n >= 3, verb: 0.2, glide: 0.8 })
      heavy('sine', 140, 40, t, 0.25, 0.7, { drive: true })
      break
    }
    case 'bandhit': {
      // passing a rarity on a big pull: a kick, a growl and a stab
      const n = 36 + Math.min(arg, 14)
      heavy('sine', 160, 42, t, 0.32, 1, { drive: true, glide: 0.6 })
      heavy('sawtooth', NOTE(n), NOTE(n) * 0.98, t, 0.4, 0.22, { drive: true, verb: 0.25 })
      ;[12, 19, 24].forEach((s, k) => heavy('sawtooth', NOTE(n + s), NOTE(n + s), t, 0.35, 0.07 - k * 0.012, { verb: 0.4 }))
      heavyNoise(t, 0.12, 0.35, 'highpass', 5000, 3000)
      break
    }
    case 'braam': {
      // the cinema horn: a wall of detuned saws, driven hard
      const dur = 2.6 + (arg || 0) * 0.4
      ;[0, 0.06, -0.05, 12.02, 7].forEach((d, k) => {
        heavy('sawtooth', NOTE(33 + d), NOTE(33 + d) * 0.97, t, dur, k < 3 ? 0.18 : 0.08, { drive: true, verb: 0.5 })
      })
      heavy('sine', 55, 40, t, dur, 0.8, { drive: true })
      heavyNoise(t, dur * 0.8, 0.2, 'lowpass', 600, 120, 0.4)
      break
    }
    case 'impact': {
      // the orb hitting the ground; arg is the size, 2..5
      const n = arg || 2
      heavy('sine', 180, 30, t, 1.6 + n * 0.6, 1, { drive: true, verb: 0.35, glide: 0.7 })
      heavy('sine', 60, 24, t + 0.02, 2.2 + n * 0.7, 0.9, { drive: n >= 4, verb: 0.2 })
      heavy('triangle', 110, 35, t, 0.5, 0.6, { drive: true })
      heavyNoise(t, 0.25, 0.9, 'highpass', 4000, 1500, 0.6)
      heavyNoise(t, 1.4 + n * 0.6, 0.75, 'lowpass', 3000, 60, 0.7)
      heavyNoise(t + 0.05, 2.5 + n * 0.5, 0.25, 'bandpass', 8000, 3000, 0.9, 0.6)
      if (n >= 4) {
        // and a second, deeper hit just behind the first
        heavy('sine', 100, 22, t + 0.18, 3, 1, { drive: true, verb: 0.5 })
        ;[0, 7, 12, 19].forEach((s, k) => heavy('sawtooth', NOTE(28 + s), NOTE(28 + s) * 0.96, t, 3 + n * 0.4, 0.12 - k * 0.02, { drive: true, verb: 0.6 }))
      }
      break
    }
    case 'drop': {
      // the ??? smash: everything at once, as loud as it goes
      heavy('sine', 240, 20, t, 4.5, 1, { drive: true, verb: 0.5, glide: 0.75 })
      heavy('sine', 48, 22, t, 5, 1, { drive: true, verb: 0.3 })
      heavy('square', 90, 25, t, 1.4, 0.35, { drive: true, verb: 0.5 })
      heavyNoise(t, 0.4, 1, 'highpass', 6000, 2000, 0.8)
      heavyNoise(t, 4, 0.9, 'lowpass', 5000, 40, 0.9)
      ;[0, 4, 7, 12, 16, 19, 24].forEach((s, k) => {
        heavy('sawtooth', NOTE(36 + s), NOTE(36 + s) * 1.002, t + 0.05, 4.5, 0.09, { drive: true, verb: 0.8 })
        heavy('triangle', NOTE(60 + s), NOTE(60 + s), t + 0.3 + k * 0.08, 3.5, 0.08, { verb: 0.8 })
      })
      break
    }
    case 'mutate': {
      // something hits the orb: a crack of thunder, then a warped wobble
      sfx('thunder')
      heavy('sawtooth', 70, 420, t + 0.1, 1.3, 0.25, { drive: true, verb: 0.6, glide: 1 })
      heavy('square', 900, 60, t + 0.1, 1.1, 0.12, { drive: true, verb: 0.5 })
      heavy('sine', 120, 30, t, 1.6, 1, { drive: true, verb: 0.3 })
      break
    }
    case 'heart': {
      ;[0, 0.22].forEach((d, k) => {
        const o = tone('sine', 70, t + d, 0.3, k ? 0.35 : 0.5)
        o.frequency.exponentialRampToValueAtTime(40, t + d + 0.25)
      })
      break
    }
    case 'glitch': {
      for (let k = 0; k < 4; k++) {
        tone('square', 80 + Math.random() * 2400, t + k * 0.03, 0.04, 0.06)
      }
      break
    }
    case 'band': {
      // passing into a new rarity on the counter
      const n = 60 + Math.min(arg, 14) * 2
      tone('sawtooth', NOTE(n), t, 0.25, 0.06)
      tone('triangle', NOTE(n + 7), t, 0.3, 0.08)
      tone('sine', NOTE(n + 12), t, 0.4, 0.08)
      break
    }
    case 'reveal': {
      // arg is the cutscene level, 0..5
      const lvl = arg
      const root = 48 + lvl
      const notes = lvl >= 4 ? [0, 3, 7, 10, 14, 19, 24] : lvl >= 2 ? [0, 3, 7, 12, 15] : lvl >= 1 ? [0, 3, 7, 12] : [0, 7]
      notes.forEach((s, k) => {
        const at = t + k * (lvl >= 3 ? 0.07 : 0.05)
        tone('triangle', NOTE(root + s), at, 0.9 + lvl * 0.5, 0.08)
        tone('sine', NOTE(root + s + 12), at, 0.7 + lvl * 0.4, 0.05)
        if (lvl >= 3) tone('sawtooth', NOTE(root + s - 12) * 1.004, at, 1.2 + lvl * 0.5, 0.025)
      })
      if (lvl >= 2) noise(t, 1.5 + lvl * 0.4, 0.06, 'highpass', 7000, 10000)
      break
    }
    case 'common': {
      // a low, flat thud: nothing to see here
      heavy('sine', 90, 40, t, 0.6, 0.5, { verb: 0.2 })
      tone('triangle', NOTE(38), t, 0.8, 0.06)
      break
    }
    default:
      break
  }
}
