// 15 December — the pixel scene for JESUS SIMULATOR.
//
// A 480x270 canvas scaled up with smoothing off. The things that never
// move (the sky, the mountains, the town, the sand) are painted once
// into layers when the scene starts; every frame then only draws what
// moves on top: clouds, birds, the sea, the boat, palms, the people,
// Jesus, and the effects. Weather and wine are tints laid over the top,
// which is how the whole picture can go stormy without repainting it.
//
// createScene(canvas) returns:
//   set({ disciples, crowd, done })   what to show (done = miracle keys)
//   tap(text)                         a tap: bounce, sparkle, "+N"
//   play(key)                         a miracle cutscene; a Promise
//   dispose()

const W = 480
const H = 270
const SEA_TOP = 150
const SHORE = 198
const JX = 290 // where Jesus stands
const JY = 238 // his feet
const SUN = { x: 110, y: 52 }

const rand = (a, b) => a + Math.random() * (b - a)
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (t) => t * t * (3 - 2 * t)

/** '#rrggbb' -> [r, g, b] */
function hex(c) {
  const n = parseInt(c.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const css = (a) => `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`
const mixA = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

// a little seeded random, so the painted layers look the same each time
function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

// a 4x4 ordered-dither table, for the banded pixel-art gradients
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)

/** Fill a box with a vertical gradient through `stops`, dithered in bands. */
function ditherGradient(ctx, x0, y0, w, h, stops) {
  const cols = stops.map(hex)
  const img = ctx.getImageData(x0, y0, w, h)
  const d = img.data
  for (let y = 0; y < h; y++) {
    const t = (y / (h - 1)) * (cols.length - 1)
    const i = Math.min(cols.length - 2, Math.floor(t))
    const f = t - i
    for (let x = 0; x < w; x++) {
      const c = f > BAYER[(y & 3) * 4 + (x & 3)] ? cols[i + 1] : cols[i]
      const k = (y * w + x) * 4
      d[k] = c[0]
      d[k + 1] = c[1]
      d[k + 2] = c[2]
      d[k + 3] = 255
    }
  }
  ctx.putImageData(img, x0, y0)
}

function layer() {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const x = c.getContext('2d')
  x.imageSmoothingEnabled = false
  return [c, x]
}

// ── sprites ───────────────────────────────────────────────────────
// One character per pixel; '.' is see-through. Jesus is drawn without
// arms; they are added in code so they can be raised for miracles.
const JESUS = [
  '....HHHHH....',
  '...HhhhhhH...',
  '..HhSSSSShH..',
  '..HSkSSSkSH..',
  '..HSSSsSSSH..',
  '..HBSSSSSBH..',
  '..HBBSmSBBH..',
  '...HBBBBBH...',
  '....sBBBs....',
  '...WWWWWWw...',
  '..WWWWWWWRw..',
  '..WWWWWWRRw..',
  '..WWWWWRRWw..',
  '..WWWWRRWWw..',
  '..WWWRRWWWw..',
  '..WWRRWWWWw..',
  '..WWWWWWWWw..',
  '..WWWWWWWWw..',
  '..WWWWWWWww..',
  '..WWWWWWWww..',
  '.WWWWWWWWwww.',
  '.WWWWWWWwwww.',
  '..dSd...dSd..',
  '..ddd...ddd..',
]
const JPAL = {
  H: '#4a2a12',
  h: '#7a4a22',
  S: '#e8b48a',
  s: '#c48a62',
  k: '#3a2418',
  m: '#a05a40',
  B: '#5e3618',
  W: '#f6f1e6',
  w: '#cfc6b4',
  R: '#c0392b',
  d: '#6a4424',
}

const PERSON = [
  '..ccc..',
  '.cCCCc.',
  '.cSSSc.',
  '.cSkSc.',
  '..SSS..',
  '.RRRRr.',
  'RRRRRrr',
  'SRRRRrS',
  '.RRRRr.',
  '.RRRRr.',
  '.RRRrr.',
  '.RRRrr.',
  '.d...d.',
]
const ROBES = ['#9a6a42', '#4b6e9c', '#7c8c4a', '#a8503c', '#6d5a8e', '#c09a5a', '#3f7d74', '#b0783a', '#5a7a9a']
const CLOTHS = ['#e8dcc0', '#c8a070', '#8aa0b8', '#b85a4a', '#e0c890', '#7a9a6a']

function shade(c, k) {
  return css(hex(c).map((v) => v * k))
}

function personPal(i) {
  const robe = ROBES[i % ROBES.length]
  const cloth = CLOTHS[(i * 5) % CLOTHS.length]
  return { c: shade(cloth, 0.8), C: cloth, S: '#d49a6a', k: '#3a2418', R: robe, r: shade(robe, 0.72), d: '#4a3020' }
}

function sprite(ctx, rows, x, y, pal, flip = false) {
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j]
    for (let i = 0; i < row.length; i++) {
      const ch = row[flip ? row.length - 1 - i : i]
      if (ch === '.') continue
      ctx.fillStyle = pal[ch]
      ctx.fillRect(x + i, y + j, 1, 1)
    }
  }
}

