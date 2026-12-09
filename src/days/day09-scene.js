// The Vale, painted as pixel art.
//
// Everything is drawn into a buffer exactly 180 pixels tall with flat
// colours, hard 1-pixel outlines and integer coordinates, then blown
// up with smoothing off — the same look as day 8, in a side-scrolling
// world. No gradients, no blur, no noise.
//
// Lowercase filename, so index.js does not read it as a day.

import { ROOMS, PH, FLOOR_Y, START_X, doorX } from './day09-rooms.js'

const O = '#120d16'           // the outline everything wears
const MIN_VIEW = 240          // the least world width we ever show
const WALK_SPEED = 76         // pixels a second
const BUILT = {}

// The painted picture: PH tall by default, taller on a narrow screen so
// a phone still sees a sensible width of valley. FY is the floor line.
let PHb = PH
let FY = FLOOR_Y
let heroX = 0                 // where the hero is, so grass can get out of the way

// ── little helpers ────────────────────────────────────────────────

function seeded(seed) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]

function mix(a, b, t) {
  const A = hex(a)
  const B = hex(b)
  const v = A.map((n, i) => Math.round(n + (B[i] - n) * t))
  return `#${v.map((n) => n.toString(16).padStart(2, '0')).join('')}`
}

/** A pixel pen: everything lands on whole pixels. */
function pen(ctx) {
  const R = (x, y, w, h, c) => {
    if (w <= 0 || h <= 0) return
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  // a filled pixel ellipse, scanline by scanline
  const E = (cx, cy, rx, ry, c) => {
    ctx.fillStyle = c
    for (let y = -ry; y <= ry; y++) {
      const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))) + 0.5)
      if (w > 0) ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1)
    }
  }
  // a stepped halo: pixel art's idea of a glow
  const HALO = (cx, cy, r, c) => {
    // pixel-art light: two dithered rings, no soft edge anywhere
    ctx.save()
    ctx.globalAlpha = 0.38
    for (let y = -r; y <= r; y++) {
      const w = Math.floor(r * Math.sqrt(Math.max(0, 1 - (y * y) / (r * r))))
      const inner = Math.round(r * 0.55)
      const iw = Math.abs(y) < inner ? Math.floor(inner * Math.sqrt(Math.max(0, 1 - (y * y) / (inner * inner)))) : 0
      ctx.fillStyle = c
      for (let x = -w; x <= w; x++) {
        if (Math.abs(x) < iw) continue
        if (((cx + x) + (cy + y)) % 2) continue
        ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1)
      }
      if (iw > 0) {
        ctx.globalAlpha = 0.22
        ctx.fillRect(Math.round(cx - iw), Math.round(cy + y), iw * 2, 1)
        ctx.globalAlpha = 0.38
      }
    }
    ctx.restore()
  }
  // a two-tone dither band, for skies and shading
  const DITHER = (x, y, w, h, c) => {
    ctx.fillStyle = c
    for (let j = 0; j < h; j++) {
      for (let i = (j % 2); i < w; i += 2) ctx.fillRect(Math.round(x + i), Math.round(y + j), 1, 1)
    }
  }
  return { R, E, HALO, DITHER, ctx }
}

// ── growing a room's scenery ──────────────────────────────────────

function grow(def) {
  const rnd = seeded(def.seed)
  const span = (a, b) => a + rnd() * (b - a)
  const far = []
  const mid = []
  const near = []
  const fore = []
  const lamps = []

  // a far range, then hills in front of it, in every room
  for (let x = -80; x < def.w + 140; x += Math.round(span(90, 150))) {
    far.push({ t: 'range', x, w: Math.round(span(130, 230)), h: Math.round(span(48, 92)), cap: def.snowcaps })
  }
  for (let x = -60; x < def.w + 120; x += Math.round(span(46, 86))) {
    far.push({ t: 'hill', x, w: Math.round(span(70, 150)), h: Math.round(span(26, 64)) })
  }
  for (let i = 0; i < 5; i++) {
    far.push({ t: 'cloud', x: span(-40, def.w), y: span(16, 58), w: span(26, 54) })
  }
  if (def.birds) for (let i = 0; i < 3; i++) far.push({ t: 'bird', x: span(60, def.w), y: span(22, 50), p: span(0, 6) })

  // the only things allowed in front of everything are big masses that
  // run off the bottom of the screen — anything small and floating up
  // there slides at the wrong speed and spoils it
  for (let i = 0; i < 4; i++) {
    fore.push({ t: 'forerock', x: span(-40, def.w + 40), w: span(40, 90), h: span(18, 34) })
  }

  switch (def.kind) {
    case 'meadow':
      for (let i = 0; i < 9; i++) mid.push({ t: 'tree', x: span(-20, def.w), h: span(44, 78), w: span(18, 32), round: true })
      for (let i = 0; i < 6; i++) near.push({ t: 'tree', x: span(0, def.w), h: span(34, 56), w: span(16, 26), round: true })
      for (let i = 0; i < 30; i++) near.push({ t: 'flower', x: span(0, def.w), s: span(4, 8), c: Math.floor(span(0, 4)) })
      for (let i = 0; i < 12; i++) near.push({ t: 'bush', x: span(0, def.w), s: span(3, 6) })
      for (let i = 0; i < 6; i++) near.push({ t: 'fence', x: span(0, def.w), w: span(30, 58) })
      for (let i = 0; i < 4; i++) near.push({ t: 'stump', x: span(20, def.w - 20), s: span(4, 6) })
      for (let i = 0; i < 10; i++) near.push({ t: 'flower', x: span(0, def.w), s: span(5, 9), c: Math.floor(span(0, 4)) })
      for (let i = 0; i < 3; i++) near.push({ t: 'crate', x: span(20, def.w - 20), s: span(5, 7) })
      break
    case 'gate':
      for (let i = 0; i < 9; i++) mid.push({ t: 'crag', x: span(-30, def.w), h: span(30, 70), w: span(18, 34) })
      for (let i = 0; i < 5; i++) {
        const x = Math.round(span(80, def.w - 120))
        near.push({ t: 'lamp', x, h: Math.round(span(26, 36)) })
      }
      for (let i = 0; i < 10; i++) near.push({ t: 'rock', x: span(0, def.w), s: span(2, 5) })
      for (let i = 0; i < 4; i++) near.push({ t: 'banner', x: span(60, def.w - 60), h: span(28, 44) })
      for (let i = 0; i < 5; i++) near.push({ t: 'fence', x: span(0, def.w), w: span(28, 56) })
      break
    case 'stone':
      for (let i = 0; i < 7; i++) mid.push({ t: 'house', x: span(-20, def.w - 60), w: span(40, 72), h: span(34, 58), far: true })
      for (let i = 0; i < 5; i++) near.push({ t: 'house', x: span(0, def.w - 70), w: span(46, 78), h: span(32, 50) })
      for (let i = 0; i < 6; i++) near.push({ t: 'lamp', x: Math.round(span(40, def.w - 60)), h: Math.round(span(24, 32)) })
      for (let i = 0; i < 12; i++) near.push({ t: 'bush', x: span(0, def.w), s: span(3, 6) })
      for (let i = 0; i < 7; i++) near.push({ t: 'fence', x: span(0, def.w), w: span(30, 60) })
      for (let i = 0; i < 5; i++) near.push({ t: 'barrel', x: span(20, def.w - 20), s: span(4, 6) })
      for (let i = 0; i < 4; i++) near.push({ t: 'crate', x: span(20, def.w - 20), s: span(5, 8) })
      for (let i = 0; i < 6; i++) near.push({ t: 'hanglamp', x: span(40, def.w - 40), h: span(18, 34) })
      break
    case 'grove':
      for (let i = 0; i < 10; i++) mid.push({ t: 'tree', x: span(-20, def.w), h: span(50, 86), w: span(16, 30) })
      for (let i = 0; i < 8; i++) near.push({ t: 'tree', x: span(0, def.w), h: span(40, 64), w: span(14, 24) })
      for (let i = 0; i < 16; i++) near.push({ t: 'shroom', x: span(0, def.w), s: span(3, 7) })
      for (let i = 0; i < 10; i++) near.push({ t: 'bush', x: span(0, def.w), s: span(3, 6) })
      for (let i = 0; i < 9; i++) near.push({ t: 'vine', x: span(0, def.w), h: span(14, 34) })
      for (let i = 0; i < 6; i++) near.push({ t: 'stump', x: span(20, def.w - 20), s: span(4, 7) })
      for (let i = 0; i < 7; i++) near.push({ t: 'puddle', x: span(0, def.w), w: span(10, 24) })
      break
    case 'forge':
      for (let i = 0; i < 6; i++) mid.push({ t: 'chimney', x: span(-20, def.w), h: span(46, 86), w: span(12, 22) })
      for (let i = 0; i < 4; i++) near.push({ t: 'house', x: span(0, def.w - 70), w: span(50, 80), h: span(30, 44) })
      for (let i = 0; i < 6; i++) near.push({ t: 'brazier', x: Math.round(span(40, def.w - 60)) })
      for (let i = 0; i < 7; i++) near.push({ t: 'anvil', x: span(0, def.w), s: span(4, 7) })
      for (let i = 0; i < 6; i++) near.push({ t: 'barrel', x: span(20, def.w - 20), s: span(4, 7) })
      for (let i = 0; i < 5; i++) near.push({ t: 'crate', x: span(20, def.w - 20), s: span(5, 8) })
      for (let i = 0; i < 8; i++) near.push({ t: 'pipe', x: span(0, def.w), h: span(10, 26) })
      break
    case 'crypt':
      for (let i = 0; i < 7; i++) mid.push({ t: 'arch', x: span(-20, def.w), h: span(40, 70), w: span(26, 44) })
      for (let i = 0; i < 18; i++) near.push({ t: 'grave', x: span(0, def.w), s: span(5, 10) })
      for (let i = 0; i < 6; i++) near.push({ t: 'candle', x: Math.round(span(30, def.w - 40)) })
      for (let i = 0; i < 6; i++) near.push({ t: 'fence', x: span(0, def.w), w: span(26, 48) })
      for (let i = 0; i < 5; i++) near.push({ t: 'bones', x: span(20, def.w - 20), s: span(4, 7) })
      break
    case 'ash':
      for (let i = 0; i < 9; i++) mid.push({ t: 'spire', x: span(-20, def.w), h: span(44, 90), w: span(10, 22) })
      for (let i = 0; i < 6; i++) near.push({ t: 'brazier', x: Math.round(span(40, def.w - 60)) })
      for (let i = 0; i < 12; i++) near.push({ t: 'rock', x: span(0, def.w), s: span(3, 6) })
      for (let i = 0; i < 6; i++) near.push({ t: 'bones', x: span(20, def.w - 20), s: span(5, 8) })
      for (let i = 0; i < 7; i++) near.push({ t: 'pipe', x: span(0, def.w), h: span(10, 22) })
      break
    default:
      break
  }

  for (const s of near) if (s.t === 'lamp' || s.t === 'brazier' || s.t === 'candle') lamps.push(s)
  const sort = (a, b) => a.x - b.x
  return { far: far.sort(sort), mid: mid.sort(sort), near: near.sort(sort), fore: fore.sort(sort), lamps, def }
}

