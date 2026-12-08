// Day 8 pixel art: buildings, portraits, the prize egg and a hamster.
// Everything sits on an integer grid and renders as crisp SVG rects.

const O = '#2b1d2a' // outline (warm near-black)
const SNOW = '#f6f3ec'
const SNOW_S = '#c9d4e3'
const GLOW = '#ffd56a'
const GLOW_L = '#fff0b3'
const GLOW_D = '#f0b04a'
const DARK = '#1c2240'
const DARK_L = '#2c3560'
const TRIM = '#eef0f2'
const YEL = '#f2c230'

// ---------------------------------------------------------------- helpers

// Turns string grids into rects, merging horizontal runs. '.' = transparent.
function pushRuns(out, rows, palette, ox = 0, oy = 0) {
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      let e = x + 1
      while (e < row.length && row[e] === ch) e++
      if (ch !== '.') {
        out.push(
          <rect key={out.length} x={ox + x} y={oy + y} width={e - x} height={1} fill={palette[ch] || '#ff00ff'} />,
        )
      }
      x = e
    }
  })
}

function Pix({ w, h, label, children }) {
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      style={{ display: 'block' }}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={label}
    >
      {children}
    </svg>
  )
}

// Tiny drawing context: R = rect, S = sprite grid ('o' is always the outline).
function canvas() {
  const els = []
  const R = (x, y, w, h, c) => {
    if (w > 0 && h > 0) els.push(<rect key={els.length} x={x} y={y} width={w} height={h} fill={c} />)
  }
  const S = (rows, palette, ox, oy) => pushRuns(els, rows, { o: O, ...palette }, ox, oy)
  return { els, R, S }
}

// Odd w/h keep the mullion cross centred.
function windowAt(c, x, y, w, h, out, { frame = O, sill = '#e9dcc4', cross = true } = {}) {
  const { R } = c
  R(x, y, w, h, O)
  R(x + 1, y + 1, w - 2, h - 2, out ? DARK : GLOW)
  R(x + 1, y + 1, w - 2, 1, out ? DARK_L : GLOW_L)
  if (!out) R(x + 1, y + h - 2, w - 2, 1, GLOW_D)
  R(x + 2, y + 2, 1, 1, out ? DARK_L : '#ffffff')
  if (cross) {
    R(x + Math.floor(w / 2), y + 1, 1, h - 2, frame)
    R(x + 1, y + Math.floor(h / 2), w - 2, 1, frame)
  }
  if (sill) R(x - 1, y + h, w + 2, 1, sill)
}

// Snow on a ledge whose top outline is at y+3. Drips hang over the ledge.
function snowCap(c, x, y, w, drips = []) {
  const { R } = c
  R(x + 1, y, w - 2, 1, O)
  R(x, y + 1, w, 2, O)
  R(x + 1, y + 1, w - 2, 1, SNOW)
  R(x + 1, y + 2, w - 2, 1, SNOW_S)
  R(x + 2, y + 2, w - 4, 1, SNOW)
  drips.forEach((dx, i) => {
    R(x + dx, y + 3, 1, 1, SNOW)
    if (i % 2 === 0) R(x + dx, y + 4, 1, 1, SNOW_S)
  })
}

const PUFFS = {
  s: [[1, 2], [0, 4], [1, 2]],
  m: [[1, 4], [0, 6], [0, 6], [1, 4]],
  l: [[2, 4], [1, 6], [0, 8], [0, 8], [1, 6]],
}
function puff(c, x, y, size, light, shade) {
  const rows = PUFFS[size]
  rows.forEach(([dx, w], i) => c.R(x + dx, y + i, w, 1, i === rows.length - 1 ? shade : light))
  c.R(x + rows[1][0] + 1, y + 1, 1, 1, '#ffffff')
}

const FONT = {
  L: ['x..', 'x..', 'x..', 'x..', 'xxx'],
  A: ['.x.', 'x.x', 'xxx', 'x.x', 'x.x'],
  B: ['xx.', 'x.x', 'xx.', 'x.x', 'xx.'],
  D: ['xx.', 'x.x', 'x.x', 'x.x', 'xx.'],
  V: ['x.x', 'x.x', 'x.x', 'x.x', '.x.'],
  E: ['xxx', 'x..', 'xx.', 'x..', 'xxx'],
}
function text(c, str, x, y, color) {
  ;[...str].forEach((ch, i) => c.S(FONT[ch], { x: color }, x + i * 4, y))
}

// ---------------------------------------------------------------- small sprites

export const GRIDS = {}

