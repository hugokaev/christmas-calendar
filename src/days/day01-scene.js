// The picture behind day 1.
//
// Everything is drawn into a 320x180 buffer, one pixel at a time, and
// then blown up to fill the screen with the smoothing turned off — so
// it stays pixel art however big the window is.
//
// The whole thing is a function of one number: how many seconds in we
// are. That means it can be scrubbed, restarted, or skipped to a later
// moment without any state getting out of step.
import {
  BODY, HEAD, EYES, BROWS, ARM_DOWN, ARM_UP, SCROLL,
  SLEIGH, CABIN, TREE_BIG, TREE_SMALL, drawSprite, drawRows,
} from './day01-art.js'

export const W = 320
export const H = 180

// The running order, in seconds.
export const BEATS = {
  sunset: 3.4,   // the sun goes down
  night: 5.2,    // stars, then the lights come on
  sleigh: 8.6,   // the sleigh crosses the moon
  arrive: 10.0,  // Santa has walked on and is ready to talk
}

const GROUND = 120
const SKIES = {
  day:   ['#4b9fd8', '#7cc3ea', '#aadcf4', '#dceefb', '#ffe6b8'],
  dusk:  ['#2b2f6b', '#6b3a7c', '#b84e63', '#e8744f', '#ffb45c'],
  night: ['#070b22', '#0d1430', '#141f45', '#1d2b58', '#2b3c6e'],
}

function clamp01(n) { return n < 0 ? 0 : n > 1 ? 1 : n }
function lerp(a, b, k) { return a + (b - a) * k }

/**
 * Mix two "#rrggbb" strings, and give back the same kind of string —
 * mixed colours get mixed again for the sky bands, and an rgb() string
 * fed back in came out as nonsense.
 */
function mix(a, b, k) {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const r = Math.round(lerp((pa >> 16) & 255, (pb >> 16) & 255, k))
  const g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, k))
  const bl = Math.round(lerp(pa & 255, pb & 255, k))
  return `#${(((1 << 24) + (r << 16) + (g << 8) + bl) >>> 0).toString(16).slice(1)}`
}

/** The sky at a given point of the evening, as five stacked colours. */
function skyStops(dusk) {
  const from = dusk < 0.55 ? SKIES.day : SKIES.dusk
  const to = dusk < 0.55 ? SKIES.dusk : SKIES.night
  const k = dusk < 0.55 ? dusk / 0.55 : (dusk - 0.55) / 0.45
  return from.map((c, i) => mix(c, to[i], k))
}