export function createScene(canvas) {
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false

  let state = { disciples: 0, crowd: 0, done: [], ended: false }
  let time = 0
  let last = performance.now()
  let raf = 0
  let bounce = 0
  let halo = 0
  let shake = 0
  const pops = []
  const parts = []
  let cine = null

  // ── the painted layers ──────────────────────────────────────────
  const [skyC, sky] = layer()
  ditherGradient(sky, 0, 0, W, SEA_TOP, ['#3f8fd6', '#5aa6e2', '#86c2ec', '#b4daf0', '#f0e2c0', '#f8d49a'])

  const nearHillY = (x) => lerp(SHORE + 2, 92, Math.sin(clamp((x - 320) / 160, 0, 1) * Math.PI / 2) ** 1.2) + Math.sin(x * 0.07) * 2

  const [farC, far] = layer()
  {
    const r = seeded(7)
    // two ranges of mountains, the far one hazy
    const ranges = [
      { base: 118, amp: 26, f: 0.012, col: '#9fb4c8', top: '#c4d4e0' },
      { base: 134, amp: 16, f: 0.021, col: '#7f9a7a', top: '#9ab48a' },
    ]
    ranges.forEach((m, mi) => {
      for (let x = 0; x < W; x++) {
        const h = m.base - Math.abs(Math.sin(x * m.f + mi * 2)) * m.amp - Math.sin(x * m.f * 3.1) * m.amp * 0.25
        far.fillStyle = m.col
        far.fillRect(x, Math.round(h), 1, SEA_TOP - Math.round(h))
        far.fillStyle = m.top
        far.fillRect(x, Math.round(h), 1, 2)
        // light on the sunny side
        if (Math.cos(x * m.f + mi * 2) > 0.3) {
          far.fillStyle = m.top
          far.fillRect(x, Math.round(h) + 2, 1, 2 + (x % 3))
        }
      }
    })
    // Capernaum: a little town of flat-roofed houses on the far shore
    for (let i = 0; i < 26; i++) {
      const x = Math.round(150 + r() * 150)
      const w = 5 + Math.round(r() * 7)
      const h = 4 + Math.round(r() * 5)
      const y = SEA_TOP - h - Math.round(r() * 6)
      far.fillStyle = r() < 0.5 ? '#e8dcc4' : '#d8c4a0'
      far.fillRect(x, y, w, h)
      far.fillStyle = '#b8a07a'
      far.fillRect(x + w - 1, y, 1, h)
      far.fillStyle = '#c8b490'
      far.fillRect(x - 1, y - 1, w + 2, 1)
      far.fillStyle = '#5a4030'
      if (w > 6) far.fillRect(x + 2, y + 2, 1, 2)
    }
    // the synagogue, a bit bigger
    far.fillStyle = '#f0e6d0'
    far.fillRect(214, SEA_TOP - 16, 18, 14)
    far.fillStyle = '#c8b490'
    far.fillRect(212, SEA_TOP - 17, 22, 2)
    far.fillStyle = '#8a6a4a'
    for (let k = 0; k < 4; k++) far.fillRect(216 + k * 4, SEA_TOP - 12, 2, 10)
    // olive trees dotted around
    for (let i = 0; i < 40; i++) {
      const x = Math.round(r() * W)
      const y = SEA_TOP - 3 - Math.round(r() * 12)
      far.fillStyle = '#5a7a4a'
      far.fillRect(x - 2, y - 2, 5, 3)
      far.fillStyle = '#7a9a5a'
      far.fillRect(x - 1, y - 3, 3, 1)
    }
  }

  const [seaC, seaL] = layer()
  ditherGradient(seaL, 0, SEA_TOP, W, SHORE - SEA_TOP + 4, ['#2f78b8', '#3a8ccc', '#4aa4d8', '#62bce0', '#86d2e6'])

  const [groundC, ground] = layer()
  {
    const r = seeded(21)
    // the near hill on the right, where the crowd sits
    for (let x = 320; x < W; x++) {
      const y = Math.round(nearHillY(x))
      ditherCol(ground, x, y, SHORE + 4 - y, ['#9cc46a', '#86b05a', '#729a4a'])
      ground.fillStyle = '#b8dc80'
      ground.fillRect(x, y, 1, 1)
    }
    // the sand
    const sand = ['#f4dca4', '#ecd096', '#e2c286', '#d6b476']
    for (let y = SHORE; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const t = (y - SHORE) / (H - SHORE)
        let i = Math.min(3, Math.floor(t * 3 + r() * 1.2))
        if (r() < 0.04) i = Math.max(0, i - 1)
        ground.fillStyle = sand[i]
        ground.fillRect(x, y, 1, 1)
      }
    }
    // wet sand along the water's edge
    for (let x = 0; x < W; x++) {
      ground.fillStyle = '#c8a874'
      ground.fillRect(x, SHORE, 1, 2 + Math.round(Math.sin(x * 0.09) + 1))
    }
    // pebbles and rocks
    for (let i = 0; i < 80; i++) {
      const x = Math.round(r() * W)
      const y = Math.round(SHORE + 6 + r() * (H - SHORE - 8))
      ground.fillStyle = r() < 0.5 ? '#b0a090' : '#9a8a78'
      ground.fillRect(x, y, 1 + Math.round(r()), 1)
    }
    for (const [x, y, w] of [[40, 252, 14], [430, 246, 18], [170, 262, 10], [372, 214, 9]]) {
      ground.fillStyle = '#8a7a6a'
      ground.fillRect(x, y, w, 6)
      ground.fillRect(x + 2, y - 2, w - 4, 2)
      ground.fillStyle = '#aa9a88'
      ground.fillRect(x + 2, y - 2, w - 6, 2)
      ground.fillRect(x + 1, y, w - 5, 2)
      ground.fillStyle = '#6a5a4a'
      ground.fillRect(x, y + 5, w, 1)
    }
    // reeds and grass tufts
    for (let i = 0; i < 30; i++) {
      const x = Math.round(r() < 0.5 ? r() * 120 : 380 + r() * 100)
      const y = Math.round(SHORE + 2 + r() * 50)
      for (let k = 0; k < 4; k++) {
        ground.fillStyle = k % 2 ? '#6a9a3a' : '#8aba4a'
        ground.fillRect(x + k - 1, y - 2 - (k % 3) * 2, 1, 3 + (k % 3) * 2)
      }
    }
    // a fishing net drying on the sand, and a beached boat
    ground.fillStyle = '#6a4a2a'
    ground.fillRect(60, 214, 44, 7)
    ground.fillRect(56, 212, 5, 4)
    ground.fillRect(103, 212, 5, 4)
    ground.fillStyle = '#8a6238'
    ground.fillRect(60, 214, 44, 2)
    ground.fillStyle = '#4a321a'
    ground.fillRect(62, 220, 40, 1)
    ground.strokeStyle = 'rgba(80,60,40,0.6)'
    for (let k = 0; k < 9; k++) {
      ground.fillStyle = 'rgba(90,70,50,0.55)'
      ground.fillRect(112 + k * 3, 222, 1, 8)
      ground.fillRect(112, 222 + (k % 4) * 2, 26, 1)
    }
  }

  function ditherCol(c, x, y, h, stops) {
    for (let j = 0; j < h; j++) {
      const t = (j / Math.max(1, h - 1)) * (stops.length - 1)
      const i = Math.min(stops.length - 2, Math.floor(t))
      c.fillStyle = t - i > BAYER[(j & 3) * 4 + (x & 3)] ? stops[i + 1] : stops[i]
      c.fillRect(x, y + j, 1, 1)
    }
  }

  // ── the things that move ────────────────────────────────────────
  const clouds = Array.from({ length: 7 }, (_, i) => ({
    x: i * 80 + rand(-20, 20),
    y: rand(14, 70),
    s: rand(0.7, 1.4),
    v: rand(2, 5),
  }))
  const birds = Array.from({ length: 5 }, () => ({ x: rand(0, W), y: rand(30, 90), v: rand(8, 14), p: rand(0, 6) }))
  const stars = Array.from({ length: 70 }, () => [rand(0, W), rand(0, 110), rand(0, 6)])

  const disciples = Array.from({ length: 12 }, (_, i) => ({
    x: rand(30, 450),
    y: rand(SHORE + 14, H - 6),
    tx: rand(30, 450),
    wait: rand(0, 3),
    pal: personPal(i + 3),
  }))

  const seats = []
  {
    const r = seeded(99)
    for (let i = 0; i < 300; i++) {
      const x = 372 + r() * 104
      const hill = nearHillY(x)
      seats.push({ x, y: hill + 4 + r() * (SEA_TOP + 34 - hill), pal: personPal(i), ph: r() * 6 })
    }
    seats.sort((a, b) => a.y - b.y)
  }

  function sparkle(x, y, n, col = '#fff6c0', spd = 40) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2)
      const s = rand(spd * 0.3, spd)
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 14, life: rand(0.5, 1.3), age: 0, col, kind: 'spark', g: 40 })
    }
  }

  // ── a frame ─────────────────────────────────────────────────────
  function draw(dt) {
    const c = cine
    const ct = c ? c.t : 0
    let storm = 0
    if (c && c.key === 'storm') storm = ct < 1.5 ? ease(ct / 1.5) : ct < 4.2 ? 1 : 1 - ease(clamp((ct - 4.2) / 1.6, 0, 1))
    let glow = 0
    if (c && c.key === 'storm' && ct > 3.4) glow = clamp(1 - Math.abs(ct - 4.6) / 1.6, 0, 1)
    if (c && c.key === 'feed') glow = clamp(Math.sin(clamp(ct / 6.5, 0, 1) * Math.PI), 0, 1) * 0.7

    // the ending: sunset, night, the star of Bethlehem. Afterwards the
    // scene stays at night under the star.
    const ending = c && c.key === 'ending'
    const after = !c && state.ended
    const dusk = ending ? clamp(ct / 3, 0, 1) : after ? 1 : 0
    const night = ending ? ease(clamp((ct - 2.5) / 3, 0, 1)) : after ? 1 : 0
    const starK = ending ? ease(clamp((ct - 5) / 2, 0, 1)) : after ? 1 : 0
    if (ending) glow = clamp(Math.min((ct - 6) / 1.5, (11.4 - ct) / 0.8), 0, 1)
    if (c && c.key === 'wine') glow = clamp(Math.sin(clamp(ct / 4, 0, 1) * Math.PI), 0, 1) * 0.4

    ctx.save()
    if (shake > 0) ctx.translate(Math.round(rand(-shake, shake)), Math.round(rand(-shake, shake)))

    // sky and sun
    ctx.drawImage(skyC, 0, 0)
    const pulse = 1 + Math.sin(time * 1.3) * 0.04
    const sy = SUN.y + ease(dusk) * 90 // the sun sets behind the mountains
    for (const [r, a] of [[46, 0.1], [32, 0.14], [22, 0.22]]) {
      ctx.fillStyle = dusk > 0 ? `rgba(255,${190 - dusk * 80},${150 - dusk * 110},${a + dusk * 0.1})` : `rgba(255,240,190,${a})`
      disc(SUN.x, sy, r * pulse)
    }
    ctx.fillStyle = dusk > 0 ? css(mixA(hex('#fff6d0'), hex('#ff9a40'), dusk)) : '#fff6d0'
    disc(SUN.x, sy, 13)
    ctx.fillStyle = dusk > 0 ? css(mixA(hex('#ffffff'), hex('#ffd080'), dusk)) : '#ffffff'
    disc(SUN.x - 3, sy - 3, 6)

    // sun rays, slowly turning
    ctx.save()
    ctx.globalAlpha = 0.07 * (1 - storm)
    ctx.fillStyle = '#fff4c0'
    for (let k = 0; k < 9; k++) {
      const a = time * 0.04 + (k * Math.PI * 2) / 9
      ctx.beginPath()
      ctx.moveTo(SUN.x, SUN.y)
      ctx.lineTo(SUN.x + Math.cos(a - 0.06) * 400, SUN.y + Math.sin(a - 0.06) * 400)
      ctx.lineTo(SUN.x + Math.cos(a + 0.06) * 400, SUN.y + Math.sin(a + 0.06) * 400)
      ctx.fill()
    }
    ctx.restore()

    // clouds (two passes: shadow underneath, then body, then highlight)
    for (const cl of clouds) {
      cl.x += dt * (cl.v + storm * 40)
      if (cl.x > W + 60) cl.x = -70
      cloud(cl.x, cl.y, cl.s)
    }

    // birds
    if (storm < 0.3) {
      ctx.fillStyle = '#3a3a4a'
      for (const b of birds) {
        b.x += dt * b.v
        if (b.x > W + 10) {
          b.x = -10
          b.y = rand(30, 90)
        }
        const up = Math.sin(time * 9 + b.p) > 0
        const bx = Math.round(b.x)
        const by = Math.round(b.y + Math.sin(time + b.p) * 2)
        ctx.fillRect(bx, by, 1, 1)
        ctx.fillRect(bx - 1, by + (up ? -1 : 1), 1, 1)
        ctx.fillRect(bx + 1, by + (up ? -1 : 1), 1, 1)
        ctx.fillRect(bx - 2, by + (up ? -2 : 1), 1, 1)
        ctx.fillRect(bx + 2, by + (up ? -2 : 1), 1, 1)
      }
    }

    // mountains and the town
    ctx.drawImage(farC, 0, 0)

    // the sea
    ctx.drawImage(seaC, 0, 0)
    // the sun's glitter on the water
    for (let y = SEA_TOP + 2; y < SHORE; y += 2) {
      const spread = 6 + (y - SEA_TOP) * 0.5
      for (let k = 0; k < 3; k++) {
        const x = SUN.x + Math.sin(time * 2.3 + y * 1.7 + k * 2) * spread
        if (Math.sin(time * 6 + y + k * 3) > 0.2) {
          ctx.fillStyle = k ? 'rgba(255,250,220,0.8)' : '#ffffff'
          ctx.fillRect(Math.round(x), y, 2 + k, 1)
        }
      }
    }
    // wave lines, bigger in the storm
    const amp = 0.6 + storm * 4
    for (let r = 0; r < 8; r++) {
      const y = SEA_TOP + 4 + r * 6
      ctx.fillStyle = r < 3 ? 'rgba(200,235,255,0.55)' : 'rgba(230,248,255,0.8)'
      for (let x = (r * 17) % 30; x < W; x += 30) {
        const yy = y + Math.sin(time * (1.2 + storm * 3) + x * 0.08 + r) * amp
        ctx.fillRect(Math.round(x + Math.sin(time * 0.7 + r) * 6), Math.round(yy), 4 + r + storm * 6, 1)
      }
    }
    // a fishing boat out on the water
    boat(160 + Math.sin(time * 0.15) * 30, SEA_TOP + 18, storm)

    // the wine blush on the sea
    const wine = seaWine()
    if (wine > 0) {
      ctx.fillStyle = `rgba(150,20,70,${wine})`
      ctx.fillRect(0, SEA_TOP, W, SHORE - SEA_TOP + 2)
    }

    // the sand, the hill, the crowd
    ctx.drawImage(groundC, 0, 0)
    // foam where the water meets the sand
    for (let x = 0; x < W; x += 2) {
      const lap = Math.sin(time * 1.4 + x * 0.03) * 2 + Math.sin(time * 0.9 + x * 0.11)
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.fillRect(x, Math.round(SHORE - 1 + lap), 2, 1)
      if ((x + Math.round(time * 6)) % 10 < 3) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)'
        ctx.fillRect(x, Math.round(SHORE + 1 + lap), 2, 1)
      }
    }

    const feeding = c && c.key === 'feed'
    const crowd = Math.min(seats.length, Math.round(state.crowd + (feeding ? (seats.length - state.crowd) * clamp(ct / 4, 0, 1) : 0)))
    for (let i = 0; i < crowd; i++) {
      const s = seats[i]
      const cheer = (feeding && ct > 4) || (c && c.key !== 'feed' && ct > 4) ? Math.max(0, Math.sin(time * 10 + s.ph)) * 2 : 0
      sprite(ctx, PERSON, Math.round(s.x), Math.round(s.y - cheer), s.pal)
    }

    // palms
    palm(36, SHORE + 30, storm, 46)
    palm(452, SHORE + 40, storm, 54)
    palm(132, SHORE + 8, storm, 34)

    // the wine jars
    const jars = state.done.includes('wine') || (c && c.key === 'wine')
    if (jars) {
      const wt = c && c.key === 'wine' ? clamp((ct - 1.2) / 1.8, 0, 1) : 1
      for (let i = 0; i < 3; i++) jar(232 + i * 13, JY - 13, wt)
    }

    // disciples, and Jesus, drawn back to front
    const people = []
    const shown = Math.min(12, state.disciples)
    for (let i = 0; i < shown; i++) {
      const d = disciples[i]
      d.wait -= dt
      if (!c && d.wait <= 0) {
        const dx = d.tx - d.x
        d.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 14)
        if (Math.abs(dx) < 0.5) {
          d.tx = rand(30, 450)
          d.wait = rand(1, 4)
        }
      }
      // during miracles they gather in a ring round him
      const a = (i / 12) * Math.PI
      const gx = JX + Math.cos(a) * 44
      const gy = JY + 6 - Math.sin(a) * 14 + (i % 2) * 6
      const k = c ? ease(clamp(ct, 0, 1)) : 0
      const x = lerp(d.x, gx, k)
      const y = lerp(d.y, gy, k)
      const walking = !c && d.wait <= 0
      people.push({ y, draw: () => person(x, y, d.pal, walking ? Math.abs(Math.sin(time * 9 + i)) : 0, c ? x > JX : d.tx < d.x) })
    }

    let jx = JX
    let jy = JY
    let arms = 0 // 0 down, 1 raised
    if (c && c.key === 'walk') {
      const k = ct < 3 ? ease(ct / 3) : ct < 4.4 ? 1 : 1 - ease(clamp((ct - 4.4) / 3, 0, 1))
      jx = lerp(JX, 150, k)
      jy = lerp(JY, SEA_TOP + 30, k)
      if (ct > 2.8 && ct < 4.6) arms = 1
    }
    if (c && c.key === 'wine' && ct > 0.6 && ct < 3.4) arms = 1
    if (c && c.key === 'storm' && ct > 3.4 && ct < 5.6) arms = 1
    if (c && c.key === 'feed' && ct > 0.4 && ct < 5.8) arms = 1
    if (ending) {
      // he rises a little into the light, then comes back down
      const lift = ct < 7 ? 0 : ct < 10 ? ease((ct - 7) / 3) : ct < 13 ? 1 : 1 - ease(clamp((ct - 13) / 2.5, 0, 1))
      jy = JY - lift * 34
      if (ct > 6 && ct < 13.5) arms = 1
      if (ct > 7 && ct < 13 && Math.random() < 0.5) sparkle(jx + rand(-10, 10), jy - rand(0, 24), 1, '#fff2b0', 18)
    }
    people.push({ y: jy, draw: () => drawJesus(jx, jy, arms, glow) })
    people.sort((a, b) => a.y - b.y)
    for (const p of people) p.draw()

    // the storm: dark tint, stars, rain
    if (storm > 0.01) {
      ctx.fillStyle = `rgba(14,18,38,${storm * 0.62})`
      ctx.fillRect(0, 0, W, H)
      ctx.globalAlpha = storm
      for (const s of stars) {
        if (Math.sin(time * 2 + s[2]) > 0) {
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(s[0] | 0, s[1] | 0, 1, 1)
        }
      }
      ctx.fillStyle = 'rgba(40,44,60,0.9)'
      for (let i = 0; i < 11; i++) puff(i * 48 - 10 + Math.sin(time * 0.8 + i) * 8, 10 + (i % 3) * 10, 40, 14)
      ctx.globalAlpha = 1
      ctx.strokeStyle = `rgba(170,190,230,${storm * 0.75})`
      ctx.beginPath()
      for (let i = 0; i < 220 * storm; i++) {
        const x = ((i * 37 + time * 360) % (W + 60)) - 30
        const y = (i * 53 + time * 520) % H
        ctx.moveTo(x, y)
        ctx.lineTo(x - 4, y + 9)
      }
      ctx.stroke()
      if (ct < 3.4 && Math.random() < 0.035) {
        c.flash = 1
        c.bolt = { x: rand(40, 440), life: 0.25 }
        shake = 3
      }
    }
    if (c && c.bolt && c.bolt.life > 0) {
      c.bolt.life -= dt
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.beginPath()
      let x = c.bolt.x
      ctx.moveTo(x, 0)
      const r = seeded(Math.floor(c.bolt.x))
      for (let y = 0; y < SEA_TOP + 10; y += 10) {
        x += (r() - 0.5) * 20
        ctx.lineTo(x, y)
      }
      ctx.stroke()
      ctx.lineWidth = 1
    }

    // dusk and night
    if (dusk > 0) {
      ctx.fillStyle = `rgba(255,110,40,${dusk * (1 - night) * 0.28})`
      ctx.fillRect(0, 0, W, H)
    }
    if (night > 0) {
      ctx.fillStyle = `rgba(10,14,44,${night * 0.62})`
      ctx.fillRect(0, 0, W, H)
      ctx.globalAlpha = night
      for (const s of stars) {
        const tw = Math.sin(time * 2.2 + s[2] * 3)
        if (tw > -0.4) {
          ctx.fillStyle = tw > 0.7 ? '#ffffff' : '#c8d4ff'
          ctx.fillRect(s[0] | 0, s[1] | 0, 1, 1)
        }
      }
      // lanterns in the crowd
      const lit = Math.min(seats.length, Math.round(state.crowd))
      for (let i = 0; i < lit; i += 3) {
        const st = seats[i]
        const fl = 0.7 + Math.sin(time * 7 + st.ph * 5) * 0.3
        ctx.fillStyle = `rgba(255,190,80,${0.25 * fl})`
        disc(st.x + 6, st.y - 6, 4)
        ctx.fillStyle = `rgba(255,230,150,${fl})`
        ctx.fillRect(Math.round(st.x + 5), Math.round(st.y - 7), 2, 2)
      }
      // a fire on the beach
      const fx = 200
      const fy = 246
      ctx.fillStyle = 'rgba(255,150,50,0.18)'
      disc(fx, fy - 4, 26 + Math.sin(time * 9) * 2)
      for (let k = 0; k < 6; k++) {
        ctx.fillStyle = k % 2 ? '#ffcc40' : '#ff6a20'
        const h = 4 + Math.abs(Math.sin(time * 11 + k * 2)) * 6
        ctx.fillRect(fx - 5 + k * 2, Math.round(fy - h), 2, Math.round(h))
      }
      ctx.fillStyle = '#5a3a1a'
      ctx.fillRect(fx - 7, fy, 14, 2)
      ctx.globalAlpha = 1
    }
    // the star of Bethlehem
    if (starK > 0) {
      const sx = 236
      const syy = lerp(-10, 34, starK)
      const tw = 1 + Math.sin(time * 3) * 0.08
      ctx.fillStyle = `rgba(255,240,190,${0.12 * starK})`
      disc(sx, syy, 34 * tw)
      ctx.fillStyle = `rgba(255,240,190,${0.22 * starK})`
      disc(sx, syy, 18 * tw)
      ctx.fillStyle = `rgba(255,255,240,${starK})`
      const L = 30 * tw
      ctx.fillRect(sx - 1, Math.round(syy - L), 3, Math.round(L * 2.6))
      ctx.fillRect(Math.round(sx - L * 0.8), syy - 1, Math.round(L * 1.6), 3)
      for (const d of [-1, 1]) {
        for (let k = 0; k < 10; k++) {
          ctx.fillRect(Math.round(sx + d * k), Math.round(syy - k), 1, 1)
          ctx.fillRect(Math.round(sx + d * k), Math.round(syy + k), 1, 1)
        }
      }
      ctx.fillStyle = '#ffffff'
      disc(sx + 0.5, syy + 0.5, 4)
    }

    // a beam of gold from heaven
    if (glow > 0) {
      const g = ctx.createLinearGradient(0, 0, 0, JY)
      g.addColorStop(0, `rgba(255,236,150,${glow * 0.85})`)
      g.addColorStop(1, 'rgba(255,236,150,0)')
      ctx.fillStyle = g
      // in the ending it pours down from the star
      const top = ending ? 236 : jx
      const ty0 = ending ? 34 : 0
      ctx.beginPath()
      ctx.moveTo(top - (ending ? 8 : 40), ty0)
      ctx.lineTo(top + (ending ? 8 : 44), ty0)
      ctx.lineTo(jx + 16, jy)
      ctx.lineTo(jx - 12, jy)
      ctx.fill()
      if (Math.random() < glow) {
        parts.push({ x: jx + rand(-30, 30), y: rand(0, jy - 30), vx: 0, vy: rand(10, 30), g: 0, life: rand(0.6, 1.2), age: 0, col: '#fff2b0', kind: 'spark' })
      }
    }

    // particles
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]
      p.age += dt
      if (p.age > p.life) {
        parts.splice(i, 1)
        continue
      }
      p.vy += p.g * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      const px = Math.round(p.x)
      const py = Math.round(p.y)
      if (p.kind === 'spark') {
        ctx.globalAlpha = 1 - p.age / p.life
        ctx.fillStyle = p.col
        ctx.fillRect(px, py, 1, 1)
        if (p.age < p.life * 0.4) {
          ctx.fillRect(px - 1, py, 3, 1)
          ctx.fillRect(px, py - 1, 1, 3)
        }
        ctx.globalAlpha = 1
      } else if (p.kind === 'bread') {
        ctx.fillStyle = '#a86a2a'
        ctx.fillRect(px, py, 6, 3)
        ctx.fillStyle = '#d8a058'
        ctx.fillRect(px + 1, py, 4, 2)
        ctx.fillStyle = '#f0c888'
        ctx.fillRect(px + 2, py, 2, 1)
      } else if (p.kind === 'fish') {
        ctx.fillStyle = '#8aa4b8'
        ctx.fillRect(px, py, 6, 3)
        ctx.fillStyle = '#c4d8e4'
        ctx.fillRect(px + 1, py, 4, 1)
        ctx.fillStyle = '#6a8498'
        ctx.fillRect(px + 6, py - 1, 1, 5)
        ctx.fillStyle = '#1a1a1a'
        ctx.fillRect(px + 1, py + 1, 1, 1)
      }
    }

    // "+N"
    ctx.font = 'bold 10px monospace'
    ctx.textAlign = 'center'
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i]
      p.age += dt
      if (p.age > 1) {
        pops.splice(i, 1)
        continue
      }
      const y = Math.round(p.y - p.age * 26)
      ctx.globalAlpha = 1 - p.age * p.age
      ctx.fillStyle = '#2a1a0c'
      for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.fillText(p.text, p.x + ox, y + oy)
      ctx.fillStyle = '#ffe066'
      ctx.fillText(p.text, p.x, y)
      ctx.globalAlpha = 1
    }

    // warm light and a soft vignette
    const vg = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.35, W / 2, H * 0.55, W * 0.62)
    vg.addColorStop(0, 'rgba(0,0,0,0)')
    vg.addColorStop(1, 'rgba(30,14,0,0.38)')
    ctx.fillStyle = vg
    ctx.fillRect(0, 0, W, H)

    if (ending && ct > 12) {
      const a = clamp((ct - 12) / 1, 0, 1) * clamp((LENGTH.ending - ct) / 1, 0, 1)
      ctx.globalAlpha = a
      ctx.fillStyle = 'rgba(8,8,24,0.45)'
      ctx.fillRect(0, 60, W, 120)
      ctx.textAlign = 'center'
      ctx.font = 'bold 26px "Arial Black", Arial, sans-serif'
      outlined('MERRY CHRISTMAS', W / 2, 96, '#ffd84a')
      ctx.font = 'bold 11px Arial, sans-serif'
      const lines = c.lines || []
      lines.forEach((l, i) => {
        const la = clamp((ct - 13.2 - i * 0.6) / 0.5, 0, 1)
        ctx.globalAlpha = a * la
        outlined(l, W / 2, 118 + i * 13, '#ffffff')
      })
      ctx.globalAlpha = a * clamp((ct - 13.4 - lines.length * 0.6) / 0.6, 0, 1)
      ctx.font = 'bold 9px Arial, sans-serif'
      outlined('— THE END —', W / 2, 124 + lines.length * 13, '#ffd84a')
      ctx.globalAlpha = 1
    }

    if (c && c.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${c.flash * 0.75})`
      ctx.fillRect(0, 0, W, H)
      c.flash = Math.max(0, c.flash - dt * 4)
    }
    ctx.restore()
  }

  // ── pieces ──────────────────────────────────────────────────────
  function outlined(text, x, y, col) {
    ctx.fillStyle = '#2a1a0c'
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [2, 2]]) ctx.fillText(text, x + ox, y + oy)
    ctx.fillStyle = col
    ctx.fillText(text, x, y)
  }
  function disc(x, y, r) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  function puff(x, y, w, h) {
    ctx.beginPath()
    ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  function cloud(x, y, s) {
    const lobes = [[0, 0, 22], [-16, 4, 14], [16, 4, 15], [-6, -6, 13], [8, -5, 12], [26, 7, 9], [-26, 7, 8]]
    ctx.fillStyle = 'rgba(180,200,225,0.9)'
    for (const [dx, dy, r] of lobes) puff(x + dx * s, y + dy * s + 3, r * 2 * s, r * 1.1 * s)
    ctx.fillStyle = '#ffffff'
    for (const [dx, dy, r] of lobes) puff(x + dx * s, y + dy * s, r * 2 * s, r * 1.05 * s)
    ctx.fillStyle = 'rgba(255,246,220,0.9)'
    for (const [dx, dy, r] of lobes.slice(0, 5)) puff(x + dx * s - 2, y + dy * s - 3 * s, r * 1.2 * s, r * 0.5 * s)
  }
  function boat(x, y, storm) {
    const bob = Math.sin(time * (1.6 + storm * 4)) * (1 + storm * 3)
    const tilt = Math.sin(time * (1.2 + storm * 3)) * storm * 3
    const bx = Math.round(x)
    const by = Math.round(y + bob)
    ctx.fillStyle = '#5a3a1a'
    ctx.fillRect(bx, by, 26, 4)
    ctx.fillRect(bx + 2, by + 4, 22, 2)
    ctx.fillStyle = '#8a5a2a'
    ctx.fillRect(bx, by, 26, 1)
    ctx.fillStyle = '#4a2a10'
    ctx.fillRect(bx + 12, by - 22, 1, 22)
    ctx.fillStyle = '#f4ecd8'
    ctx.beginPath()
    ctx.moveTo(bx + 13, by - 21)
    ctx.lineTo(bx + 24 + tilt, by - 4)
    ctx.lineTo(bx + 13, by - 4)
    ctx.fill()
    ctx.fillStyle = '#d8ccb4'
    ctx.beginPath()
    ctx.moveTo(bx + 12, by - 18)
    ctx.lineTo(bx + 4 + tilt, by - 4)
    ctx.lineTo(bx + 12, by - 4)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.fillRect(bx - 2, by + 6, 30, 1)
  }
  function palm(x, y, storm, height) {
    const sway = Math.sin(time * (0.9 + storm * 4) + x) * (1.2 + storm * 5)
    const pts = []
    for (let i = 0; i < height; i++) {
      const bend = Math.sin((i / height) * 1.6) * 7 + (sway * i * i) / (height * height)
      pts.push([x + bend, y - i])
    }
    ctx.fillStyle = 'rgba(60,40,10,0.25)'
    puff(x + 4, y + 1, 20, 4)
    for (let i = 0; i < pts.length; i++) {
      const [px, py] = pts[i]
      ctx.fillStyle = i % 4 < 2 ? '#8a5a2a' : '#6e4420'
      ctx.fillRect(Math.round(px), Math.round(py), 4, 1)
      ctx.fillStyle = '#a87440'
      ctx.fillRect(Math.round(px), Math.round(py), 1, 1)
    }
    const [tx, ty] = pts[pts.length - 1]
    for (let a = 0; a < 8; a++) {
      const ang = -Math.PI / 2 + (a - 3.5) * 0.46 + sway * 0.04
      const len = 18 + (a % 2) * 4
      for (let r = 0; r < len; r++) {
        const fx = tx + 2 + Math.cos(ang) * r
        const fy = ty + Math.sin(ang) * r * 0.55 + (r * r) / 28
        ctx.fillStyle = r < len * 0.5 ? '#3f8a3a' : '#2f6e2c'
        ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2)
        if (r % 3 === 0) {
          ctx.fillStyle = '#5aa84a'
          ctx.fillRect(Math.round(fx), Math.round(fy) + 2, 1, 2)
        }
      }
    }
    ctx.fillStyle = '#6a4a1a'
    ctx.fillRect(Math.round(tx), Math.round(ty) + 1, 3, 3)
    ctx.fillRect(Math.round(tx) + 3, Math.round(ty) + 2, 2, 2)
  }
  function jar(x, y, wineT) {
    ctx.fillStyle = 'rgba(60,40,10,0.3)'
    ctx.fillRect(x - 1, y + 12, 11, 2)
    ctx.fillStyle = '#a8622e'
    ctx.fillRect(x, y + 2, 9, 10)
    ctx.fillRect(x + 1, y + 1, 7, 1)
    ctx.fillStyle = '#c47a3e'
    ctx.fillRect(x + 1, y + 2, 2, 9)
    ctx.fillStyle = '#7a4420'
    ctx.fillRect(x + 7, y + 2, 2, 10)
    ctx.fillRect(x + 2, y, 5, 1)
    ctx.fillStyle = css(mixA(hex('#7fd0f0'), hex('#8e1b3a'), wineT))
    ctx.fillRect(x + 2, y + 1, 5, 1)
  }
  function person(x, y, pal, step, flip) {
    const px = Math.round(x - 3)
    const py = Math.round(y - 13 - step)
    ctx.fillStyle = 'rgba(60,40,10,0.3)'
    ctx.fillRect(px, Math.round(y), 7, 1)
    sprite(ctx, PERSON, px, py, pal, flip)
  }
  function drawJesus(x, y, arms, glow) {
    const by = Math.round(Math.abs(Math.sin(bounce * Math.PI)) * -5)
    const px = Math.round(x - 6)
    const py = Math.round(y - 24 + by)
    // shadow (or ripples, on the water)
    if (y < SHORE - 2) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'
      for (let r = 0; r < 3; r++) {
        const rr = ((time * 9 + r * 5) % 15) + 2
        ctx.globalAlpha = 1 - rr / 17
        ctx.beginPath()
        ctx.ellipse(x, y, rr, rr * 0.3, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    } else {
      ctx.fillStyle = 'rgba(60,40,10,0.35)'
      puff(x, y + 1, 16, 3)
    }
    // the glow behind him
    const hp = 1 + halo * 0.5 + glow * 0.6
    ctx.fillStyle = `rgba(255,230,130,${0.18 + halo * 0.3 + glow * 0.2})`
    disc(x, py + 5, 11 * hp)
    ctx.fillStyle = `rgba(255,240,180,${0.15 + halo * 0.3})`
    disc(x, py + 5, 7 * hp)
    sprite(ctx, JESUS, px, py, JPAL)
    // arms: sleeves and hands
    for (const side of [-1, 1]) {
      const sx = side < 0 ? px + 1 : px + 11
      if (arms) {
        for (let k = 0; k < 9; k++) {
          ctx.fillStyle = k < 6 ? (side < 0 ? '#f6f1e6' : '#cfc6b4') : '#e8b48a'
          ctx.fillRect(sx + side * Math.round(k * 0.6), py + 10 - k, 2, 1)
        }
      } else {
        for (let k = 0; k < 9; k++) {
          ctx.fillStyle = k < 7 ? (side < 0 ? '#f6f1e6' : '#cfc6b4') : '#e8b48a'
          ctx.fillRect(sx + (k > 2 ? side : 0), py + 10 + k, 1, 1)
        }
      }
    }
    // the halo ring
    ctx.strokeStyle = '#ffd84a'
    ctx.beginPath()
    ctx.ellipse(x + 0.5, py - 1, 6, 2, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,220,0.8)'
    ctx.beginPath()
    ctx.ellipse(x + 0.5, py - 1.5, 4, 1, 0, Math.PI, Math.PI * 2)
    ctx.stroke()
  }

  function seaWine() {
    if (cine && cine.key === 'wine') return clamp((cine.t - 1.2) / 1.8, 0, 1) * 0.38
    return state.done.includes('wine') ? 0.1 : 0
  }

  // ── cutscenes ───────────────────────────────────────────────────
  const LENGTH = { wine: 4.4, walk: 8, storm: 6.6, feed: 7.6, ending: 21 }
  function runCine(dt) {
    const c = cine
    c.t += dt
    const t = c.t
    if (c.key === 'wine' && t > 1.2 && t < 3.2 && Math.random() < 0.7) sparkle(rand(232, 270), JY - 12, 2, '#ff8fb0', 24)
    if (c.key === 'walk' && t > 2.8 && t < 4.6 && Math.random() < 0.6) sparkle(150, SEA_TOP + 14, 2)
    if (c.key === 'storm' && t > 4.2 && !c.burst) {
      c.burst = true
      c.flash = 0.8
      shake = 4
      sparkle(JX, JY - 26, 90, '#ffe27a', 90)
    }
    if (c.key === 'feed' && t > 0.8 && t < 5.8) {
      for (let i = 0; i < 4; i++) {
        parts.push({ x: rand(300, 480), y: -6, vx: rand(-8, 8), vy: rand(30, 50), g: 24, life: 4, age: 0, kind: Math.random() < 0.5 ? 'bread' : 'fish' })
      }
    }
    if (c.key === 'ending' && t > 11.2 && !c.boom) {
      c.boom = true
      c.flash = 1
      sparkle(JX, JY - 50, 120, '#fff2b0', 110)
    }
    if (t >= LENGTH[c.key]) {
      cine = null
      c.resolve()
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    time += dt
    bounce = Math.max(0, bounce - dt * 5)
    halo = Math.max(0, halo - dt * 2)
    shake = Math.max(0, shake - dt * 12)
    if (cine) runCine(dt)
    draw(dt)
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)

  return {
    set(s) {
      state = { ...state, ...s }
    },
    tap(text) {
      bounce = 1
      halo = 1
      sparkle(JX + rand(-8, 8), JY - 26, 8)
      pops.push({ text, x: JX + rand(-18, 18), y: JY - 34, age: 0 })
    },
    play(key, lines) {
      return new Promise((resolve) => {
        cine = { key, t: 0, flash: key === 'storm' || key === 'ending' ? 0 : 0.5, lines, resolve }
      })
    },
    dispose() {
      cancelAnimationFrame(raf)
    },
  }
}