GRIDS.croissant = [
  '.......oooooooooo.......',
  '.....ooclCllllClcoo.....',
  '...occCclCllllClcCcco...',
  '..occcCclCllllClcCccco..',
  '.occccCccCcllcCccCcccco.',
  'odddddCddCddddCddCdddddo',
  'oddCddooooooooooooddCddo',
  '.odCdo............odCdo.',
  '..oddo............oddo..',
  '...oo..............oo...',
]
const CROISSANT_PAL = { c: '#e3a24a', C: '#a8652a', l: '#f8d58a', d: '#c98337' }

GRIDS.wreath = ['..ggg..', '.gGgRg.', 'gg...Gg', 'gR...gg', 'gg...Rg', '.gGrGg.', '..r.r..']
const WREATH_PAL = { g: '#3f8a4a', G: '#2c6a3a', R: '#e2463c', r: '#d23c3c' }

GRIDS.loaf = ['.oooo.', 'oclclo', 'occcco', '.oooo.']
GRIDS.boule = ['.oooo.', 'occlco', 'oclcco', 'occcco', '.oooo.']
const BREAD_PAL = { c: '#d8963f', l: '#f6cf86' }

GRIDS.erlen = ['.ooo.', '.oao.', 'oaaao', 'olllo', 'olLlo', 'ooooo']
GRIDS.round = ['.ooo.', '.oao.', 'oaaao', 'olllo', 'olLlo', '.ooo.']
GRIDS.tube = ['oao', 'oao', 'oao', 'olo', 'olo', 'olo', '.o.']
const GLASS = '#dff5f2'

GRIDS.hazard = ['...o...', '..oyo..', '..ooo..', '.oyoyo.', '.oyyyo.', 'oyyoyyo', 'ooooooo']

GRIDS.horseshoe = ['oo..oo', 'ho..oh', 'ho..oh', 'hhoohh', '.hhhh.']

GRIDS.hay = [
  '.ooooooooo.',
  'oyytyyytyyo',
  'oyYtyYytYyo',
  'oyytyyytyyo',
  'oYytyyYtyYo',
  'oyytyyytyyo',
  'oyYtYyytyyo',
  'oYYtYYYtYYo',
  'ooooooooooo',
]
const HAY_PAL = { y: '#e6c25c', Y: '#c49a3c', t: '#8a5a3a' }

GRIDS.bolt = ['...ooo', '..ooo.', '.ooo..', 'oooooo', '..ooo.', '.ooo..', '.oo...', 'oo....']

// ---------------------------------------------------------------- buildings

function drawBakery(c, out) {
  const { R, S } = c
  const WALL = '#b9473f'
  const WALL_D = '#9a3934'
  const WALL_L = '#cc5c50'

  // little chimney with warm smoke
  R(5, 9, 6, 8, O)
  R(6, 10, 4, 7, '#8a4a40')
  R(6, 12, 4, 1, '#743c34')
  R(4, 7, 8, 3, O)
  R(5, 8, 6, 1, '#a35a4e')
  R(5, 6, 6, 1, SNOW)
  puff(c, 2, 2, 'm', '#efe6dc', '#cbbfb4')
  puff(c, 0, 0, 's', '#efe6dc', '#cbbfb4')

  // croissant sign on posts
  R(19, 11, 3, 6, O)
  R(20, 11, 1, 6, '#7a4a2e')
  R(26, 11, 3, 6, O)
  R(27, 11, 1, 6, '#7a4a2e')
  S(GRIDS.croissant, CROISSANT_PAL, 12, 4)
  R(20, 3, 8, 1, SNOW)
  R(21, 2, 6, 1, O)

  // wall
  R(3, 23, 42, 41, O)
  R(4, 23, 40, 41, WALL)
  R(40, 23, 4, 41, WALL_D)
  ;[[6, 24], [13, 31], [37, 25], [24, 35], [8, 36], [41, 33], [20, 25], [31, 34]].forEach(([x, y]) =>
    R(x, y, 2, 1, WALL_D),
  )
  ;[[10, 24], [27, 24], [16, 35], [35, 36]].forEach(([x, y]) => R(x, y, 2, 1, WALL_L))

  // cornice + snow
  R(1, 19, 46, 4, O)
  R(2, 20, 44, 2, '#6e3a2c')
  R(2, 21, 44, 1, '#552b21')
  snowCap(c, 1, 16, 46, [4, 11, 12, 20, 27, 34, 41])

  // upper windows + wreath
  windowAt(c, 7, 26, 11, 9, out)
  windowAt(c, 30, 26, 11, 9, out)
  S(GRIDS.wreath, WREATH_PAL, 21, 27)

  // striped awning
  R(2, 37, 44, 1, O)
  R(2, 38, 1, 5, O)
  R(45, 38, 1, 5, O)
  for (let i = 0, sx = 3; sx < 45; i++, sx += 3) {
    const red = i % 2 === 0
    const col = red ? '#e0675b' : '#f3e6cc'
    const sh = red ? '#b84a42' : '#d6c4a4'
    R(sx, 38, 3, 4, col)
    R(sx, 42, 3, 1, sh)
    R(sx, 43, 2, 1, sh)
    R(sx + 2, 43, 1, 1, O)
    R(sx, 44, 2, 1, O)
  }
  R(3, 38, 42, 1, 'rgba(255,255,255,0.25)')

  // display window with bread
  windowAt(c, 5, 46, 23, 13, out, { cross: false, sill: null })
  R(6, 55, 21, 1, '#7a4a2e')
  R(6, 56, 21, 1, '#5a3424')
  S(GRIDS.loaf, BREAD_PAL, 7, 51)
  S(GRIDS.boule, BREAD_PAL, 14, 50)
  S(GRIDS.loaf, BREAD_PAL, 21, 51)
  R(24, 48, 1, 1, out ? DARK_L : GLOW_L)
  R(23, 49, 1, 1, out ? DARK_L : GLOW_L)
  R(4, 59, 25, 1, '#e9dcc4')
  R(5, 60, 23, 4, WALL_D)
  R(5, 61, 23, 1, '#86312d')

  // door with little window
  R(30, 45, 11, 19, O)
  R(31, 46, 9, 18, '#7a4330')
  R(32, 53, 3, 9, '#673726')
  R(36, 53, 3, 9, '#673726')
  windowAt(c, 32, 47, 7, 5, out, { sill: null })
  R(38, 57, 1, 1, YEL)
  R(29, 63, 13, 1, '#9a8f88')
}