/** A repeatable number, so the stars and the snow never reshuffle. */
function hash(n) {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** The skyline: three ridges, each one a few sines added together. */
function ridge(x, layer) {
  if (layer === 0) {
    return 74 + Math.sin(x / 41) * 13 + Math.sin(x / 17 + 2) * 5 + Math.sin(x / 7) * 2
  }
  if (layer === 1) {
    return 92 + Math.sin(x / 33 + 1.4) * 9 + Math.sin(x / 13) * 3
  }
  return 106 + Math.sin(x / 55 + 3) * 5 + Math.sin(x / 19 + 1) * 2
}

export function createScene(canvas) {
  const out = canvas.getContext('2d', { alpha: false })
  out.imageSmoothingEnabled = false

  // Everything is drawn into a buffer that is exactly 320x180 and then
  // blown up in one go. Drawing straight onto a scaled context left
  // hairline gaps between the one-pixel-wide columns of the hills.
  const buffer = document.createElement('canvas')
  buffer.width = W
  buffer.height = H
  const buf = buffer.getContext('2d')
  buf.imageSmoothingEnabled = false

  // the stars, fixed once
  const stars = Array.from({ length: 90 }, (_, i) => ({
    x: Math.floor(hash(i * 3 + 1) * W),
    y: Math.floor(hash(i * 3 + 2) * 96),
    big: hash(i * 3 + 3) > 0.88,
  }))

  // and the snow, which is only moving sideways and down
  const flakes = Array.from({ length: 80 }, (_, i) => ({
    x: hash(i * 7 + 1) * W,
    y: hash(i * 7 + 2) * H,
    speed: 4 + hash(i * 7 + 3) * 9,
    drift: (hash(i * 7 + 4) - 0.5) * 6,
    big: hash(i * 7 + 5) > 0.82,
  }))

  const trees = [
    { x: 14, y: GROUND + 4, big: true }, { x: 2, y: GROUND + 12, big: false },
    { x: 62, y: GROUND + 2, big: false }, { x: 76, y: GROUND + 9, big: true },
    { x: 108, y: GROUND - 1, big: false }, { x: 268, y: GROUND + 1, big: true },
    { x: 286, y: GROUND + 10, big: false }, { x: 302, y: GROUND + 2, big: true },
    { x: 246, y: GROUND - 2, big: false },
  ]

  function resize() {
    const rect = canvas.getBoundingClientRect()
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.round(rect.width * ratio))
    canvas.height = Math.max(1, Math.round(rect.height * ratio))
    out.imageSmoothingEnabled = false
  }

  /** One frame. `t` is seconds since the sequence started. */
  function draw(t, opts = {}) {
    const { mood = 'wave', santaFrom = BEATS.sleigh, snowTime = t } = opts
    const dusk = clamp01(t / BEATS.sunset)
    const stops = skyStops(dusk)
    const night = clamp01((t - BEATS.sunset * 0.6) / 1.8)

    // Draw at 320x180; the blow-up happens once, at the end.
    const ctx = buf
    ctx.globalAlpha = 1

    // ── sky, in bands rather than a smooth wash ──
    const bands = 18
    for (let i = 0; i < bands; i++) {
      const k = i / (bands - 1)
      const slot = k * (stops.length - 1)
      const lo = Math.floor(slot)
      const colour = mix(stops[lo], stops[Math.min(stops.length - 1, lo + 1)], slot - lo)
      ctx.fillStyle = colour
      ctx.fillRect(0, Math.floor((i * GROUND) / bands), W, Math.ceil(GROUND / bands) + 1)
    }

    // ── stars ──
    if (night > 0.01) {
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]
        const twinkle = 0.6 + Math.sin(t * 2 + i) * 0.4
        ctx.globalAlpha = night * twinkle
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(s.x, s.y, s.big ? 2 : 1, s.big ? 2 : 1)
      }
      ctx.globalAlpha = 1
    }

    // ── the northern lights ──
    const aurora = clamp01((t - BEATS.sunset) / 1.6)
    if (aurora > 0.01) {
      const colours = ['#3fd68a', '#49c7c0', '#7ad99a', '#49a7d6']
      for (let band = 0; band < 4; band++) {
        for (let x = 0; x < W; x += 2) {
          const y = 18 + band * 9
            + Math.sin(x / 23 + t * 0.35 + band * 1.7) * 9
            + Math.sin(x / 9 + t * 0.2) * 3
          const tall = 16 + Math.sin(x / 14 + band) * 6
          for (let step = 0; step < tall; step += 2) {
            ctx.globalAlpha = aurora * 0.1 * (1 - step / tall)
            ctx.fillStyle = colours[band]
            ctx.fillRect(x, Math.round(y + step), 2, 2)
          }
        }
      }
      ctx.globalAlpha = 1
    }

    // ── the sun on its way down ──
    if (dusk < 1) {
      const sy = lerp(64, 124, dusk)
      ctx.globalAlpha = 0.25
      ctx.fillStyle = '#ffcf7a'
      ctx.beginPath()
      ctx.arc(86, sy, 22, 0, 6.3)
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.fillStyle = mix('#fff0b8', '#ff8a4a', dusk)
      ctx.beginPath()
      ctx.arc(86, sy, 12, 0, 6.3)
      ctx.fill()
    }

    // ── and the moon on its way up ──
    const moonUp = clamp01((t - BEATS.sunset * 0.8) / 2.2)
    const moonY = lerp(132, 36, moonUp)
    if (moonUp > 0.01) {
      ctx.globalAlpha = moonUp * 0.22
      ctx.fillStyle = '#cfe0ff'
      ctx.beginPath()
      ctx.arc(232, moonY, 24, 0, 6.3)
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.fillStyle = '#f4f7ff'
      ctx.beginPath()
      ctx.arc(232, moonY, 13, 0, 6.3)
      ctx.fill()
      ctx.fillStyle = '#dde5f6'
      ctx.fillRect(227, moonY - 6, 4, 3)
      ctx.fillRect(234, moonY + 1, 5, 4)
      ctx.fillRect(229, moonY + 6, 3, 2)
    }

    // ── the sleigh, crossing it ──
    if (t > BEATS.night && t < BEATS.sleigh + 0.6) {
      const k = (t - BEATS.night) / (BEATS.sleigh + 0.6 - BEATS.night)
      // Timed and placed so the middle of the pass is straight across
      // the face of the moon, which is the only moment it really reads.
      const x = Math.round(lerp(-70, W + 40, k))
      const y = Math.round(moonY - 7 + Math.sin(k * 7) * 3)
      // Not quite black: against a night sky a true silhouette is
      // invisible everywhere except over the moon.
      drawSprite(ctx, SLEIGH, x, y, 1, '#2f3c63')
    }

    // ── the land ──
    const snowTop = mix('#f2d7b8', '#dfe8fb', clamp01((dusk - 0.4) / 0.6))
    const snowLit = mix('#ffe9c8', '#eef4ff', clamp01((dusk - 0.4) / 0.6))
    const far = mix('#6f7fae', '#1b2446', dusk)
    const midHill = mix('#8a93bd', '#232e55', dusk)
    const nearHill = mix('#b9c2dd', '#2c3a68', dusk)

    for (let x = 0; x < W; x++) {
      const a = Math.round(ridge(x, 0))
      const b = Math.round(ridge(x, 1))
      const c = Math.round(ridge(x, 2))
      ctx.fillStyle = far
      ctx.fillRect(x, a, 1, H - a)
      // snow on the peaks
      ctx.fillStyle = mix('#ffe3bd', '#c9d6f2', dusk)
      ctx.fillRect(x, a, 1, 2 + Math.round(Math.sin(x / 9) * 1.5))
      ctx.fillStyle = midHill
      ctx.fillRect(x, b, 1, H - b)
      ctx.fillStyle = nearHill
      ctx.fillRect(x, c, 1, H - c)
    }

    // the flat ground, and the frozen lake sitting in it
    ctx.fillStyle = snowTop
    ctx.fillRect(0, GROUND, W, H - GROUND)
    ctx.fillStyle = snowLit
    ctx.fillRect(0, GROUND, W, 2)

    ctx.fillStyle = mix('#bcd9ef', '#35538c', dusk)
    for (let x = 60; x < 250; x++) {
      const top = 138 + Math.round(Math.sin((x - 60) / 30) * 2)
      const bottom = 156 + Math.round(Math.sin((x - 60) / 22 + 1) * 2)
      ctx.fillRect(x, top, 1, bottom - top)
    }
    // the moon on the ice
    if (moonUp > 0.3) {
      // A few broken streaks rather than a stack of lines, which read
      // as a barcode sitting on the ice.
      ctx.fillStyle = '#e8f0ff'
      for (let y = 139; y < 156; y += 3) {
        const wobble = Math.round(Math.sin(y * 0.7 + t * 1.2) * 3)
        const wide = 9 - Math.abs(147 - y) / 2
        ctx.globalAlpha = (0.3 - Math.abs(147 - y) / 90) * moonUp
        ctx.fillRect(228 + wobble, y, Math.max(3, Math.round(wide)), 1)
      }
      ctx.globalAlpha = 1
    }

    // ── the cabin, with the fire lit once it is dark ──
    const lit = dusk > 0.45
    drawSprite(ctx, CABIN, 30, GROUND - 13, 1)
    if (lit) {
      ctx.globalAlpha = 0.5
      ctx.fillStyle = '#ffd98a'
      ctx.fillRect(31, GROUND - 5, 6, 4)
      ctx.fillRect(46, GROUND - 5, 6, 4)
      ctx.globalAlpha = 1
    }

    // ── the trees ──
    for (const tree of trees) {
      const spr = tree.big ? TREE_BIG : TREE_SMALL
      drawSprite(ctx, spr, tree.x, tree.y - spr.h, 1)
    }

    // ── Santa ──
    if (t > santaFrom) {
      const walk = clamp01((t - santaFrom) / (BEATS.arrive - santaFrom))
      const x = Math.round(lerp(W + 20, 196, walk))
      const bob = walk < 1 ? Math.round(Math.sin(t * 14) * 1) : 0
      drawSanta(ctx, x, 150 + bob, mood, walk < 1, t)
    }

    // ── snow in front of everything ──
    for (const f of flakes) {
      const x = Math.round((f.x + Math.sin(snowTime * 0.6 + f.y) * f.drift + snowTime * f.drift * 0.4 + W) % W)
      const y = Math.round((f.y + snowTime * f.speed) % H)
      ctx.globalAlpha = 0.8
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(x, y, f.big ? 2 : 1, f.big ? 2 : 1)
    }
    ctx.globalAlpha = 1

    // ── and up onto the screen ──
    const scale = Math.min(canvas.width / W, canvas.height / H)
    const dw = Math.round(W * scale)
    const dh = Math.round(H * scale)
    const ox = Math.round((canvas.width - dw) / 2)
    const oy = Math.round((canvas.height - dh) / 2)

    out.imageSmoothingEnabled = false
    // Carry the sky on above the picture and the snow on below it, so
    // a tall window does not get two black bars.
    out.fillStyle = stops[0]
    out.fillRect(0, 0, canvas.width, oy + 1)
    out.fillStyle = snowTop
    out.fillRect(0, oy + dh - 1, canvas.width, canvas.height - dh - oy + 1)
    out.fillStyle = stops[0]
    out.fillRect(0, 0, ox + 1, canvas.height)
    out.fillRect(ox + dw - 1, 0, canvas.width - dw - ox + 1, canvas.height)
    out.drawImage(buffer, ox, oy, dw, dh)
  }

  /**
   * Santa himself: body, arms, head, and whatever he is holding.
   * `feet` is where he stands; everything is measured up from there.
   */
  function drawSanta(ctx, x, feet, mood, walking, t) {
    const s = 2
    const bodyH = BODY.h * s
    const bodyY = feet - bodyH
    const headY = bodyY - HEAD.h * s + 8

    // the arm on the far side, behind him
    drawSprite(ctx, ARM_DOWN, x - 6, bodyY + 10, s)

    drawSprite(ctx, BODY, x, bodyY, s)

    // the near arm: down, up with the list, or pointing at you
    if (mood === 'read') {
      drawSprite(ctx, ARM_UP, x + BODY.w * s - 2, bodyY - 4, s)
      drawSprite(ctx, SCROLL, x + BODY.w * s - 10, bodyY - 34, s)
    } else if (mood === 'point' || mood === 'wave') {
      const lift = mood === 'wave' ? Math.round(Math.sin(t * 6) * 2) : 0
      drawSprite(ctx, ARM_UP, x + BODY.w * s - 2, bodyY - 10 + lift, s)
    } else {
      drawSprite(ctx, ARM_DOWN, x + BODY.w * s - 2, bodyY + 10, s)
      drawSprite(ctx, SCROLL, x + BODY.w * s - 14, bodyY + 18, s)
    }

    // the head, tipped down while he is reading
    const tilt = mood === 'read' ? 3 : 0
    drawSprite(ctx, HEAD, x, headY + tilt, s)

    const look = mood === 'read' ? 'reading' : mood === 'wave' ? 'happy' : 'cross'
    drawRows(ctx, EYES[look], x + 6 * s, headY + tilt + 12 * s, s, '#17171c')
    drawRows(ctx, BROWS[look], x + 6 * s, headY + tilt + 10 * s, s, '#f6f7fb')

    // a cross Santa gets a frown rather than a smile
    if (mood !== 'wave' && !walking) {
      ctx.fillStyle = '#7e2017'
      ctx.fillRect(x + 7 * s, headY + tilt + 17 * s, 6 * s, s)
    }
  }

  return { draw, resize }
}