const roomOf = (id) => (BUILT[id] ||= grow(ROOMS[id]))

// ── the props ─────────────────────────────────────────────────────

function prop(p, s, def, tone, t) {
  const { R, E, HALO } = p
  const x = Math.round(s.x)
  const base = FY
  const body = tone
  const light = mix(tone, '#ffffff', 0.16)
  const dark = mix(tone, '#000000', 0.35)

  switch (s.t) {
    case 'hill': {
      const h = Math.round(s.h)
      const w = Math.round(s.w)
      R(x, base - h, w, h, body)
      R(x, base - h, w, 1, light)
      R(x + 2, base - h - 1, w - 4, 1, body)
      break
    }
    case 'crag': {
      const h = Math.round(s.h)
      const w = Math.round(s.w)
      for (let i = 0; i < h; i++) {
        const ww = Math.round(w * (1 - i / h) + 3)
        R(x - ww / 2, base - i - 1, ww, 1, i > h - 3 ? light : body)
      }
      break
    }
    case 'house': {
      const w = Math.round(s.w)
      const h = Math.round(s.h)
      const top = base - h
      R(x - 1, top - 1, w + 2, h + 1, O)
      R(x, top, w, h, body)
      R(x, top, w, 2, light)            // the lit top course
      R(x, base - 3, w, 3, dark)
      // roof
      // a pitched roof: widest where it meets the wall, pinching upward
      const rh = Math.round(h * 0.34)
      for (let i = 0; i < rh; i++) {
        const ww = Math.max(2, Math.round((w + 8) * (1 - i / rh)))
        R(x + (w - ww) / 2 - 1, top - i - 1, ww + 2, 1, O)
        R(x + (w - ww) / 2, top - i - 1, ww, 1, i > rh - 3 ? mix(dark, '#ffffff', 0.3) : dark)
      }
      // windows, warm
      if (!s.far) {
        for (let wx = x + 5; wx < x + w - 7; wx += 13) {
          for (let wy = top + 7; wy < base - 9; wy += 14) {
            R(wx - 1, wy - 1, 7, 9, O)
            R(wx, wy, 5, 7, def.accent)
            R(wx, wy, 5, 1, mix(def.accent, '#ffffff', 0.5))
            R(wx + 2, wy, 1, 7, O)
          }
        }
      }
      break
    }
    case 'tower':
    case 'chimney': {
      const w = Math.round(s.w)
      const h = Math.round(s.h)
      R(x - 1, base - h - 1, w + 2, h + 1, O)
      R(x, base - h, w, h, body)
      R(x, base - h, 2, h, light)
      R(x - 2, base - h - 3, w + 4, 3, dark)
      if (s.t === 'chimney') {
        const puff = Math.round(t * 6) % 6
        R(x + 1, base - h - 8 - puff, 4, 3, mix(def.far, '#ffffff', 0.2))
        R(x + 4, base - h - 13 - puff, 3, 2, mix(def.far, '#ffffff', 0.12))
      }
      break
    }
    case 'tree': {
      const h = Math.round(s.h)
      const w = Math.round(s.w)
      R(x - 3, base - h * 0.7, 6, h * 0.7, O)
      R(x - 2, base - h * 0.7, 4, h * 0.7, dark)
      R(x - 2, base - h * 0.7, 1, h * 0.7, mix(dark, '#ffffff', 0.25))
      for (let i = 0; i < 3; i++) {
        const cy = base - h + i * (h * 0.17)
        const rx = Math.round(w * (0.6 + i * 0.22))
        E(x, cy, rx + 1, Math.round(h * 0.1) + 2, O)
        E(x, cy, rx, Math.round(h * 0.1) + 1, i === 0 ? light : body)
      }
      break
    }
    case 'arch': {
      const h = Math.round(s.h)
      const w = Math.round(s.w)
      R(x - 1, base - h - 1, w + 2, h + 1, O)
      R(x, base - h, w, h, body)
      R(x, base - h, w, 2, light)
      E(x + w / 2, base - h + 6, Math.round(w / 2) - 3, 10, def.sky[1])
      R(x + 4, base - h + 6, w - 8, h - 6, def.sky[1])
      break
    }
    case 'spire': {
      const h = Math.round(s.h)
      const w = Math.round(s.w)
      for (let i = 0; i < h; i++) {
        const ww = Math.max(1, Math.round(w * (1 - i / h)))
        R(x - ww / 2 - 1, base - i - 1, ww + 2, 1, O)
        R(x - ww / 2, base - i - 1, ww, 1, body)
        R(x - ww / 2, base - i - 1, 1, 1, light)
      }
      break
    }
    case 'rock': {
      const s2 = Math.round(s.s)
      E(x, base - s2, s2 + 1, s2 + 1, O)
      E(x, base - s2, s2, s2, body)
      R(x - s2 + 1, base - s2 - s2 + 1, s2, 1, light)
      break
    }
    case 'bush': {
      const s2 = Math.round(s.s)
      E(x, base - s2 + 1, s2 + 1, s2, O)
      E(x, base - s2 + 1, s2, s2 - 1, body)
      R(x - 2, base - s2 * 2 + 2, 3, 1, light)
      break
    }
    case 'shroom': {
      const s2 = Math.round(s.s)
      R(x - 1, base - s2 * 2, 3, s2 * 2, O)
      R(x, base - s2 * 2, 1, s2 * 2, '#d9e8d2')
      E(x, base - s2 * 2, s2 + 1, s2, O)
      E(x, base - s2 * 2, s2, s2 - 1, def.accent)
      R(x - s2 + 2, base - s2 * 2 - 2, 2, 1, '#ffffff')
      HALO(x, base - s2 * 2, s2 * 2, def.accent)
      break
    }
    case 'grave': {
      const s2 = Math.round(s.s)
      R(x - s2 - 1, base - s2 * 2 - 1, s2 * 2 + 2, s2 * 2 + 1, O)
      R(x - s2, base - s2 * 2, s2 * 2, s2 * 2, body)
      R(x - s2, base - s2 * 2, s2 * 2, 1, light)
      R(x - 1, base - s2 - 2, 2, 5, dark)
      R(x - 3, base - s2, 6, 2, dark)
      break
    }
    case 'anvil': {
      const s2 = Math.round(s.s)
      R(x - s2 - 1, base - s2 * 2 - 1, s2 * 2 + 2, s2 + 1, O)
      R(x - s2, base - s2 * 2, s2 * 2, s2, '#3b3b46')
      R(x - s2, base - s2 * 2, s2 * 2, 1, '#63636f')
      R(x - 2, base - s2, 4, s2, '#2b2b33')
      break
    }
    case 'lamp': {
      const h = Math.round(s.h)
      R(x - 1, base - h, 3, h, O)
      R(x, base - h, 1, h, mix(def.near, '#ffffff', 0.3))
      R(x - 4, base - h - 7, 9, 8, O)
      R(x - 3, base - h - 6, 7, 6, def.accent)
      R(x - 3, base - h - 6, 7, 1, '#ffffff')
      HALO(x, base - h - 3, 15, def.accent)
      break
    }
    case 'brazier': {
      R(x - 5, base - 12, 11, 3, O)
      R(x - 4, base - 11, 9, 2, '#4a3029')
      R(x - 2, base - 9, 5, 9, O)
      R(x - 1, base - 8, 3, 8, '#3b2420')
      const f = Math.round(t * 8) % 3
      R(x - 3, base - 17 - f, 7, 5, def.accent)
      R(x - 2, base - 20 - f, 5, 4, mix(def.accent, '#ffffff', 0.45))
      R(x - 1, base - 22 - f, 2, 2, '#fff6d0')
      HALO(x, base - 16, 17, def.accent)
      break
    }
    case 'candle': {
      R(x - 2, base - 9, 5, 9, O)
      R(x - 1, base - 8, 3, 8, '#e8e2d0')
      const f = Math.round(t * 7) % 2
      R(x - 1, base - 12 - f, 2, 3, def.accent)
      R(x - 1, base - 13 - f, 1, 1, '#ffffff')
      HALO(x, base - 11, 11, def.accent)
      break
    }
    case 'range': {
      const h = Math.round(s.h)
      const w = Math.round(s.w)
      for (let i = 0; i < h; i++) {
        const ww = Math.max(2, Math.round(w * (1 - i / h)))
        R(x - ww / 2, base - i - 1, ww, 1, mix(body, '#000000', 0.25))
      }
      // a snow cap on the top few rows
      for (let i = h - 7; i < h; i++) {
        if (i < 0) continue
        const ww = Math.max(2, Math.round(w * (1 - i / h)))
        R(x - ww / 2, base - i - 1, ww, 1, mix(body, '#ffffff', 0.45))
      }
      break
    }
    case 'cloud': {
      const w = Math.round(s.w)
      const y = Math.round(s.y)
      // in daylight the clouds catch the sky, not the hills
      const c = def.daylight ? mix(def.sky[0], '#ffffff', 0.55) : mix(body, '#ffffff', 0.18)
      R(x, y, w, 3, c)
      R(x + 4, y - 2, w - 10, 2, c)
      R(x + 9, y - 4, Math.max(3, w - 22), 2, c)
      R(x + 2, y + 3, w - 6, 1, def.daylight ? mix(def.sky[2], '#ffffff', 0.3) : mix(body, '#000000', 0.2))
      break
    }
    case 'bird': {
      const bx = Math.round(x + Math.sin(t * 0.35 + s.p) * 40)
      const by = Math.round(s.y + Math.sin(t * 1.4 + s.p) * 3)
      const up = Math.round(t * 5 + s.p) % 2
      const c = mix(body, '#ffffff', 0.5)
      R(bx - 3, by + (up ? 0 : 1), 3, 1, c)
      R(bx, by, 1, 1, c)
      R(bx + 1, by + (up ? 0 : 1), 3, 1, c)
      break
    }
    case 'fence': {
      const w = Math.round(s.w)
      for (let i = 0; i <= w; i += 8) {
        R(x + i - 1, base - 13, 4, 14, O)
        R(x + i, base - 12, 2, 13, dark)
        R(x + i, base - 12, 1, 13, body)
      }
      R(x - 1, base - 10, w + 4, 3, O)
      R(x, base - 9, w + 2, 1, body)
      break
    }
    case 'barrel': {
      const s2 = Math.round(s.s)
      R(x - s2 - 1, base - s2 * 2 - 1, s2 * 2 + 2, s2 * 2 + 1, O)
      R(x - s2, base - s2 * 2, s2 * 2, s2 * 2, '#6b4a2a')
      R(x - s2, base - s2 * 2, 1, s2 * 2, '#8c6238')
      R(x - s2, base - s2 - 1, s2 * 2, 2, '#43301d')
      R(x - s2, base - s2 * 2, s2 * 2, 1, '#8c6238')
      break
    }
    case 'crate': {
      const s2 = Math.round(s.s)
      R(x - s2 - 1, base - s2 * 2 - 1, s2 * 2 + 2, s2 * 2 + 1, O)
      R(x - s2, base - s2 * 2, s2 * 2, s2 * 2, '#7a5630')
      R(x - s2, base - s2 * 2, s2 * 2, 1, '#9c7241')
      R(x - 1, base - s2 * 2, 2, s2 * 2, '#5c3f22')
      R(x - s2, base - s2 - 1, s2 * 2, 2, '#5c3f22')
      break
    }
    case 'banner': {
      const h = Math.round(s.h)
      R(x - 1, base - h - 18, 3, 18, O)
      R(x, base - h - 18, 1, 18, mix(body, '#ffffff', 0.3))
      const wave = Math.round(Math.sin(t * 1.6 + x) * 1)
      R(x + 2, base - h - 17, 11, h - 4, O)
      R(x + 3, base - h - 16, 9, h - 6, def.accent)
      R(x + 3 + wave, base - h - 12, 9, 2, mix(def.accent, '#000000', 0.35))
      R(x + 5, base - 21 + wave, 5, 3, O)
      break
    }
    case 'hanglamp': {
      const h = Math.round(s.h)
      R(x, base - 60, 1, 60 - h, mix(def.near, '#ffffff', 0.25))
      R(x - 3, base - h - 6, 7, 7, O)
      R(x - 2, base - h - 5, 5, 5, def.accent)
      R(x - 2, base - h - 5, 5, 1, '#ffffff')
      HALO(x, base - h - 3, 11, def.accent)
      break
    }
    case 'puddle': {
      const w = Math.round(s.w)
      R(x, base + 2, w, 1, mix(def.groundTop, '#ffffff', 0.25))
      R(x + 1, base + 3, w - 2, 1, mix(def.ground, def.accent, 0.3))
      for (let i = 0; i < w; i += 3) R(x + i, base + 4, 1, 1, mix(def.ground, '#ffffff', 0.12))
      break
    }
    case 'forerock': {
      // a bank of rock or bramble, anchored to the bottom edge
      const w = Math.round(s.w)
      const h = Math.round(s.h)
      const top = FY + 6 - h
      const deep = mix(tone, '#000000', 0.25)
      for (let i = 0; i < h; i++) {
        const k = i / h
        const ww = Math.round(w * (0.45 + 0.55 * Math.sqrt(k)))
        R(x - Math.round(ww / 2), top + i, ww, 1, i < 2 ? mix(deep, '#ffffff', 0.12) : deep)
      }
      R(x - Math.round(w / 2), FY + 6, w, PHb - FY, deep)
      break
    }
    case 'flower': {
      const h = Math.round(s.s) + 4
      const sway = Math.round(Math.sin(t * 1.4 + x * 0.09) * 1.5)
      const petal = ['#ff8fb1', '#ffe066', '#c9a6ff', '#fffdf6'][s.c % 4]
      R(x, base - h, 1, h, '#2f6b3a')
      R(x - 1, base - Math.round(h * 0.6), 3, 1, '#2f6b3a')
      const fx = x + sway
      const fy = base - h - 2
      R(fx - 1, fy - 1, 3, 3, O)
      R(fx, fy, 1, 1, '#ffd34a')
      R(fx - 1, fy, 1, 1, petal)
      R(fx + 1, fy, 1, 1, petal)
      R(fx, fy - 1, 1, 1, petal)
      R(fx, fy + 1, 1, 1, petal)
      break
    }
    case 'grass': {
      const s2 = Math.round(s.s)
      const near = heroX - x
      const pushed = Math.abs(near) < 13 ? (near > 0 ? -2 : 2) : 0
      const lean = Math.round(Math.sin(t * 1.2 + x * 0.1)) + pushed
      for (let i = -2; i <= 2; i++) {
        const hh = s2 - Math.abs(i)
        if (hh <= 0) continue
        R(x + i * 2 + (i > 0 ? lean : -lean), base - hh, 1, hh, i === 0 ? mix(tone, '#ffffff', 0.2) : tone)
      }
      break
    }
    case 'vine': {
      const h = Math.round(s.h)
      R(x, base - 70, 1, h, mix(tone, '#ffffff', 0.18))
      for (let i = 4; i < h; i += 6) R(x + (i % 12 ? 1 : -1), base - 70 + i, 2, 2, mix(def.accent, '#000000', 0.3))
      break
    }
    case 'stump': {
      const s2 = Math.round(s.s)
      R(x - s2 - 1, base - s2 - 1, s2 * 2 + 2, s2 + 2, O)
      R(x - s2, base - s2, s2 * 2, s2, dark)
      R(x - s2, base - s2, s2 * 2, 1, mix('#8c6238', def.haze || '#6b4a2a', 0.2))
      break
    }
    case 'pipe': {
      const h = Math.round(s.h)
      R(x - 3, base - h - 1, 7, h + 1, O)
      R(x - 2, base - h, 5, h, '#3b3b46')
      R(x - 2, base - h, 1, h, '#5a5a68')
      R(x - 4, base - h - 3, 9, 3, O)
      R(x - 3, base - h - 2, 7, 1, '#53535f')
      break
    }
    case 'bones': {
      const s2 = Math.round(s.s)
      R(x - s2, base - 3, s2 * 2, 2, '#d8cbb6')
      R(x - s2 - 1, base - 4, 2, 4, '#d8cbb6')
      R(x + s2 - 1, base - 4, 2, 4, '#d8cbb6')
      R(x - 2, base - 7, 5, 4, O)
      R(x - 1, base - 6, 3, 3, '#e8dec6')
      break
    }
    default:
      break
  }
}