function drawLab(c, out) {
  const { R, S } = c
  const WALL = '#5e9b63'
  const WALL_D = '#477c4e'
  const SMOKE = '#a6e88a'
  const SMOKE_D = '#6cc35a'

  // tesla coil
  R(7, 14, 9, 5, O)
  R(8, 15, 7, 3, '#6e6a72')
  R(8, 15, 7, 1, '#8c8892')
  R(10, 6, 3, 8, O)
  R(11, 6, 1, 8, '#d08a3a')
  ;[7, 9, 11].forEach((y) => R(11, y, 1, 1, '#8a4e22'))
  R(9, 3, 5, 1, O)
  R(8, 4, 7, 2, O)
  R(9, 6, 5, 1, O)
  R(9, 4, 5, 2, '#c8ccd6')
  R(9, 4, 2, 1, '#f4f5f8')
  R(9, 2, 5, 1, SNOW)
  ;[[7, 4], [6, 3], [5, 4], [4, 3], [15, 4], [16, 5], [17, 4], [18, 5]].forEach(([x, y]) => R(x, y, 1, 1, '#9ff0ff'))
  R(3, 2, 1, 1, '#ffffff')
  R(19, 6, 1, 1, '#ffffff')

  // antenna with blinking-red tip
  R(24, 11, 1, 8, O)
  R(22, 13, 5, 1, O)
  R(23, 15, 3, 1, O)
  R(24, 10, 1, 1, '#ff5a4a')

  // chimney + green smoke
  R(34, 9, 6, 12, O)
  R(35, 10, 4, 11, '#7a6e6a')
  R(35, 13, 4, 1, '#655a57')
  R(35, 17, 4, 1, '#655a57')
  R(33, 7, 8, 3, O)
  R(34, 8, 6, 1, '#958985')
  R(34, 6, 6, 1, SNOW)
  puff(c, 33, 2, 'm', SMOKE, SMOKE_D)
  puff(c, 38, 0, 's', SMOKE, SMOKE_D)
  puff(c, 42, 3, 's', SMOKE, SMOKE_D)

  // wall
  R(5, 25, 38, 39, O)
  R(6, 25, 36, 39, WALL)
  R(38, 25, 4, 39, WALL_D)
  R(6, 37, 36, 1, WALL_D)
  ;[[7, 26], [40, 26], [7, 38], [40, 38], [7, 62], [40, 62]].forEach(([x, y]) => R(x, y, 1, 1, '#8fcf8c'))
  // scorch marks
  R(18, 26, 2, 1, '#2f4a35')
  R(19, 25, 1, 1, '#2f4a35')
  R(41, 31, 1, 2, '#2f4a35')
  R(22, 53, 2, 1, '#3c6143')

  // roof ledge + snow
  R(3, 21, 42, 4, O)
  R(4, 22, 40, 2, '#3b5446')
  snowCap(c, 3, 18, 42, [6, 7, 15, 24, 31, 38])

  // upper windows + hazard sign
  windowAt(c, 8, 27, 11, 9, out)
  windowAt(c, 30, 27, 11, 9, out)
  S(GRIDS.hazard, { y: YEL }, 21, 28)

  // LAB sign
  R(25, 37, 15, 7, O)
  R(26, 38, 13, 5, '#e8e2c8')
  text(c, 'LAB', 27, 38, '#3d6b45')

  // window of bubbling flasks
  windowAt(c, 7, 40, 15, 11, out, { cross: false, sill: '#4b3f3a' })
  S(GRIDS.erlen, { a: GLASS, l: '#e86fa0', L: '#c44c80' }, 8, 45)
  S(GRIDS.round, { a: GLASS, l: '#5fd3e0', L: '#3aa7b8' }, 13, 45)
  S(GRIDS.tube, { a: GLASS, l: '#b6e85a' }, 18, 44)
  R(10, 43, 1, 1, '#e86fa0')
  R(9, 41, 1, 1, '#e86fa0')
  R(15, 43, 1, 1, '#5fd3e0')
  R(16, 41, 1, 1, '#5fd3e0')
  R(19, 42, 1, 1, '#b6e85a')

  // metal door with porthole + hazard stripes
  R(26, 45, 12, 19, O)
  R(27, 46, 10, 18, '#7d8b92')
  R(27, 46, 1, 18, '#9aa8ae')
  R(30, 47, 4, 1, O)
  R(29, 48, 1, 3, O)
  R(34, 48, 1, 3, O)
  R(30, 51, 4, 1, O)
  R(30, 48, 4, 3, out ? DARK : GLOW)
  R(30, 48, 2, 1, out ? DARK_L : GLOW_L)
  R(35, 54, 1, 2, O)
  for (let y = 59; y < 63; y++) for (let x = 27; x < 37; x++) if ((x + y) % 4 < 2) R(x, y, 1, 1, YEL)
  for (let y = 59; y < 63; y++) for (let x = 27; x < 37; x++) if ((x + y) % 4 >= 2) R(x, y, 1, 1, O)

  // pipe up the side
  R(42, 27, 4, 3, O)
  R(43, 28, 3, 33, O)
  R(44, 28, 1, 33, '#b9bfc7')
  R(43, 28, 1, 1, '#b9bfc7')
  ;[36, 48].forEach((y) => R(42, y, 5, 2, O))
  R(42, 60, 5, 4, O)
  R(43, 61, 3, 3, '#8a9098')
}

