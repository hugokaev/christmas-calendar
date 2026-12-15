// 15 December — small made-up sounds for JESUS SIMULATOR. No files.
let ctx = null
let out = null
let muted = false

export function unlock() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    return
  }
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  ctx = new AC()
  out = ctx.createGain()
  out.gain.value = 0.5
  out.connect(ctx.destination)
}
export function setMuted(m) {
  muted = m
}
export function stop() {
  if (ctx) ctx.close()
  ctx = null
}

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12)
function tone(type, n, at, dur, vol) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.value = NOTE(n)
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(vol, at + Math.min(0.4, dur * 0.3))
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  o.connect(g).connect(out)
  o.start(at)
  o.stop(at + dur + 0.05)
}
function pluck(n, at, vol = 0.12) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = 'triangle'
  o.frequency.value = NOTE(n)
  g.gain.setValueAtTime(vol, at)
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.4)
  o.connect(g).connect(out)
  o.start(at)
  o.stop(at + 0.45)
}

const PENT = [72, 74, 76, 79, 81, 84]
export function sfx(name) {
  if (!ctx || muted) return
  const t = ctx.currentTime + 0.01
  if (name === 'tap') pluck(PENT[Math.floor(Math.random() * PENT.length)], t, 0.08)
  if (name === 'buy') [0, 4, 7, 12].forEach((s, k) => pluck(72 + s, t + k * 0.05, 0.1))
  if (name === 'no') pluck(52, t, 0.1)
  if (name === 'miracle') {
    // a choir: a big slow major chord, swelling in
    ;[48, 55, 60, 64, 67, 72, 76].forEach((n) => {
      tone('sine', n, t, 4.5, 0.06)
      tone('triangle', n + 12, t + 0.3, 4, 0.02)
    })
  }
  if (name === 'amen') [0, 5, 0].forEach((s, k) => tone('sine', 65 + s, t + k * 0.35, 0.9, 0.08))
}