// ── the door at the end of each room ──────────────────────────────

function drawDoor(p, x, def, open, t) {
  const { R, E, HALO } = p
  const base = FY
  const h = 48
  const w = 34
  R(x - w / 2 - 2, base - h - 2, w + 4, h + 2, O)
  R(x - w / 2, base - h, w, h, mix(def.near, '#ffffff', 0.1))
  E(x, base - h + 10, w / 2 - 1, 12, O)
  R(x - w / 2 + 1, base - h + 10, w - 2, h - 10, O)
  // the way through, lit when it is open
  const inner = open ? mix(def.accent, '#ffffff', 0.25) : '#0a0812'
  E(x, base - h + 12, w / 2 - 4, 10, inner)
  R(x - w / 2 + 4, base - h + 12, w - 8, h - 12, inner)
  if (open) {
    HALO(x, base - 20, 20, def.accent)
    // an arrow, bobbing, so you always know where next is
    const b = Math.round(Math.sin(t * 4) * 2)
    R(x - 1, base - h - 18 + b, 3, 8, '#ffffff')
    R(x - 4, base - h - 12 + b, 9, 1, '#ffffff')
    R(x - 3, base - h - 11 + b, 7, 1, '#ffffff')
    R(x - 2, base - h - 10 + b, 5, 1, '#ffffff')
    R(x - 1, base - h - 9 + b, 3, 1, '#ffffff')
  } else {
    // boarded shut
    for (let i = 0; i < 3; i++) R(x - w / 2 - 2, base - h + 14 + i * 12, w + 4, 4, '#4b3526')
  }
}