const BARN_OUTER = {
  8: 18, 9: 16, 10: 14, 11: 12, 12: 10, 13: 8, 14: 7, 15: 7, 16: 6, 17: 6, 18: 5,
  19: 5, 20: 5, 21: 4, 22: 4, 23: 4, 24: 3, 25: 3, 26: 3, 27: 2, 28: 2, 29: 2,
}

function drawStable(c, out) {
  const { R, S } = c
  const WALL = '#4f78ad'
  const PLANK = '#3f6497'
  const ROOF = '#3b4a73'
  const ROOF_L = '#506291'
  const DOOR = '#a23f36'
  const inner = (y) => BARN_OUTER[y - 2] + 4
  const planks = [8, 12, 16, 20, 27, 31, 35, 39]

  // gambrel gable: roof band, then planked wall inside it
  for (let y = 8; y <= 29; y++) {
    const L = BARN_OUTER[y]
    R(L, y, 48 - 2 * L, 1, O)
    R(L + 1, y, 46 - 2 * L, 1, ROOF)
    R(L + 1, y, 1, 1, ROOF_L)
    R(46 - L, y, 1, 1, ROOF_L)
    const a = y < 29 ? inner(y + 1) - 1 : 4
    const b = y >= 10 ? inner(y) - 1 : 23
    if (a <= b) {
      R(a, y, b - a + 1, 1, O)
      R(47 - b, y, b - a + 1, 1, O)
    }
    if (y >= 10) {
      const i = inner(y)
      R(i, y, 48 - 2 * i, 1, WALL)
      planks.forEach((px) => px >= i && px <= 47 - i && R(px, y, 1, 1, PLANK))
    }
  }
  // snow along the roof line
  for (let y = 8; y <= 29; y++) {
    const L = BARN_OUTER[y]
    const prev = y === 8 ? 47 - L : BARN_OUTER[y - 1]
    if (y === 8) {
      R(L, 7, 48 - 2 * L, 1, O)
      R(L, 8, 48 - 2 * L, 1, SNOW)
      R(L + 1, 9, 46 - 2 * L, 1, SNOW_S)
      continue
    }
    if (prev > L) {
      R(L, y - 1, prev - L, 1, O)
      R(47 - prev + 1, y - 1, prev - L, 1, O)
      R(L, y, prev - L + 1, 1, SNOW)
      R(47 - prev, y, prev - L + 1, 1, SNOW)
      if (y < 14) {
        R(L + 1, y + 1, prev - L, 1, SNOW_S)
        R(47 - prev, y + 1, prev - L, 1, SNOW_S)
      }
    }
  }

  // main wall
  R(4, 30, 40, 34, O)
  R(5, 30, 38, 34, WALL)
  planks.forEach((px) => R(px, 30, 1, 34, PLANK))
  R(5, 30, 38, 1, '#3a5a8a')

  // hayloft with hay spilling out
  R(18, 11, 12, 10, O)
  R(19, 12, 10, 8, '#8a5a3a')
  R(19, 12, 10, 1, '#a8744a')
  R(20, 13, 8, 6, '#2a2342')
  R(20, 17, 8, 2, '#e6c25c')
  R(20, 18, 8, 1, '#c49a3c')
  R(21, 16, 1, 1, '#e6c25c')
  R(24, 15, 1, 2, '#e6c25c')
  R(26, 16, 1, 1, '#e6c25c')
  R(22, 19, 1, 2, '#e6c25c')
  R(27, 19, 1, 1, '#e6c25c')

  // DAVE sign
  R(14, 22, 19, 7, O)
  R(15, 23, 17, 5, '#e8d2a0')
  R(15, 27, 17, 1, '#cdb27a')
  text(c, 'DAVE', 16, 23, '#7a3b2a')

  // windows + horseshoe
  windowAt(c, 6, 32, 7, 7, out, { sill: TRIM })
  windowAt(c, 35, 32, 7, 7, out, { sill: TRIM })
  S(GRIDS.horseshoe, { h: '#c3c8d2' }, 21, 31)

  // barn doors with X-braces
  R(14, 37, 20, 27, O)
  R(15, 38, 18, 26, TRIM)
  ;[17, 25].forEach((dx) => {
    R(dx, 40, 6, 22, DOOR)
    R(dx, 40, 6, 1, '#7a2c28')
    for (let t = 0; t < 22; t++) {
      const d = Math.round((t * 5) / 21)
      R(dx + d, 40 + t, 1, 1, TRIM)
      R(dx + 5 - d, 40 + t, 1, 1, TRIM)
    }
    R(dx, 50, 6, 2, TRIM)
  })
  R(22, 49, 4, 1, O)
  R(22, 50, 4, 1, '#8a5a3a')

  // hay bale out front, with snow
  S(GRIDS.hay, HAY_PAL, 36, 55)
  R(37, 55, 9, 1, SNOW)
  R(38, 54, 6, 1, SNOW)
  R(37, 53, 1, 1, '#e6c25c')
  R(45, 54, 1, 1, '#e6c25c')
}

const towerL = (y) => (y < 20 ? 29 : y < 42 ? 30 : y < 50 ? 29 : y < 57 ? 28 : 27)

function drawPlant(c, out) {
  const { R, S } = c
  const BODY = '#8e929b'
  const BODY_D = '#767a84'
  const STEAM = '#f6f6f8'
  const STEAM_D = '#c9cdd6'

  // cooling tower
  for (let y = 16; y < 64; y++) {
    const L = towerL(y)
    const w = 72 - 2 * L
    R(L, y, w, 1, O)
    if (y === 16) continue
    const band = y === 21 || y === 22
    R(L + 1, y, w - 2, 1, band ? YEL : '#c9ccd2')
    R(L + 1, y, 2, 1, band ? '#f8d968' : '#e2e4e8')
    R(L + w - 5, y, 4, 1, band ? '#c9971e' : '#a3a7b0')
  }
  R(30, 15, 12, 1, SNOW)
  R(29, 16, 14, 1, SNOW_S)
  R(29, 16, 1, 1, O)
  R(42, 16, 1, 1, O)
  puff(c, 29, 10, 'l', STEAM, STEAM_D)
  puff(c, 35, 7, 'l', STEAM, STEAM_D)
  puff(c, 31, 4, 'm', STEAM, STEAM_D)
  puff(c, 39, 2, 'm', STEAM, STEAM_D)
  puff(c, 36, 0, 's', STEAM, STEAM_D)

  // striped chimney + grey smoke
  R(6, 10, 6, 20, O)
  for (let i = 0, y = 11; y < 30; i++, y += 4) R(7, y, 4, Math.min(4, 30 - y), i % 2 ? TRIM : '#d8574c')
  R(10, 11, 1, 19, 'rgba(0,0,0,0.15)')
  R(5, 8, 8, 3, O)
  R(6, 9, 6, 1, '#6c6f7a')
  R(6, 7, 6, 1, SNOW)
  puff(c, 4, 2, 'm', '#d9d9de', '#aeb0b8')
  puff(c, 10, 0, 's', '#d9d9de', '#aeb0b8')
  puff(c, 0, 4, 's', '#d9d9de', '#aeb0b8')

  // main block
  R(2, 35, 31, 29, O)
  R(3, 35, 29, 29, BODY)
  R(28, 35, 4, 29, BODY_D)
  R(3, 49, 29, 1, BODY_D)
  // hazard-striped ledge + snow
  R(1, 32, 33, 4, O)
  for (let y = 33; y < 35; y++) for (let x = 2; x < 33; x++) if ((((x - y) % 4) + 4) % 4 < 2) R(x, y, 1, 1, YEL)
  snowCap(c, 1, 29, 33, [4, 11, 20, 27])

  // windows + lightning sign
  windowAt(c, 4, 38, 9, 7, out, { sill: '#b5b8bf' })
  windowAt(c, 25, 38, 7, 7, out, { sill: '#b5b8bf' })
  windowAt(c, 4, 51, 9, 7, out, { sill: '#b5b8bf' })
  R(14, 37, 10, 12, O)
  R(15, 38, 8, 10, YEL)
  R(15, 38, 8, 1, '#f8d968')
  S(GRIDS.bolt, {}, 16, 39)

  // door
  R(14, 51, 9, 13, O)
  R(15, 52, 7, 12, '#5e6f86')
  R(15, 52, 1, 12, '#73849b')
  windowAt(c, 16, 53, 5, 3, out, { sill: null, cross: false })
  R(20, 58, 1, 1, YEL)

  // fat yellow pipe into the tower
  R(23, 53, 19, 4, O)
  R(23, 54, 19, 2, '#e0b03a')
  R(23, 54, 19, 1, '#f5d76e')
  ;[25, 32, 39].forEach((x) => R(x, 52, 2, 6, O))
}