// ── the chicken people ────────────────────────────────────────────

export const CAST = {
  player: { body: '#dfe6f2', shade: '#9fb0cc', wing: '#b9c6dd', comb: '#e2463c', beak: '#f5b63c', eye: '#1b2340', scarf: '#3f6fd0' },
  elder: { body: '#e3c27a', shade: '#b0904f', wing: '#cbab63', comb: '#d8453f', beak: '#f0b03c', eye: '#2b1d2a', hat: '#5b3a29' },
  witch: { body: '#2f6f5b', shade: '#1d4a3c', wing: '#3f8a70', comb: '#7bf0b8', beak: '#f0b03c', eye: '#d9fff0', hat: '#14312a' },
  smith: { body: '#b05a34', shade: '#7e3a21', wing: '#cc7444', comb: '#e2463c', beak: '#f0b03c', eye: '#2b1d2a', apron: '#4a3228' },
  pip: { body: '#f2efe4', shade: '#c9c3b0', wing: '#ded7c2', comb: '#e2463c', beak: '#f0b03c', eye: '#2b1d2a', hat: '#5b8f4a' },
  gordon: { body: '#cbb08a', shade: '#9b8260', wing: '#b89b72', comb: '#d8453f', beak: '#f0b03c', eye: '#2b1d2a' },
  ghost: { body: '#8fa6d8', shade: '#6579a8', wing: '#a8bce6', comb: '#bcd4ff', beak: '#cfd8ea', eye: '#eaf3ff', ghostly: true },
}

/**
 * One chicken, drawn from its feet at (x, y), facing `face`.
 * Frames: `walk` 0-3 swings the legs, `talk` flaps the beak,
 * `blink` shuts the eye.
 */
function chicken(p, x, y, o) {
  const { R, E, ctx } = p
  const pal = o.pal
  const face = o.face ?? 1
  const walking = o.walking
  const f = o.frame & 3
  const bob = walking ? (f === 1 || f === 3 ? -1 : 0) : (o.breathe ? -1 : 0)
  const legA = walking ? [0, 2, 0, -2][f] : 0
  const legB = walking ? [0, -2, 0, 2][f] : 0

  ctx.save()
  ctx.translate(Math.round(x), Math.round(y - (o.float || 0)))
  if (face < 0) ctx.scale(-1, 1)
  if (pal.ghostly) ctx.globalAlpha = 0.72

  // the shadow it stands in
  if (!pal.ghostly) {
    ctx.globalAlpha = 0.3
    E(0, 0, 11, 2, '#000000')
    ctx.globalAlpha = 1
  }

  const B = bob

  // legs and feet
  if (!pal.ghostly) {
    for (const [lx, sw] of [[-4, legA], [3, legB]]) {
      R(lx - 1, -8 + B, 4, 9, O)
      R(lx, -8 + B, 2, 8, pal.beak)
      R(lx + sw - 2, -1, 7, 2, O)
      R(lx + sw - 1, -1, 5, 1, pal.beak)
    }
  }

  // tail feathers
  for (let i = 0; i < 3; i++) {
    const tx = -11 - i * 2
    const ty = -20 - i * 4 + B
    R(tx - 1, ty - 1, 7, 6, O)
    R(tx, ty, 5, 4, i === 1 ? pal.wing : pal.shade)
  }

  // body
  E(0, -17 + B, 11, 10, O)
  E(0, -17 + B, 10, 9, pal.body)
  E(-2, -14 + B, 8, 6, pal.shade)
  R(-7, -25 + B, 9, 2, mix(pal.body, '#ffffff', 0.3))

  // wing
  E(3, -16 + B, 6, 5, O)
  E(3, -16 + B, 5, 4, pal.wing)
  R(0, -17 + B, 7, 1, mix(pal.wing, '#ffffff', 0.35))

  if (pal.apron) {
    R(-4, -14 + B, 12, 10, O)
    R(-3, -14 + B, 10, 9, pal.apron)
  }

  // neck and head
  const hy = -34 + B
  R(1, hy + 5, 6, 8, O)
  R(2, hy + 5, 4, 8, pal.body)
  E(5, hy, 7, 6, O)
  E(5, hy, 6, 5, pal.body)
  R(1, hy - 4, 7, 2, mix(pal.body, '#ffffff', 0.25))

  // comb and wattle
  for (let i = 0; i < 3; i++) R(1 + i * 3, hy - 9 + (i === 1 ? -1 : 0), 3, 4, O)
  for (let i = 0; i < 3; i++) R(2 + i * 3, hy - 8 + (i === 1 ? -1 : 0), 2, 3, pal.comb)
  R(7, hy + 5, 3, 4, O)
  R(8, hy + 5, 2, 3, pal.comb)

  // beak, which opens when they talk
  const gap = o.talking && o.frame % 2 ? 2 : 0
  R(10, hy - 2 - gap, 7, 4, O)
  R(10, hy - 1 - gap, 6, 2, pal.beak)
  R(10, hy + 1 + gap, 6, 3, O)
  R(10, hy + 1 + gap, 5, 2, mix(pal.beak, '#000000', 0.2))

  // eye
  if (o.blink) {
    R(4, hy - 1, 5, 1, O)
  } else {
    R(3, hy - 3, 6, 6, O)
    R(4, hy - 2, 4, 4, '#ffffff')
    R(6, hy - 1, 2, 3, pal.eye)
  }

  if (pal.hat) {
    R(-2, hy - 12, 16, 3, O)
    R(-1, hy - 11, 14, 2, pal.hat)
    R(2, hy - 20, 9, 9, O)
    R(3, hy - 19, 7, 8, pal.hat)
    R(3, hy - 19, 7, 1, mix(pal.hat, '#ffffff', 0.3))
  }
  if (pal.scarf) {
    R(0, hy + 10, 9, 4, O)
    R(1, hy + 10, 7, 3, pal.scarf)
    R(-6, hy + 12, 8, 3, O)
    R(-5, hy + 12, 6, 2, pal.scarf)
  }

  ctx.restore()
}

/** A wolf, drawn from its paws at (x, y), facing `face`. */
function wolf(p, x, y, face, t, i, state) {
  const { R, E, ctx } = p
  const pelt = '#3a3f52'
  const dark = '#232736'
  const light = '#525a73'
  const step = Math.round(t * 9 + i * 2) % 4
  const legA = [0, 2, 0, -2][step]
  const bob = step % 2 ? -1 : 0
  const crouch = state === 'fight' ? 1 : 0

  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  if (face < 0) ctx.scale(-1, 1)
  ctx.globalAlpha = 0.3
  E(0, 0, 13, 2, '#000000')
  ctx.globalAlpha = 1

  // legs
  for (const [lx, sw] of [[-8, legA], [-4, -legA], [4, -legA], [8, legA]]) {
    R(lx - 1, -9 + bob, 4, 10, O)
    R(lx, -9 + bob, 2, 9, dark)
    R(lx + sw - 1, -1, 4, 2, O)
    R(lx + sw, -1, 2, 1, pelt)
  }
  // tail
  R(-18, -20 + bob, 7, 4, O)
  R(-17, -19 + bob, 6, 3, dark)
  R(-13, -22 + bob, 5, 4, O)
  R(-13, -21 + bob, 4, 3, pelt)
  // body
  E(0, -14 + bob + crouch, 13, 8, O)
  E(0, -14 + bob + crouch, 12, 7, pelt)
  E(-2, -12 + bob + crouch, 9, 4, dark)
  R(-8, -21 + bob + crouch, 14, 2, light)
  // neck and head
  R(7, -20 + bob, 6, 8, O)
  R(8, -20 + bob, 4, 8, pelt)
  E(13, -21 + bob + crouch * 2, 7, 6, O)
  E(13, -21 + bob + crouch * 2, 6, 5, pelt)
  // ears
  R(9, -29 + bob, 3, 4, O)
  R(10, -28 + bob, 2, 3, dark)
  R(14, -29 + bob, 3, 4, O)
  R(15, -28 + bob, 2, 3, dark)
  // snout and teeth
  R(18, -21 + bob + crouch * 2, 6, 4, O)
  R(18, -20 + bob + crouch * 2, 5, 2, dark)
  R(19, -18 + bob + crouch * 2, 1, 1, '#ffffff')
  R(21, -18 + bob + crouch * 2, 1, 1, '#ffffff')
  // eye, lit
  R(12, -23 + bob + crouch * 2, 3, 3, O)
  R(12, -23 + bob + crouch * 2, 2, 2, '#ffd34a')
  ctx.restore()
}

/**
 * MALAKAR, Baron of the Unearned Rest: a bone throne, a crown of iron,
 * four horns, a tattered cape and a mace he is itching to swing.
 * States: throne, rise, idle, hurt, dead. `swing` runs 1 → 0 on an attack.
 */