const DRAW = { bakery: drawBakery, lab: drawLab, stable: drawStable, plant: drawPlant }
const BUILDING_LABEL = { bakery: 'Bakery', lab: 'Laboratory', stable: 'Stable', plant: 'Power plant' }

export function Building({ kind, powerOut }) {
  const c = canvas()
  ;(DRAW[kind] || drawBakery)(c, !!powerOut)
  return (
    <Pix w={48} h={64} label={BUILDING_LABEL[kind] || 'Building'}>
      {c.els}
    </Pix>
  )
}

// ---------------------------------------------------------------- portraits

GRIDS.bakery = [
  '......oooo..oooo........',
  '.....oWWWWooWWWWo.......',
  '....oWWWWWWWWWWWWo......',
  '....oWWWWWWWWWWwWo......',
  '.....oWWWWWWWWwwo.......',
  '......oWWWWWWWWo........',
  '......oWWWWWWwwo........',
  '......owwwwwwwwo........',
  '...hhoooooooooooohh.....',
  '....hokkkkkkkkkkoh......',
  '....hokoookkoookoh......',
  '....hokeeekkeeekoh......',
  '.....okeepkkpeeko.......',
  '.....obkkkKKkfkbo.......',
  '.....okooooooooko.......',
  '.....okkoeeeeokko.......',
  '.....oKkkoooookKo.......',
  '......oooooooooo........',
  '.....oWWokkkkoWWo.......',
  '...oWWWWorrrroWWWWo.....',
  '..oWWWWWWorroWWWWWWo....',
  '..oWWWWWWWowWWWWWWWo....',
  '.oWWWWWWWWowWWWWWWWWo...',
  '.oWWwWWWWWowWWWWWWWWo...',
]
// Gerald, the (living?) loaf
GRIDS.gerald = ['.oo.ooo.', 'ollolllo', 'olollolo', 'ollllllo', 'oLLLLLLo', '.oooooo.']

GRIDS.lab = [
  '....H..HH.HHH.HH..H.....',
  '...HHHHHHHHHHHHHHHHH....',
  '..HHHGHHHHHHHHHHGHHHH...',
  '.HHHHHoooHHHHoooHHHHH...',
  'HHHHHolLLoggolLLoHHHHH..',
  '.HHHGoLLLoggoLLLoGHHH...',
  '.HHHHHoookkkkoooHHHHH...',
  '..HHHokkkkkkkkkkoHHH....',
  '..HHGokkkkkkoookoGHH....',
  '...HHokoookkkkkkoHH.....',
  '....HokkkkkkeeekoH......',
  '....HokoookkepekoH......',
  '.....okkkkkkeeeko.......',
  '.....okskkKKkkkko.......',
  '.....okkoooooooko.......',
  '.....okkoeeeeeoko.......',
  '.....oskkoooookKo.......',
  '......oooooooooo........',
  '.....oWWokkkkoWWo.......',
  '...oWWWWonnnnoWWWWo.....',
  '..oWWWWWWonnoWWWqWWo....',
  '..oWWsWWWWonoWWWqsWo....',
  '.oWWWWWWWWonoWWWWWWWo...',
  '.oWWWWWsWWonoWWsWWWWo...',
]

GRIDS.stable = [
  '.......oo......oo.......',
  '......ohho....ohho......',
  '......oHho....ohHo......',
  '......oooooooooooo......',
  '......oFFFFooFFFFo......',
  '......oFFFFFFFFFFo......',
  '......orrrrrrrrrro......',
  '..oooooFFFFFFFFFFooooo..',
  '.oFFFFFFFFFFFFFFFFFFFFo.',
  '..oooooohhhhhhhhoooooo..',
  '.......oheehheeho.......',
  '.......ohpehhpeho.......',
  '.......ohhhwwhhho.......',
  '.......ohhhwwhhho.......',
  '.......oHhhwwhhHo.......',
  '......ommmmmmmmmmo......',
  '......ommommmmommo......',
  '.....MMMMMMMMMMMMMM.....',
  '....M.ommmmmmmmmmo.M....',
  '..oTTToommmmmmmmooTTTo..',
  '..oTTTTTooooooooTTTTTo..',
  '.oTTTTTtohhhhhhotTTTTTo.',
  'oTTTTTTTtohhhhotTTTTTTTo',
  'oTTTTTTTTtohhotTTTTTTTTo',
]

GRIDS.plant = [
  '....z...........z.......',
  '.........oooooo.........',
  '.......ooYYYYYYoo.......',
  '......oYYYYyyYYYYo......',
  '.h...oYYYYYyyYYYYYo...h.',
  'h.h.oYYYYYYyyYYYYYYo.h.h',
  'hh.oyyyyyyyyyyyyyyyyo.hh',
  '.hhhoooooooooooooooohhh.',
  'hhh.hhokkkkkkkkkkohh.hhh',
  '.h..hhokookkkkookohh..h.',
  'h.....okoookkoooko.....h',
  '......okeoekkeoeko......',
  '......okbbbkkbbbko......',
  '......okkkkKKkkkko......',
  '......okkkkkkkkkko......',
  '......okkkooookkko......',
  '......oKkkkkkkkkKo......',
  '.......oooooooooo.......',
  '......onnokkkkonno......',
  '....oVVVVonnnnoVVVVo....',
  '...oVVVVVVonnoVVVVVVo...',
  '..oRRRRRRRonnoRRRRRRRo..',
  '.oVVVVVVVVonnoVVVVVVVVo.',
  '.oVVVVVVVVonnoVVVVVVVVo.',
]

const PORTRAITS = {
  bakery: {
    bg: '#e9a19a',
    label: 'Margot Crumb, baker',
    pal: {
      W: '#fbf8f2', w: '#d9d2c6', h: '#8a3f2a', k: '#f2c6a0', K: '#d79a7a', e: '#ffffff',
      p: O, b: '#e8897e', f: '#ffffff', r: '#c8403c',
    },
    extra: (c) => c.S(GRIDS.gerald, { l: '#d8963f', L: '#a8652a' }, 16, 17),
  },
  lab: {
    bg: '#6dbf94',
    label: 'Dr. Pipette Vonklump, scientist',
    pal: {
      H: '#f4f6ea', G: '#b3dca0', l: '#eafcff', L: '#6fd0e6', g: '#6b4a2e', k: '#f0c4a0', K: '#d49878',
      e: '#ffffff', p: O, s: '#5e5650', W: '#f6f6f2', n: '#3f8f57', q: '#e86fa0',
    },
  },
  stable: {
    bg: '#8fc3e8',
    label: 'Dave, definitely a human',
    pal: {
      h: '#8a5a3a', H: '#6a4128', F: '#4b4a5c', r: '#a8423c', e: '#ffffff', p: O, w: '#f1e8da',
      m: '#c99d7c', M: '#2e221d', T: '#c9a26a', t: '#a07c48',
    },
  },
  plant: {
    bg: '#cbc08a',
    label: 'Volta, power plant worker',
    pal: {
      z: '#fff27a', Y: YEL, y: '#c9971e', h: '#4a3b52', k: '#efc19c', K: '#d39677', e: '#ffffff',
      b: '#b98aa0', V: '#f28a2a', R: '#eef0e6', n: '#4a6aa0',
    },
  },
}