function bossArt(p, x, y, state, t, swing, rise) {
  const { R, E, HALO, ctx } = p
  const down = state === 'dead'
  const hurt = state === 'hurt'
  const working = state === 'workout'
  const breathe = down ? 0 : Math.round(Math.sin(t * 2.2))
  const body = hurt ? '#9c3242' : '#4a1020'
  const shade = hurt ? '#6d2130' : '#2c0a14'
  const bone = '#d8cbb6'
  const iron = '#6a6a78'
  const fire = '#ff6a3c'
  const lift = Math.round((1 - rise) * 46)     // he comes up off the throne

  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))

  // the throne: a stack of bones and iron, always there
  R(-44, -118, 88, 6, O)
  R(-42, -116, 84, 3, iron)
  for (let i = 0; i < 7; i++) {
    R(-40 + i * 12, -112, 8, 112, O)
    R(-39 + i * 12, -112, 6, 110, i % 2 ? '#2a2a33' : '#36363f')
    R(-39 + i * 12, -112, 2, 110, '#45454f')
  }
  for (let i = 0; i < 5; i++) {
    R(-34 + i * 16, -124, 12, 10, O)
    R(-33 + i * 16, -123, 10, 8, bone)
    R(-31 + i * 16, -121, 2, 2, O)
    R(-27 + i * 16, -121, 2, 2, O)
    R(-30 + i * 16, -117, 6, 2, O)
  }
  // chains, swaying
  for (const cx of [-58, 58]) {
    for (let i = 0; i < 9; i++) {
      const sx = Math.round(Math.sin(t * 0.8 + i * 0.4) * 2)
      R(cx + sx, -150 + i * 11, 4, 7, iron)
      R(cx + sx + 1, -150 + i * 11 + 1, 2, 5, '#8a8a98')
    }
  }

  ctx.globalAlpha = 0.4
  E(0, 0, 40, 5, '#000000')
  ctx.globalAlpha = 1

  if (down) {
    // flat on his back in the ash, crown rolled away
    E(-6, -16, 44, 16, O)
    E(-6, -16, 42, 14, '#7a1f34')
    R(-40, -26, 60, 3, '#b4405c')          // a highlight so he reads on the dark floor
    for (let i = 0; i < 4; i++) {
      R(-30 + i * 14, -24, 26, 3, O)
      R(-29 + i * 14, -24, 24, 2, iron)
    }
    // legs in the air, because of course
    for (const lx of [-2, 14]) {
      R(lx, -46, 7, 32, O)
      R(lx + 1, -45, 5, 30, '#b8791c')
      R(lx - 4, -50, 15, 4, O)
      R(lx - 3, -49, 13, 2, '#b8791c')
    }
    // head, flopped
    E(-48, -12, 17, 13, O)
    E(-48, -12, 16, 12, '#7a1f34')
    R(-64, -12, 18, 8, O)
    R(-64, -11, 16, 6, '#c98b28')
    R(-44, -16, 4, 4, '#2a0208')           // eye, shut
    R(-46, -16, 8, 2, O)
    // the crown, on its side
    R(-86, -12, 20, 7, O)
    R(-85, -11, 18, 5, '#f5b700')
    for (let i = 0; i < 3; i++) {
      R(-84 + i * 6, -19, 5, 8, O)
      R(-83 + i * 6, -18, 3, 7, '#f5b700')
    }
    ctx.restore()
    return
  }

  ctx.translate(0, lift)
  // his answer: he drops and reps it out, hard enough to shake the floor
  if (working) {
    const rep = Math.abs(Math.sin(t * 7))
    ctx.translate(Math.round(-10 - rep * 6), Math.round(26 + rep * 16))
    ctx.rotate(-0.22)
  }

  // legs, thick and scaled
  for (const lx of [-16, 6]) {
    R(lx - 2, -30, 14, 31, O)
    R(lx, -30, 10, 29, '#b8791c')
    R(lx, -30, 3, 29, '#e0a637')
    for (let i = 0; i < 4; i++) R(lx, -26 + i * 7, 10, 2, '#8c5a12')
    R(lx - 6, -3, 22, 4, O)
    R(lx - 5, -3, 20, 2, '#b8791c')
  }

  // tail: huge, ragged, lit from inside
  for (let i = 0; i < 5; i++) {
    const tx = -42 - i * 7
    const ty = -70 - i * 15 + breathe
    R(tx - 1, ty - 1, 22, 18, O)
    R(tx, ty, 20, 16, i % 2 ? shade : body)
    R(tx + 2, ty + 2, 6, 3, i % 2 ? body : fire)
  }

  // cape
  R(-34, -96 + breathe, 68, 56, O)
  R(-32, -95 + breathe, 64, 54, '#1b0610')
  for (let i = 0; i < 5; i++) R(-30 + i * 14, -42 + breathe, 10, 10 + (i % 2) * 6, '#1b0610')
  R(-32, -95 + breathe, 64, 3, '#5e1328')

  // body
  E(0, -64 + breathe, 36, 30, O)
  E(0, -64 + breathe, 35, 29, body)
  E(-8, -56 + breathe, 24, 18, shade)
  R(-24, -90 + breathe, 40, 3, '#8c2a42')
  // ribs of iron across the chest
  for (let i = 0; i < 4; i++) {
    R(-20, -78 + i * 9 + breathe, 40, 3, O)
    R(-19, -78 + i * 9 + breathe, 38, 2, iron)
  }

  // wing, half open
  E(16, -70 + breathe, 18, 16, O)
  E(16, -70 + breathe, 17, 15, shade)
  for (let i = 0; i < 4; i++) R(14 + i * 5, -62 + breathe, 4, 16 + i * 3, O)

  // neck and head
  const hy = -116 + breathe
  R(6, hy + 12, 18, 26, O)
  R(7, hy + 12, 16, 26, body)
  E(18, hy, 21, 17, O)
  E(18, hy, 20, 16, body)
  R(6, hy - 14, 24, 3, '#8c2a42')

  // four horns
  for (const [sx, n, up] of [[-1, 7, 3], [1, 7, 3], [-1, 5, 6], [1, 5, 6]]) {
    for (let i = 0; i < n; i++) {
      R(18 + sx * (8 + i * 3), hy - up - 10 - i * 3, 6, 4, O)
      R(18 + sx * (8 + i * 3), hy - up - 10 - i * 3, 5, 3, bone)
    }
  }
  // a crown of iron, crooked
  R(4, hy - 22, 30, 7, O)
  R(5, hy - 21, 28, 5, iron)
  for (let i = 0; i < 4; i++) {
    R(5 + i * 8, hy - 28, 6, 8, O)
    R(6 + i * 8, hy - 27, 4, 7, iron)
    R(6 + i * 8, hy - 29, 4, 3, fire)
  }
  // ragged comb behind the crown
  for (let i = 0; i < 4; i++) R(8 + i * 8, hy - 16 + (i % 2 ? 3 : 0), 8, 10, '#8e1c2e')

  // beak, hooked and open
  R(34, hy - 5, 22, 10, O)
  R(34, hy - 4, 20, 7, '#c98b28')
  R(50, hy + 2, 8, 8, O)
  R(50, hy + 2, 7, 6, '#a06c1c')
  R(34, hy + 7, 18, 8, O)
  R(34, hy + 7, 16, 6, '#8c5a12')
  for (let i = 0; i < 4; i++) R(37 + i * 4, hy + 4, 2, 4, '#f2e6c8')

  // eyes, lit and pulsing
  const glow = hurt ? '#ffd0c8' : (Math.round(t * 6) % 2 ? '#ff8a5c' : '#ff3a24')
  for (const ex of [8, 24]) {
    R(ex - 1, hy - 9, 12, 10, O)
    R(ex, hy - 8, 10, 8, glow)
    R(ex + 3, hy - 6, 4, 4, '#2a0208')
    HALO(x + ex + 4, y + hy - 4 + lift + breathe, 14, glow)
  }

  // the mace: raised, and swung on command
  const sw = swing > 0 ? Math.sin((1 - swing) * 3.1) : 0
  const mx = Math.round(-54 + sw * 96)
  const my = Math.round(-120 + sw * 72)
  R(mx, my, 6, 56, O)
  R(mx + 1, my, 4, 54, '#6b4a2a')
  E(mx + 3, my - 4, 16, 15, O)
  E(mx + 3, my - 4, 15, 14, iron)
  for (const [dx, dy] of [[0, -20], [0, 20], [-20, 0], [20, 0], [-14, -14], [14, 14], [-14, 14], [14, -14]]) {
    R(mx + 3 + dx * 0.8, my - 4 + dy * 0.8, 5, 5, O)
    R(mx + 3 + dx * 0.75, my - 4 + dy * 0.75, 4, 4, bone)
  }

  ctx.restore()

  // the air around him burns
  for (let i = 0; i < 10; i++) {
    const ax = x - 40 + ((i * 97 + Math.round(t * 23)) % 80)
    const ay = y - 10 - ((i * 53 + Math.round(t * 41)) % 120)
    p.R(ax, ay, 2, 2, i % 3 ? '#ff6a3c' : '#ffd0a0')
  }
}