export function Portrait({ who }) {
  const p = PORTRAITS[who] || PORTRAITS.bakery
  const c = canvas()
  c.R(0, 0, 24, 24, p.bg)
  c.R(0, 0, 24, 1, 'rgba(255,255,255,0.18)')
  c.R(0, 23, 24, 1, 'rgba(0,0,0,0.12)')
  c.S(GRIDS[who] || GRIDS.bakery, p.pal, 0, 0)
  if (p.extra) p.extra(c)
  return (
    <Pix w={24} h={24} label={p.label}>
      {c.els}
    </Pix>
  )
}

// ---------------------------------------------------------------- egg + hamster

GRIDS.egg = [
  '....................',
  '....................',
  '........oooo........',
  '......ooEEEEoo......',
  '.....oEhhEEEEEo.....',
  '....oEhhEEpEEEEo....',
  '....oEhEEEEEEtEo....',
  '...oEEEEEEEEEEEEo...',
  '...oEEEpEEEEEEEEo...',
  '...oEEEEEEtEEEEDo...',
  '..oEEtEEEEEEEEEEDo..',
  '..oEEEEEEEpEEEEEDo..',
  '..oEEEEEEEEEEEtEDo..',
  '..oEpEEEEEEEEEEEDo..',
  '..oEEEEEtEEEEpEEDo..',
  '..oEEEEEEEEEEEEDDo..',
  '..oEEtEEEEpEEEEDDo..',
  '..oDEEEEEEEEEtEDDo..',
  '..oDEEEEEEEEEEDDDo..',
  '...oDEEEpEEEEDDDo...',
  '....oDDEEEEEDDDo....',
  '.....ooDDDDDDoo.....',
  '.......oooooo.......',
  '....................',
]

export function Egg() {
  const c = canvas()
  const { R } = c
  c.S(GRIDS.egg, { E: '#f4ecd8', D: '#d8c7a8', h: '#ffffff', p: '#a57fc9', t: '#4fb3a8' }, 0, 0)
  // a glowing crack, as if something inside is awake
  ;[[12, 5], [11, 6], [12, 7], [11, 8]].forEach(([x, y]) => R(x, y, 1, 1, O))
  R(13, 6, 1, 1, '#ffe27a')
  R(12, 8, 1, 1, '#ffe27a')
  // ...and it is sprouting
  R(10, 1, 1, 1, '#4f8a4a')
  R(11, 0, 2, 1, '#7cc96a')
  R(9, 0, 1, 1, '#7cc96a')
  // sparkles
  R(16, 2, 1, 3, '#fff3b0')
  R(15, 3, 3, 1, '#fff3b0')
  R(16, 3, 1, 1, '#ffffff')
  R(2, 8, 1, 1, '#ffe27a')
  R(17, 17, 1, 1, '#ffffff')
  R(1, 15, 1, 1, '#c9b3ff')
  R(3, 20, 1, 1, '#ffe27a')
  return (
    <Pix w={20} h={24} label="A speckled, slightly magical egg">
      {c.els}
    </Pix>
  )
}

GRIDS.hamster = [
  '.......oo...',
  '...ooooPoo..',
  '..oAAAAAAAo.',
  '.oAAAAAAAoAo',
  'oAAAAAAAAWPo',
  'oaAAAAAAWWWo',
  'oaaAWWWWWWo.',
  '.oaWWWWWWo..',
  '..oP...Po...',
  '.PP.....PP..',
]

export function Hamster() {
  const c = canvas()
  c.S(GRIDS.hamster, { A: '#d99a52', a: '#b87a3a', W: '#f5ead8', P: '#e89a9a' }, 0, 0)
  return (
    <Pix w={12} h={10} label="Hamster">
      {c.els}
    </Pix>
  )
}