/** The crowning: the valley turns out, and a crown comes down. */
function crowning(p, vw, h, t, k) {
  const { R, E, HALO, ctx } = p
  const floor = h - 30
  const mid = Math.round(vw / 2)

  // a night sky that lifts as the scene goes on
  R(0, 0, vw, h, '#0a0d1e')
  R(0, Math.round(h * 0.3), vw, h, '#121a33')
  p.DITHER(0, Math.round(h * 0.3) - 3, vw, 6, '#0a0d1e')
  for (let i = 0; i < 50; i++) {
    const sx = (i * 73) % vw
    const sy = (i * 37) % Math.round(h * 0.6)
    R(sx, sy, 1, 1, (Math.round(t * 2) + i) % 6 === 0 ? '#ffffff' : '#9fb0cc')
  }

  // bunting across the top
  for (let i = 0; i * 18 < vw + 18; i++) {
    const bx = i * 18
    const sag = Math.round(Math.sin(i * 0.9 + t) * 2)
    R(bx, 10 + sag, 18, 1, '#6b4a2a')
    R(bx + 6, 11 + sag, 7, 4, O)
    R(bx + 7, 11 + sag, 5, 3, i % 3 === 0 ? '#e2463c' : i % 3 === 1 ? '#f5b700' : '#2f8a4a')
  }

  // the spotlight
  ctx.save()
  ctx.globalAlpha = 0.16
  ctx.fillStyle = '#fff3d0'
  for (let y = 0; y < floor; y++) {
    const w = Math.round(10 + (y / floor) * 56)
    ctx.fillRect(mid - w, y, w * 2, 1)
  }
  ctx.restore()

  // the ground
  R(0, floor, vw, h - floor, '#1a1430')
  R(0, floor, vw, 2, '#4a3f78')
  p.DITHER(0, floor + 2, vw, 5, '#2b2350')
  // a little dais
  R(mid - 26, floor - 7, 52, 8, O)
  R(mid - 25, floor - 6, 50, 6, '#5b3a29')
  R(mid - 25, floor - 6, 50, 1, '#7d5238')

  // the valley, turned out and hopping
  const crowd = [['elder', -74], ['witch', -48], ['smith', 48], ['ghost', 74], ['gordon', 98]]
  crowd.forEach(([who, dx], i) => {
    const hop = Math.abs(Math.round(Math.sin(t * 4 + i) * 3))
    chicken(p, mid + dx, floor - hop, {
      pal: CAST[who],
      face: dx < 0 ? 1 : -1,
      frame: Math.floor(t * 6 + i),
      breathe: true,
      float: CAST[who].ghostly ? 4 : 0,
    })
    // little raised wings
    R(mid + dx - 10, floor - 44 - hop, 3, 6, CAST[who].wing)
    R(mid + dx + 8, floor - 44 - hop, 3, 6, CAST[who].wing)
  })

  // the hero, on the dais
  chicken(p, mid, floor - 7, {
    pal: CAST.player,
    face: 1,
    frame: Math.floor(t * 2),
    breathe: Math.floor(t * 2) % 2 === 0,
  })

  // the crown, coming down
  const land = floor - 7 - 46
  const cy = Math.round(-30 + Math.min(1, k / 0.55) * (land + 30))
  R(mid - 11, cy, 22, 6, O)
  R(mid - 10, cy + 1, 20, 4, '#f5b700')
  R(mid - 10, cy + 1, 20, 1, '#ffe9a0')
  for (let i = 0; i < 4; i++) {
    R(mid - 10 + i * 6, cy - 7, 5, 8, O)
    R(mid - 9 + i * 6, cy - 6, 3, 7, '#f5b700')
    R(mid - 9 + i * 6, cy - 8, 3, 2, '#e2463c')
  }
  HALO(mid, cy + 2, 18, '#ffd56a')

  // light bursting out once it lands
  if (k > 0.55) {
    const b = (k - 0.55) / 0.45
    for (let a = 0; a < 12; a++) {
      const ang = a * 0.52 + t * 0.4
      const len = Math.round(16 + b * 70)
      for (let r = 14; r < len; r += 3) {
        const rx = Math.round(mid + Math.cos(ang) * r)
        const ry = Math.round(land + Math.sin(ang) * r)
        if ((rx + ry) % 2) continue
        R(rx, ry, 2, 2, '#ffd56a')
      }
    }
    // confetti
    for (let i = 0; i < 40; i++) {
      const cx = (i * 61) % vw
      const cyy = ((i * 47) + Math.round(t * 46)) % h
      R(cx, cyy, 2, 2, ['#e2463c', '#f5b700', '#2f8a4a', '#ffffff'][i % 4])
    }
  }
}

// ── weather ───────────────────────────────────────────────────────

const WEATHER = {
  rain: { n: 70, fall: 190, drift: -24, size: 1, len: 5, col: '#9fd8ff' },
  snow: { n: 60, fall: 22, drift: 10, size: 2, len: 0, col: '#ffffff' },
  spores: { n: 50, fall: -14, drift: 8, size: 2, len: 0, col: '#7bf0b8' },
  embers: { n: 50, fall: -34, drift: 14, size: 2, len: 0, col: '#ff9c3c' },
  wisps: { n: 30, fall: -8, drift: 6, size: 3, len: 0, col: '#bcd4ff' },
  ash: { n: 60, fall: 24, drift: 12, size: 2, len: 0, col: '#ffb3a0' },
  petals: { n: 46, fall: 16, drift: 18, size: 2, len: 0, col: '#ffc9dd' },
}

// ── the engine ────────────────────────────────────────────────────

export function createVale(canvas, opts = {}) {
  const out = canvas.getContext('2d')
  const buf = document.createElement('canvas')
  const ctx = buf.getContext('2d')
  const p = pen(ctx)

  let vw = 320
  let room = roomOf('meadow')
  const player = { x: START_X, vx: 0, face: 1, step: 0 }
  let camX = 0
  const keys = new Set()
  let locked = false
  let doorOpen = false
  let bossState = 'idle'
  let wolves = 'away'          // away | coming | fight | gone
  let wolfX = 0
  let wind = 0                 // how hard the storm pushes you back
  let cinema = 0               // the letterbox bars, 0 to 1
  let darkness = 0             // the barrow's blackout, 0 to 1
  let heat = false             // the forge's ember storm
  let npcHidden = false
  let gordon = 'down'          // the man who has not stood up since Tuesday
  let wisps = []               // the barrow's three lights
  let finale = 0               // the crowning, 0 to 1
  let bolt = 0                 // lightning
  let swing = 0                // the boss's mace
  let bossRise = 1             // 0 while he is still getting off the throne
  let steps = 0                // for footstep sounds
  let talkingWith = null
  let t = 0
  let shake = 0
  let flash = 0
  let fade = 1
  let travel = null
  let running = true
  let frame = 0
  let blinkAt = 2

  const drops = []
  function seedWeather() {
    drops.length = 0
    const spec = WEATHER[room.def.weather]
    for (let i = 0; i < spec.n; i++) {
      drops.push({ x: Math.random() * vw, y: Math.random() * PHb, v: 0.6 + Math.random() * 0.8, p: Math.random() * 6.28 })
    }
  }

  function resize() {
    const r = canvas.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.max(1, Math.round(r.width * dpr))
    canvas.height = Math.max(1, Math.round(r.height * dpr))
    const aspect = r.width / Math.max(1, r.height)
    PHb = Math.max(PH, Math.round(MIN_VIEW / Math.max(0.2, aspect)))
    FY = PHb - 38
    buf.height = PHb
    buf.width = Math.max(1, Math.round(aspect * PHb))
    vw = buf.width
    out.imageSmoothingEnabled = false
    seedWeather()
  }

  // ── what is within reach ───────────────────────────────────────
  function nearby() {
    const d = room.def
    if (d.id === 'hamlet' && gordon !== 'gone' && Math.abs(300 - player.x) < 26) return { kind: 'npc', id: 'gordon' }
    if (d.who && !npcHidden && Math.abs(d.whoX - player.x) < 34) return { kind: 'npc', id: d.who }
    if (d.boss && bossState !== 'dead' && Math.abs(d.bossX - player.x) < 60) return { kind: 'boss', id: 'boss' }
    if (d.next && Math.abs(doorX(d) - player.x) < 26) {
      return { kind: 'door', id: d.next, name: d.nextName, open: doorOpen }
    }
    return null
  }

  function go(toId) {
    if (travel) return
    travel = { to: toId }
  }

  function use() {
    if (locked || travel) return
    const n = nearby()
    if (!n) return
    if (n.kind === 'door') {
      if (n.open) go(n.id)
      else opts.onBlocked?.(room.def)
      return
    }
    opts.onUse?.(n)
  }

  // ── walking ────────────────────────────────────────────────────
  function move(dt) {
    const d = room.def
    let dir = 0
    if (!locked && !travel) {
      if (keys.has('a') || keys.has('arrowleft')) dir -= 1
      if (keys.has('d') || keys.has('arrowright')) dir += 1
    }
    const target = dir * WALK_SPEED * (wind > 0 && dir > 0 ? 0.55 : 1)
    player.vx += (target - player.vx) * Math.min(1, dt * 12)
    if (Math.abs(player.vx) < 2) player.vx = 0
    player.x += player.vx * dt
    if (wind > 0) player.x -= wind * dt * 16
    player.x = Math.max(18, Math.min(d.w - 18, player.x))
    heroX = player.x

    // footsteps
    if (Math.abs(player.vx) > 6) {
      steps += Math.abs(player.vx) * dt
      if (steps > 26) { steps = 0; opts.onStep?.() }
    }

    // the barrow's wisps light as you walk into them
    for (const w of wisps) {
      if (!w.lit && Math.abs(w.x - player.x) < 16) {
        w.lit = true
        opts.onWisp?.(wisps.filter((q) => q.lit).length)
      }
    }

    if (swing > 0) swing = Math.max(0, swing - dt * 1.6)
    if (bossRise < 1) bossRise = Math.min(1, bossRise + dt * 0.5)
    if (bolt > 0) bolt = Math.max(0, bolt - dt * 2.4)
    if (finale > 0 && finale < 1) finale = Math.min(1, finale + dt * 0.22)
    if (dir !== 0) player.face = dir
    player.step += Math.abs(player.vx) * dt * 0.26

    // blink now and then
    blinkAt -= dt
    if (blinkAt < -0.14) blinkAt = 2.4 + Math.random() * 2.4

    if (wolves === 'coming') {
      wolfX += (player.x + 54 - wolfX) * Math.min(1, dt * 2.2)
      if (Math.abs(wolfX - player.x - 54) < 3) wolves = 'fight'
    } else if (wolves === 'gone') {
      wolfX += dt * 300
    }

    if (travel) {
      fade = Math.min(1, fade + dt * 3.2)
      if (fade >= 1) {
        room = roomOf(travel.to)
        player.x = 28
        player.face = 1
        camX = 0
        doorOpen = false
        seedWeather()
        opts.onRoom?.(room.def)
        travel = null
      }
    } else if (fade > 0) {
      fade = Math.max(0, fade - dt * 2.2)
    }

    const want = Math.max(0, Math.min(d.w - vw, player.x - vw * 0.42))
    camX += (want - camX) * Math.min(1, dt * 4)
  }

  // ── painting ───────────────────────────────────────────────────
  function layer(list, depth, tone) {
    const d = room.def
    ctx.save()
    ctx.translate(-Math.round(camX * depth), 0)
    for (const s of list) prop(p, s, d, tone, t)
    ctx.restore()
  }

  function render(dt) {
    const d = room.def
    const { R, E } = p
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, vw, PHb)

    if (finale > 0) {
      crowning(p, vw, PHb, t, finale)
      out.setTransform(1, 0, 0, 1, 0, 0)
      out.imageSmoothingEnabled = false
      out.clearRect(0, 0, canvas.width, canvas.height)
      out.drawImage(buf, 0, 0, buf.width, buf.height, 0, 0, canvas.width, canvas.height)
      return
    }
    if (shake > 0) {
      ctx.translate(Math.round((Math.random() - 0.5) * 7 * shake), Math.round((Math.random() - 0.5) * 5 * shake))
      shake = Math.max(0, shake - dt * 2.4)
    }
    // the storm rocks the camera; plain walking does not

    // sky: flat bands with a dithered seam between each
    const bands = d.sky
    const bh = Math.ceil(FY / bands.length)
    bands.forEach((c, i) => {
      R(0, i * bh, vw, bh, c)
      if (i > 0) p.DITHER(0, i * bh - 2, vw, 4, bands[i - 1])
    })

    // stars and a moon
    if (d.stars) {
      const rnd = seeded(d.seed * 7)
      for (let i = 0; i < 40; i++) {
        const sx = Math.round(rnd() * d.w - camX * 0.1)
        const sy = Math.round(rnd() * 70)
        if (sx < -2 || sx > vw) continue
        const tw = (Math.round(t * 2) + i) % 7 === 0
        R(sx, sy, 1, 1, tw ? '#ffffff' : '#c9d4e3')
      }
      const mx = Math.round(vw - 54 - camX * 0.06)
      E(mx, 34, 11, 11, '#f6f3ec')
      E(mx + 5, 31, 9, 9, d.sky[0])
    }

    layer(room.far, 0.25, d.far)
    layer(room.mid, 0.55, d.mid)

    // the ground
    ctx.save()
    ctx.translate(-Math.round(camX), 0)
    R(-40, FY, d.w + 80, PHb - FY, d.ground)
    R(-40, FY, d.w + 80, 2, d.groundTop)
    R(-40, FY + 2, d.w + 80, 1, mix(d.groundTop, d.ground, 0.5))
    p.DITHER(-40, FY + 3, d.w + 80, 6, mix(d.groundTop, d.ground, 0.6))
    for (let x = -40; x < d.w + 80; x += 17) R(x, FY + 6 + ((x / 17) % 3), 5, 1, mix(d.ground, '#000000', 0.3))
    ctx.restore()

    layer(room.near, 1, d.near)

    // everybody, in world space
    ctx.save()
    ctx.translate(-Math.round(camX), 0)

    if (d.next) drawDoor(p, doorX(d), d, doorOpen, t)

    // the barrow's wisps
    for (const w of wisps) {
      const wy = FY - 26 + Math.round(Math.sin(t * 2 + w.x) * 4)
      if (w.lit) {
        p.HALO(w.x, wy, 16, '#bcd4ff')
        R(w.x - 2, wy - 2, 5, 5, '#eaf3ff')
        R(w.x - 1, wy - 3, 3, 7, '#bcd4ff')
        R(w.x - 3, wy - 1, 7, 3, '#bcd4ff')
      } else {
        R(w.x - 1, wy - 1, 3, 3, '#5a6a92')
        R(w.x, wy - 2, 1, 5, '#7c8db8')
      }
    }

    // Gordon, who has not stood up since Tuesday
    if (d.id === 'hamlet') {
      if (gordon === 'up') {
        chicken(p, 300, FY, { pal: CAST.gordon, face: 1, frame: Math.floor(t * 3), breathe: Math.floor(t * 2) % 2 === 0 })
        R(292, FY - 52 + Math.round(Math.sin(t * 5) * 2), 3, 7, '#ffd56a')
        R(306, FY - 52 + Math.round(Math.sin(t * 5 + 2) * 2), 3, 7, '#ffd56a')
      } else {
        // flat out on a bench, snoring
        ctx.save()
        ctx.translate(300, FY)
        ctx.globalAlpha = 0.3
        E(0, 0, 15, 2, '#000000')
        ctx.globalAlpha = 1
        R(-16, -9, 33, 4, O)
        R(-15, -8, 31, 2, '#6b4a2a')
        E(-2, -15, 13, 7, O)
        E(-2, -15, 12, 6, CAST.gordon.body)
        E(10, -17, 6, 5, O)
        E(10, -17, 5, 4, CAST.gordon.body)
        R(15, -18, 5, 3, O)
        R(15, -17, 4, 2, CAST.gordon.beak)
        R(8, -20, 2, 3, CAST.gordon.comb)
        R(11, -19, 4, 1, O)
        const z = Math.round(t * 1.6) % 3
        R(18 + z * 2, -28 - z * 3, 3, 3, '#9fb0cc')
        ctx.restore()
      }
    }

    if (d.who && !npcHidden) {
      const talk = talkingWith === d.who
      chicken(p, d.whoX, FY, {
        pal: CAST[d.who],
        face: d.whoX > player.x ? -1 : 1,
        frame: Math.floor(t * (talk ? 7 : 2)),
        talking: talk,
        breathe: Math.floor(t * 1.6) % 2 === 0,
        float: CAST[d.who].ghostly ? 5 + Math.round(Math.sin(t * 1.4) * 2) : 0,
      })
    }

    if (d.boss) bossArt(p, d.bossX, FY, bossState, t, swing, bossRise)

    if (wolves !== 'away') {
      const face = wolves === 'gone' ? 1 : -1
      for (let i = 0; i < 3; i++) {
        wolf(p, wolfX + i * 26 + (wolves === 'fight' ? Math.round(Math.sin(t * 3 + i) * 2) : 0), FY - i * 3, face, t, i, wolves)
      }
    }

    chicken(p, player.x, FY, {
      pal: CAST.player,
      face: player.face,
      walking: Math.abs(player.vx) > 6,
      frame: Math.floor(player.step),
      breathe: Math.floor(t * 1.5) % 2 === 0,
      blink: blinkAt < 0,
      talking: talkingWith === 'you',
    })

    // a mark over whoever still wants something from you
    if (d.who && !npcHidden) {
      const yy = FY - 54 + Math.round(Math.sin(t * 3) * 2)
      if (!doorOpen) {
        R(d.whoX - 4, yy - 16, 9, 18, O)
        R(d.whoX - 3, yy - 15, 7, 16, '#fffdf6')
        R(d.whoX - 1, yy - 13, 3, 9, '#c8102e')
        R(d.whoX - 1, yy - 2, 3, 3, '#c8102e')
        R(d.whoX - 2, yy + 2, 5, 2, O)
      } else {
        R(d.whoX - 5, yy - 14, 11, 14, O)
        R(d.whoX - 4, yy - 13, 9, 12, '#fffdf6')
        R(d.whoX - 3, yy - 7, 2, 4, '#1f8a3a')
        R(d.whoX - 2, yy - 4, 2, 2, '#1f8a3a')
        R(d.whoX - 1, yy - 6, 2, 2, '#1f8a3a')
        R(d.whoX, yy - 9, 2, 3, '#1f8a3a')
        R(d.whoX + 1, yy - 11, 2, 3, '#1f8a3a')
      }
    }

    ctx.restore()

    // everything close to the camera, in front of the cast but low down
    layer(room.fore, 1.3, mix(d.near, '#000000', 0.45))

    // ── a marker at the screen edge, when the next thing is off to one side ──
    {
      let targetX = null
      if (d.who && !npcHidden && !doorOpen) targetX = d.whoX
      else if (d.boss && bossState !== 'dead') targetX = d.bossX
      else if (d.next) targetX = doorX(d)
      if (wolves === 'coming' || wolves === 'fight') targetX = wolfX
      if (targetX !== null && !travel) {
        const sx = Math.round(targetX - camX)
        const bob = Math.round(Math.sin(t * 4) * 2)
        if (sx < 10 || sx > vw - 10) {
          const left = sx < 10
          const ex = left ? 5 - bob : vw - 7 + bob
          for (let i = 0; i < 6; i++) R(ex + (left ? i : -i), FY - 44 - i, 2, 2 + i * 2, '#f5b700')
        }
      }
    }

    // ── ambience: whatever lives in the air of this particular place ──
    if (d.shafts) {
      // light coming down through the canopy, dithered so it stays pixel art
      ctx.save()
      ctx.globalAlpha = 0.12
      ctx.fillStyle = d.daylight ? '#fff6d8' : '#bdf3d6'
      for (let i = 0; i < 5; i++) {
        const sx = ((i * 173) % d.w) - camX + Math.sin(t * 0.2 + i) * 6
        for (let y = 0; y < FY; y += 2) {
          const w = 10 + Math.round(y * 0.22)
          const px = Math.round(sx + y * 0.5)
          if (px + w < 0 || px > vw) continue
          ctx.fillRect(px, y, w, 1)
        }
      }
      ctx.restore()
    }

    if (d.bugs) {
      for (let i = 0; i < 14; i++) {
        const bx = ((i * 97) % d.w) + Math.sin(t * 1.6 + i * 2) * 18 - camX
        const by = FY - 12 - ((i * 29) % 26) + Math.cos(t * 2.4 + i) * 6
        if (bx < -4 || bx > vw + 4) continue
        R(bx, by, 1, 1, i % 3 ? '#3a2d12' : '#ffe9a0')
      }
    }

    if (d.fireflies) {
      for (let i = 0; i < 22; i++) {
        const fx = ((i * 137) % d.w) + Math.sin(t * 0.7 + i) * 26 - camX
        const fy = FY - 20 - ((i * 53) % 70) + Math.sin(t * 1.3 + i * 2) * 10
        if (fx < -6 || fx > vw + 6) continue
        const on = (Math.sin(t * 2.2 + i * 1.7) + 1) / 2
        if (on < 0.35) continue
        p.HALO(fx, fy, on > 0.8 ? 9 : 6, d.accent)
        R(fx, fy, 2, 2, '#fffdf6')
      }
    }

    if (d.smoke) {
      for (let i = 0; i < 5; i++) {
        const sx = ((i * 211) % (d.w - 80)) + 40 - camX
        if (sx < -20 || sx > vw + 20) continue
        for (let k = 0; k < 7; k++) {
          const age = ((t * 11 + k * 9 + i * 5) % 63) / 63
          const py = FY - 46 - age * 56
          const px = sx + Math.sin(age * 5 + i) * 7
          const sz = 2 + Math.round(age * 4)
          ctx.save()
          ctx.globalAlpha = 0.35 * (1 - age)
          R(px, py, sz, sz, d.id === 'forge' ? '#ffb27a' : '#c8d2e8')
          ctx.restore()
        }
      }
    }

    if (d.bats) {
      for (let i = 0; i < 5; i++) {
        const bx = ((t * (26 + i * 9) + i * 180) % (d.w + 120)) - 60 - camX
        const by = 30 + ((i * 37) % 44) + Math.sin(t * 2 + i) * 7
        if (bx < -8 || bx > vw + 8) continue
        const flap = Math.sin(t * 11 + i) > 0 ? 1 : -1
        R(bx, by, 2, 2, '#1b1526')
        R(bx - 4, by - flap, 4, 1, '#1b1526')
        R(bx + 2, by + flap, 4, 1, '#1b1526')
      }
    }

    if (d.stars) {
      // one shooting star every so often, across the top of the sky
      const period = 9
      const phase = (t % period) / period
      if (phase < 0.12) {
        const run = phase / 0.12
        const sx = Math.round(run * (vw + 80)) - 40
        const sy = Math.round(12 + run * 26 + ((Math.floor(t / period) * 37) % 20))
        for (let k = 0; k < 9; k++) {
          ctx.save()
          ctx.globalAlpha = 1 - k / 9
          R(sx - k * 3, sy - k, 3, 1, '#ffffff')
          ctx.restore()
        }
      }
    }

    // weather, in whole pixels
    const spec = WEATHER[d.weather]
    for (const q of drops) {
      q.y += spec.fall * q.v * dt
      q.x += (spec.drift + Math.sin(t * 0.8 + q.p) * 8) * q.v * dt - player.vx * dt * 0.2
      if (q.y > PHb + 4) q.y = -4
      if (q.y < -4) q.y = PHb + 4
      if (q.x > vw + 4) q.x = -4
      if (q.x < -4) q.x = vw + 4
      R(q.x, q.y, spec.size, spec.len || spec.size, spec.col)
    }

    // wind, blowing through everything
    if (wind > 0 || heat) {
      const col = heat ? '#ff9c3c' : '#cfe3ff'
      for (let i = 0; i < 14; i++) {
        const wy = ((i * 37) + Math.round(t * 20)) % PHb
        const wx = ((i * 83) - Math.round(t * (heat ? 120 : 230))) % (vw + 60)
        R(wx < 0 ? wx + vw + 60 : wx, wy, heat ? 2 : 9 + (i % 4) * 3, 1, col)
      }
    }

    // the barrow, with the lights out
    if (darkness > 0) {
      const px = Math.round(player.x - camX)
      const py = FY - 20
      const r = 44
      ctx.save()
      ctx.globalAlpha = 0.9
      ctx.fillStyle = '#04050c'
      for (let y = 0; y < PHb; y++) {
        const dy = y - py
        if (Math.abs(dy) > r) { ctx.fillRect(0, y, vw, 1); continue }
        const half = Math.floor(Math.sqrt(r * r - dy * dy))
        ctx.fillRect(0, y, Math.max(0, px - half), 1)
        ctx.fillRect(px + half, y, Math.max(0, vw - px - half), 1)
      }
      ctx.restore()
      // a dithered rim on the lantern light
      ctx.save()
      ctx.globalAlpha = 0.5
      ctx.fillStyle = '#04050c'
      for (let a = 0; a < 6.28; a += 0.08) {
        const rx = Math.round(px + Math.cos(a) * (r - 2))
        const ry = Math.round(py + Math.sin(a) * (r - 2))
        if ((rx + ry) % 2) ctx.fillRect(rx, ry, 2, 2)
      }
      ctx.restore()
    }

    // lightning
    if (bolt > 0) {
      const bx = Math.round((Math.sin(t * 91) * 0.5 + 0.5) * vw)
      let by = 0
      let bxx = bx
      ctx.save()
      ctx.globalAlpha = Math.min(1, bolt)
      while (by < FY - 20) {
        const len = 6 + Math.round(Math.random() * 8)
        R(bxx, by, 2, len, '#fff3d0')
        by += len
        bxx += Math.random() < 0.5 ? -3 : 3
      }
      ctx.restore()
    }

    if (flash > 0) {
      ctx.save()
      ctx.globalAlpha = Math.min(1, flash)
      R(0, 0, vw, PHb, heat || d.boss ? '#ffd6c0' : '#fff3d0')
      ctx.restore()
      flash = Math.max(0, flash - dt * 2.4)
    }

    // letterbox, for the parts that are a film
    if (cinema > 0) {
      const bh = Math.round(16 * cinema)
      R(0, 0, vw, bh, '#000000')
      R(0, PHb - bh, vw, bh, '#000000')
    }

    if (fade > 0) {
      ctx.save()
      ctx.globalAlpha = fade
      R(0, 0, vw, PHb, '#07060e')
      ctx.restore()
    }

    // blow it up, hard edges and all
    out.setTransform(1, 0, 0, 1, 0, 0)
    out.imageSmoothingEnabled = false
    out.clearRect(0, 0, canvas.width, canvas.height)
    out.drawImage(buf, 0, 0, buf.width, buf.height, 0, 0, canvas.width, canvas.height)
  }

  // ── loop and keys ──────────────────────────────────────────────
  let last = performance.now()
  function tick(now) {
    if (!running) return
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    t += dt
    try {
      move(dt)
      render(dt)
    } catch (err) {
      console.error('VALE', err)
      running = false
      return
    }
    opts.onTick?.(nearby(), player.x)
    frame = requestAnimationFrame(tick)
  }

  const onKeyDown = (e) => {
    const k = e.key.toLowerCase()
    if (['arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault()
    if (k === 'e' || k === ' ' || k === 'enter') { use(); return }
    keys.add(k)
  }
  const onKeyUp = (e) => keys.delete(e.key.toLowerCase())
  const onBlur = () => keys.clear()

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  resize()
  opts.onRoom?.(room.def)
  frame = requestAnimationFrame(tick)

  return {
    player,
    debug: () => ({ t, locked, fade, x: player.x, room: room.def.id, doorOpen }),
    lock(v) { locked = v; if (v) keys.clear() },
    hit(s = 1) { shake = s; flash = 0.5 * s },
    cheer() { flash = 0.7 },
    setBossState(s) { bossState = s },
    setWolves(v) { wolves = v; if (v === 'coming') wolfX = player.x + 170 },
    setWind(v) { wind = v },
    setCinema(v) { cinema = v ? 1 : 0 },
    setDark(v) { darkness = v ? 1 : 0 },
    setHeat(v) { heat = v },
    standGordon() { gordon = 'up' },
    setNpcHidden(v) { npcHidden = v },
    place(x) { player.x = x; camX = Math.max(0, Math.min(room.def.w - vw, x - vw * 0.42)) },
    lightWisps(list) { wisps = list.map((x) => ({ x, lit: false })) },
    wispsLit: () => wisps.filter((w) => w.lit).length,
    bossSwing() { swing = 1 },
    bossRise() { bossRise = 0 },
    setFinale(v) { finale = v ? 0.0001 : 0 },
    strike(c) { bolt = 1; flash = c ?? 0.5 },
    setDoorOpen(v) { doorOpen = v },
    setTalking(id) { talkingWith = id },
    walk(dir) {
      keys.delete('a')
      keys.delete('d')
      if (dir < 0) keys.add('a')
      if (dir > 0) keys.add('d')
    },
    use,
    goTo: (id) => go(id),
    room: () => room.def,
    stop() {
      running = false
      cancelAnimationFrame(frame)
      ro.disconnect()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    },
  }
}
