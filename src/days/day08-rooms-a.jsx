// Day 8 interiors (part A): the bakery and the lab, seen front-on.
// Same grid, palette and outline as day08-art.jsx so they feel like the
// inside of those buildings. No people here: characters are placed on top.

const O = '#2b1d2a' // outline (warm near-black)
const SNOW = '#f6f3ec'
const SNOW_S = '#c9d4e3'
const GLOW = '#ffd56a'
const GLOW_L = '#fff0b3'
const GLOW_D = '#f0b04a'
const DARK = '#1c2240'
const DARK_L = '#2c3560'
const YEL = '#f2c230'
const GLASS = '#dff5f2'
const BREAD = { c: '#d8963f', l: '#f6cf86' }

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

// Tiny drawing context: R = rect, S = sprite grid ('o' is always the outline),
// D = filled disc, P = single pixel.
function canvas() {
  const els = []
  const R = (x, y, w, h, c) => {
    if (w > 0 && h > 0) els.push(<rect key={els.length} x={x} y={y} width={w} height={h} fill={c} />)
  }
  const P = (x, y, c) => R(x, y, 1, 1, c)
  const S = (rows, palette, ox, oy) => pushRuns(els, rows, { o: O, ...palette }, ox, oy)
  const D = (cx, cy, r, col) => {
    for (let dy = -r; dy <= r; dy++) {
      const hw = Math.round(Math.sqrt(r * r - dy * dy) - 0.2)
      R(cx - hw, cy + dy, 2 * hw + 1, 1, col)
    }
  }
  return { els, R, P, S, D }
}

function Room({ label, children }) {
  return (
    <svg
      viewBox="0 0 128 80"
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

// Soft glow: stacked translucent rects, widest at the middle row.
function halo(c, cx, cy, r, rgb, a = 0.12) {
  for (let dy = -r; dy <= r; dy++) {
    const hw = Math.round(Math.sqrt(r * r - dy * dy))
    c.R(cx - hw, cy + dy, 2 * hw + 1, 1, `rgba(${rgb},${a})`)
  }
  const r2 = Math.round(r * 0.6)
  for (let dy = -r2; dy <= r2; dy++) {
    const hw = Math.round(Math.sqrt(r2 * r2 - dy * dy))
    c.R(cx - hw, cy + dy, 2 * hw + 1, 1, `rgba(${rgb},${a})`)
  }
}

// A shelf board with two brackets; top surface at y.
function shelf(c, x, y, w, wood, light, dark) {
  const { R } = c
  R(x, y, w, 3, O)
  R(x + 1, y + 1, w - 2, 1, light)
  ;[x + 3, x + w - 6].forEach((bx) => {
    R(bx, y + 3, 3, 1, O)
    R(bx + 1, y + 3, 1, 1, dark)
    R(bx + 1, y + 4, 2, 1, O)
    R(bx + 2, y + 5, 1, 1, O)
  })
}

// ---------------------------------------------------------------- sprites

const SACK = [
  '...oo..oo...',
  '...osooso...',
  '....osso....',
  '...otttto...',
  '..osssssSo..',
  '.ossssssssSo',
  '.osrrrrrssSo',
  '.osrwrwrssSo',
  '.osrrrrrssSo',
  '.ossssssssSo',
  'osssssssssSo',
  'osssssssssSo',
  'osssssssssSo',
  'oSsssssssSSo',
  '.oSSSSSSSSo.',
  '..oooooooo..',
]
const SACK_PAL = { s: '#e9dcc4', S: '#cdbd9f', t: '#8a5a3a', r: '#b9473f', w: '#f3e6cc' }

const CROISSANT = ['..oooo..', '.olClCo.', 'odCdCdCo', 'oo....oo']
const CROISSANT_PAL = { l: '#f8d58a', C: '#a8652a', d: '#e3a24a' }

const PRETZEL = ['.oo..oo.', 'oPPooPPo', 'oPoPPoPo', 'oPPwoPPo', '.oPPPPo.', '..oooo..']
const PRETZEL_PAL = { P: '#a8652a', w: '#f6f3ec' }

const PIE = ['.oooooooo.', 'oLlLlLlLlo', 'olLlLlLlLo', 'oCCCCCCCCo', '.oooooooo.']
const PIE_PAL = { L: '#f6cf86', l: '#a8323a', C: '#c98337' }

const LOAF = ['.oooo.', 'oclclo', 'occcco', '.oooo.']
const BOULE = ['.oooo.', 'occlco', 'oclcco', 'occcco', '.oooo.']

const CUPCAKE = ['.oo.', 'offo', 'oFfo', 'oppo', '.oo.']
const DONUT = ['.ooo.', 'odsdo', 'oo.oo', 'odddo', '.ooo.']

const ERLEN = [
  '...ooo...',
  '...oao...',
  '...oao...',
  '..oaaao..',
  '..olllo..',
  '.olllLlo.',
  '.owlLllo.',
  'olllllLlo',
  'oLlllllLo',
  'ooooooooo',
]
const TUBE = ['oao', 'oao', 'oao', 'olo', 'olo', 'olo', '.o.']

const SKULL = ['.www.', 'wowow', 'wwwww', '.w.w.']
const HAZARD = ['...o...', '..oyo..', '..ooo..', '.oyoyo.', '.oyyyo.', 'oyyoyyo', 'ooooooo']
const BOLT = ['...ooo', '..ooo.', '.ooo..', 'oooooo', '..ooo.', '.ooo..', '.oo...', 'oo....']

// 13x13 wreath ring, computed so it stays round.
function wreath(c, x, y) {
  const { P } = c
  const greens = ['#3f8a4a', '#2c6a3a', '#56a35c']
  for (let j = 0; j < 13; j++) {
    for (let i = 0; i < 13; i++) {
      const d = Math.hypot(i - 6, j - 6)
      if (d <= 6.2 && d >= 2.9) P(x + i, y + j, greens[(i * 7 + j * 3) % 5 === 0 ? 2 : (i + j) % 3 === 0 ? 1 : 0])
      else if ((d > 6.2 && d <= 7.0) || (d >= 2.1 && d < 2.9)) P(x + i, y + j, O)
    }
  }
  ;[[2, 4], [9, 2], [10, 8], [3, 9], [6, 1]].forEach(([i, j]) => {
    P(x + i, y + j, '#e2463c')
    P(x + i + 1, y + j, '#d23c3c')
  })
  c.S(['oo.o.oo', 'oRoRoRo', '.oRRRo.', '.oRoRo.', 'oRo.oRo', 'oo...oo'], { R: '#e2463c' }, x + 3, y + 9)
}

// ---------------------------------------------------------------- bakery

function drawBakery(c) {
  const { R, P, S, D } = c
  const PL = '#e7cfa6'
  const PL_D = '#d4b88c'
  const PL_L = '#f2e0bd'
  const WOOD = '#9a5a3a'
  const WOOD_D = '#7a4330'
  const WOOD_L = '#b8714a'
  const BRICK = '#b9473f'
  const BRICK_D = '#9a3934'
  const BRICK_L = '#cc5c50'
  const MORTAR = '#6e3a2c'
  const STONE = '#c9bfb4'
  const STONE_D = '#a39a90'

  // plaster wall
  R(0, 0, 128, 58, PL)
  ;[[44, 36], [70, 8], [96, 40], [62, 38], [118, 6], [80, 33], [30, 6]].forEach(([x, y]) => R(x, y, 2, 1, PL_D))
  ;[[52, 35], [74, 32], [104, 8], [90, 38]].forEach(([x, y]) => R(x, y, 2, 1, PL_L))

  // wainscot + baseboard
  R(0, 44, 128, 1, O)
  R(0, 45, 128, 11, WOOD)
  R(0, 45, 128, 1, WOOD_L)
  for (let x = 4; x < 128; x += 12) {
    R(x, 47, 9, 1, WOOD_D)
    R(x, 48, 1, 6, WOOD_D)
    R(x + 1, 53, 8, 1, WOOD_L)
  }
  R(0, 56, 128, 2, '#5a3424')
  R(0, 58, 128, 1, O)

  // floor planks
  R(0, 59, 128, 21, '#8a5236')
  R(0, 59, 128, 1, '#6a3b28')
  ;[63, 68, 74].forEach((y, i) => {
    R(0, y, 128, 1, '#6a3b28')
    for (let x = (i * 9) % 22; x < 128; x += 22) R(x, y - (y === 63 ? 3 : 4), 1, y === 63 ? 3 : 4, '#6a3b28')
  })
  for (let x = 11; x < 128; x += 22) R(x, 75, 1, 5, '#6a3b28')
  ;[[8, 61], [40, 66], [100, 71], [70, 61], [26, 77], [116, 65]].forEach(([x, y]) => R(x, y, 3, 1, '#a0633f'))

  // ceiling beam
  R(0, 0, 128, 4, '#6e3a2c')
  R(0, 0, 128, 1, '#86493a')
  R(0, 4, 128, 1, O)
  ;[[10, 2], [37, 1], [66, 2], [93, 1], [117, 2]].forEach(([x, y]) => R(x, y, 5, 1, '#552b21'))

  // --- brick oven
  const domeL = { 14: 12, 15: 9, 16: 7, 17: 6, 18: 5, 19: 4 }
  const left = (y) => (y < 14 ? 99 : domeL[y] ?? 3)
  // flue
  R(15, 0, 11, 15, O)
  R(16, 0, 9, 15, '#8a4a40')
  R(16, 0, 2, 15, '#a35a4e')
  R(23, 0, 2, 15, '#743c34')
  R(14, 6, 13, 2, O)
  R(15, 6, 11, 1, '#a35a4e')
  for (let y = 13; y < 58; y++) {
    const l = y === 13 ? 13 : left(y) // y=13 is the outline cap
    const r = 40 - l
    R(l, y, r - l + 1, 1, O)
    if (y > 13) R(l + 1, y, r - l - 1, 1, BRICK)
  }
  // brick courses
  for (let y = 17, k = 0; y < 57; y += 4, k++) {
    const l = left(y) + 1
    const r = 40 - left(y) - 1
    R(l, y, r - l + 1, 1, MORTAR)
    for (let x = l + (k % 2 ? 2 : 5); x < r; x += 6) {
      R(x, y + 1, 1, 3, MORTAR)
      R(x + 1, y + 1, 3, 1, BRICK_L)
      if ((x + k) % 4 === 0) R(x + 2, y + 2, 2, 2, BRICK_D)
    }
  }
  R(36, 20, 2, 37, 'rgba(43,29,42,0.25)')
  // temperature dial
  D(20, 22, 3, O)
  D(20, 22, 2, '#f3e6cc')
  P(20, 21, '#e2463c')
  P(21, 21, '#e2463c')
  P(20, 22, O)
  R(19, 26, 3, 1, O)

  // arched mouth: stone ring, then the fire
  const mouth = { 29: 15, 30: 13, 31: 12, 32: 11, 33: 11 }
  for (let y = 27; y < 48; y++) {
    const l = y < 29 ? (y === 27 ? 15 : 13) : (mouth[y] ?? 10) - 2
    R(l, y, 40 - 2 * l + 1, 1, y === 27 ? O : STONE)
  }
  ;[[15, 28], [24, 28], [11, 33], [28, 33], [9, 39], [30, 39]].forEach(([x, y]) => R(x, y, 2, 1, STONE_D))
  for (let y = 29; y < 47; y++) {
    const l = mouth[y] ?? 10
    R(l, y, 40 - 2 * l + 1, 1, O)
    if (y > 29) R(l + 1, y, 40 - 2 * l - 1, 1, y < 38 ? '#5a2418' : y < 42 ? '#9a3a1c' : '#d2622a')
  }
  // flames + embers
  S(
    [
      '......y.........y...',
      '.....yY....y...yY...',
      '..y..YY...yY..yYY.y.',
      '.yY.yYrY.yYY.yYrYyY.',
      '.YrYYrrYYYrYYYrrYYr.',
      'rrrrrrrrrrrrrrrrrrrr',
      'eeEeeeEEeeeEeeeEeeEe',
    ],
    { y: GLOW_L, Y: GLOW, r: '#f0883a', e: '#7a2c18', E: '#ff9a4a' },
    10,
    39,
  )
  S(LOAF, BREAD, 14, 41)
  S(BOULE, BREAD, 22, 40)
  halo(c, 20, 40, 9, '255,170,70', 0.08)
  // hearth ledge
  R(6, 46, 29, 4, O)
  R(7, 47, 27, 2, STONE)
  R(7, 47, 27, 1, '#ddd5cc')
  // log nook
  R(9, 50, 23, 7, O)
  R(10, 50, 21, 7, '#3a2420')
  ;[[12, 53], [16, 53], [20, 53], [24, 53], [28, 53], [14, 51], [18, 51], [22, 51], [26, 51]].forEach(([x, y]) => {
    R(x - 1, y, 3, 3, '#8a5236')
    P(x, y + 1, '#d8a066')
  })
  // peel leaning on the oven
  R(36, 22, 2, 30, O)
  R(36, 23, 1, 28, '#c98a52')
  R(33, 50, 8, 6, O)
  R(34, 51, 6, 4, '#c98a52')
  R(34, 51, 6, 1, '#e0a868')
  // warm light spilling onto the floor
  R(6, 59, 30, 3, 'rgba(255,170,70,0.20)')
  R(9, 62, 24, 3, 'rgba(255,170,70,0.13)')
  R(12, 65, 18, 2, 'rgba(255,170,70,0.08)')

  // --- window onto the snowy night
  const wx = 42
  const wy = 10
  R(wx - 2, wy - 2, 23, 26, O)
  R(wx - 1, wy - 1, 21, 24, '#7a4330')
  R(wx - 1, wy - 1, 21, 1, WOOD_L)
  R(wx, wy, 19, 22, O)
  R(wx + 1, wy + 1, 17, 20, DARK)
  R(wx + 1, wy + 1, 17, 6, '#16193a')
  D(wx + 13, wy + 5, 2, '#f6eec8')
  P(wx + 12, wy + 4, '#fffbe6')
  ;[[3, 3], [7, 9], [15, 11], [4, 13], [11, 6], [16, 3], [6, 6], [13, 14], [2, 10]].forEach(([dx, dy]) =>
    P(wx + dx, wy + dy, SNOW),
  )
  // rooftops across the street
  S(
    [
      '....oo...........',
      '...okko.....oo...',
      '..okkkko...okko..',
      '.okkgkkko.okkkkoo',
      'okkkkkkkkokkgkkkk',
      'kkgkkkkkkkkkkkkkk',
    ],
    { k: '#141a33', g: GLOW },
    wx + 1,
    wy + 12,
  )
  R(wx + 1, wy + 17, 17, 1, SNOW_S)
  R(wx + 1, wy + 18, 17, 3, SNOW)
  R(wx + 1, wy + 13, 1, 1, SNOW)
  R(wx + 4, wy + 13, 1, 1, SNOW)
  R(wx + 13, wy + 13, 2, 1, SNOW)
  // mullions
  R(wx + 9, wy + 1, 1, 20, '#7a4330')
  R(wx + 1, wy + 10, 17, 1, '#7a4330')
  // snow piled in the corners of the panes
  R(wx + 1, wy + 9, 3, 1, SNOW)
  R(wx + 10, wy + 9, 2, 1, SNOW)
  R(wx + 16, wy + 9, 2, 1, SNOW)
  // sill with a candle
  R(wx - 3, wy + 22, 25, 3, O)
  R(wx - 2, wy + 23, 23, 1, WOOD_L)
  R(wx + 15, wy + 18, 3, 4, O)
  R(wx + 16, wy + 19, 1, 3, '#f3e6cc')
  P(wx + 16, wy + 16, GLOW_L)
  P(wx + 16, wy + 17, GLOW_D)
  halo(c, wx + 16, wy + 17, 4, '255,213,106', 0.12)
  // gingham curtains tied back
  R(wx - 4, wy - 4, 27, 2, O)
  R(wx - 3, wy - 4, 25, 1, '#c98a52')
  ;[wx - 4, wx + 18].forEach((cx, side) => {
    for (let y = wy - 2; y < wy + 16; y++) {
      const w = y < wy + 8 ? 5 : y < wy + 11 ? 3 : 4
      const x = side ? cx + 5 - w : cx
      R(x, y, w, 1, O)
      R(x + (side ? 1 : 0), y, w - 1, 1, (y + (side ? 1 : 0)) % 2 ? '#e0675b' : '#f3e6cc')
      if ((y - wy) % 2 === 0) P(x + (side ? 1 : 0) + 1, y, '#b84a42')
    }
    R(side ? cx + 1 : cx, wy + 8, 4, 1, '#3f8a4a')
  })

  // --- hanging lamp
  R(65, 5, 1, 5, O)
  S(['...ooo...', '..oBBBo..', '.oBBBbBo.', 'oBBBBBbBo', 'ooooooooo', '...oyo...'], { B: '#c9971e', b: '#9a7016', y: GLOW_L }, 61, 9)
  P(62, 11, '#f8d968')
  halo(c, 65, 17, 10, '255,213,106', 0.09)

  // --- wreath
  R(76, 9, 1, 4, '#e2463c')
  P(76, 8, O)
  wreath(c, 70, 12)

  // --- shelves of bread
  shelf(c, 86, 20, 42, WOOD, WOOD_L, WOOD_D)
  shelf(c, 86, 32, 42, WOOD, WOOD_L, WOOD_D)
  // baguette basket
  ;[[88, 9], [91, 8], [94, 10]].forEach(([x, y], i) => {
    R(x, y, 3, 8, O)
    R(x + 1, y + 1, 1, 7, i === 1 ? '#e3a24a' : '#d8963f')
    P(x + 1, y + 2, '#f6cf86')
    P(x + 1, y + 5, '#f6cf86')
  })
  S(['oooooooooo', 'otTtTtTtTo', 'oTtTtTtTto', 'otTtTtTtTo', '.oooooooo.'], { t: '#c49a3c', T: '#8a5a3a' }, 87, 15)
  S(BOULE, BREAD, 99, 15)
  S(BOULE, BREAD, 104, 15)
  S(LOAF, BREAD, 111, 16)
  S(LOAF, BREAD, 117, 16)
  S(LOAF, BREAD, 114, 13)
  S(['.oo.', 'oPPo', 'oppo', '.oo.'], { P: '#c98337', p: '#a8652a' }, 123, 16)
  // second shelf: croissants, pretzels, a pie
  S(CROISSANT, CROISSANT_PAL, 88, 28)
  S(CROISSANT, CROISSANT_PAL, 95, 28)
  S(CROISSANT, CROISSANT_PAL, 91, 25)
  S(PRETZEL, PRETZEL_PAL, 104, 26)
  S(PIE, PIE_PAL, 113, 27)
  R(124, 24, 3, 8, O)
  R(125, 25, 1, 7, '#e9dcc4')

  // --- counter
  R(80, 45, 48, 1, O)
  R(80, 46, 48, 2, '#c98a52')
  R(80, 46, 48, 1, '#e0a868')
  R(80, 48, 48, 1, O)
  R(80, 49, 48, 15, WOOD)
  R(80, 49, 1, 15, O)
  R(81, 49, 2, 15, WOOD_D)
  R(80, 64, 48, 2, O)
  R(81, 63, 47, 1, '#5a3424')
  // glass display with pastries
  R(85, 50, 25, 12, O)
  R(86, 51, 23, 10, '#f3e6cc')
  R(86, 51, 23, 1, '#fffaf0')
  R(86, 56, 23, 1, '#c9bfb4')
  S(CUPCAKE, { f: '#f2a0b8', F: '#ffffff', p: '#c98337' }, 87, 51)
  S(CUPCAKE, { f: '#bfe3f2', F: '#ffffff', p: '#c98337' }, 92, 51)
  S(CUPCAKE, { f: '#f2a0b8', F: '#ffffff', p: '#c98337' }, 97, 51)
  S(['.oo.', 'oDDo', 'oDDo', '.oo.'], { D: '#7a4330' }, 103, 52)
  S(DONUT, { d: '#d8963f', s: '#f2a0b8' }, 87, 56)
  S(DONUT, { d: '#d8963f', s: '#ffffff' }, 93, 56)
  S(DONUT, { d: '#d8963f', s: '#f2a0b8' }, 99, 56)
  S(['.oo.', 'oGGo', 'oGGo', '.oo.'], { G: '#e3c070' }, 105, 57)
  R(87, 52, 1, 1, 'rgba(255,255,255,0.7)')
  R(88, 51, 1, 1, 'rgba(255,255,255,0.7)')
  // panel to the right
  R(113, 51, 12, 11, WOOD_D)
  R(114, 52, 10, 9, WOOD)
  R(114, 52, 10, 1, WOOD_L)
  R(122, 56, 1, 2, YEL)

  // on the counter: rolling pin, dough, flour
  R(83, 43, 2, 1, O)
  R(85, 41, 11, 4, O)
  R(86, 42, 9, 2, '#e0a868')
  R(86, 42, 9, 1, '#f0c890')
  R(96, 43, 2, 1, O)
  R(82, 43, 1, 1, '#8a5a3a')
  R(98, 43, 1, 1, '#8a5a3a')
  R(99, 40, 6, 5, O)
  R(100, 41, 4, 4, '#efe0bf')
  R(98, 44, 1, 1, '#ffffff')
  R(100, 41, 2, 1, '#fff8e8')
  ;[[84, 45], [91, 45], [96, 45], [105, 45]].forEach(([x, y]) => R(x, y, 2, 1, '#fff8e8'))
  // the gingham cloth knocked off the starter jar
  R(104, 43, 4, 2, O)
  R(105, 43, 2, 1, '#e0675b')
  P(106, 44, '#f3e6cc')

  // --- the sourdough starter (very much alive)
  const jx = 108
  // glass jar
  R(jx, 32, 15, 13, O)
  R(jx + 1, 33, 13, 11, '#d8ece8')
  R(jx + 1, 33, 13, 1, '#eef8f6')
  // dough inside
  R(jx + 1, 36, 13, 8, '#efe0bf')
  R(jx + 1, 41, 13, 3, '#d8c49a')
  ;[[3, 38], [7, 40], [10, 37], [5, 42], [11, 41], [2, 40]].forEach(([dx, y], i) => {
    P(jx + dx, y, i % 2 ? '#c9b083' : '#fffaf0')
  })
  R(jx + 2, 34, 1, 8, 'rgba(255,255,255,0.55)')
  // label with a heart
  R(jx + 5, 38, 6, 5, O)
  R(jx + 6, 39, 4, 3, '#f3e6cc')
  P(jx + 6, 39, '#e2463c')
  P(jx + 8, 39, '#e2463c')
  R(jx + 6, 40, 3, 1, '#e2463c')
  P(jx + 7, 41, '#e2463c')
  // dough bubbling over the rim
  S(
    [
      '....oooooo.....',
      '..oodddddDoo...',
      '.oddddddddddo..',
      '.oddddddddddDo.',
      'odddddddddddddo',
      'oddddddddddddDo',
      'oddodddddoddDDo',
      '.oo.oddo..oDo.o',
      '....oddo...o...',
      '.....oo........',
    ],
    { d: '#f6ead0', D: '#d8c49a' },
    jx,
    25,
  )
  // face
  R(jx + 4, 28, 2, 2, '#ffffff')
  R(jx + 9, 28, 2, 2, '#ffffff')
  P(jx + 5, 29, O)
  P(jx + 10, 29, O)
  R(jx + 7, 30, 1, 1, O)
  P(jx + 3, 30, '#f2a0a0')
  P(jx + 12, 30, '#f2a0a0')
  P(jx + 6, 26, '#ffffff')
  // bubbles popping above
  ;[[105, 22], [121, 21], [112, 20], [117, 17]].forEach(([x, y], i) => {
    if (i % 2) {
      R(x, y, 2, 2, '#f6ead0')
      P(x, y, '#ffffff')
    } else {
      P(x, y, '#f6ead0')
    }
  })
  ;[[104, 27], [124, 25]].forEach(([x, y]) => {
    P(x, y - 1, GLOW_L)
    P(x - 1, y, GLOW_L)
    P(x + 1, y, GLOW_L)
    P(x, y + 1, GLOW_L)
  })

  // --- flour sacks
  S(SACK, SACK_PAL, 29, 53)
  S(SACK, SACK_PAL, 38, 56)
  R(40, 54, 2, 4, O)
  R(41, 54, 1, 3, '#c9ccd2')
  R(38, 71, 14, 1, '#f3e6cc')
  ;[[36, 70], [52, 72], [50, 70], [33, 69]].forEach(([x, y]) => P(x, y, '#f3e6cc'))

  // --- rug
  const rug = [[46, 72, 34], [43, 73, 40], [42, 74, 42], [42, 75, 42], [43, 76, 40], [46, 77, 34]]
  rug.forEach(([x, y, w]) => R(x - 1, y, w + 2, 1, O))
  R(45, 71, 36, 1, O)
  R(45, 78, 36, 1, O)
  rug.forEach(([x, y, w]) => R(x, y, w, 1, '#b9473f'))
  R(46, 73, 34, 1, '#e9dcc4')
  R(46, 76, 34, 1, '#e9dcc4')
  for (let x = 48; x < 80; x += 4) R(x, 74, 2, 2, x % 8 ? '#3f8a4a' : '#f2c230')

  // --- garland along the beam, with little lights
  const sag = [0, 0, 1, 1, 2, 2, 3, 3, 3, 3, 2, 2, 1, 1, 0, 0]
  for (let x = 0; x < 128; x++) {
    const y = 5 + sag[x % 16]
    R(x, y, 1, 2, x % 3 === 0 ? '#56a35c' : '#3f8a4a')
    P(x, y + 2, '#2c6a3a')
    if (x % 5 === 0) P(x, y - 1, '#2c6a3a')
  }
  for (let x = 7; x < 128; x += 16) {
    R(x, 11, 2, 2, '#e2463c')
    P(x, 11, '#ff8a7a')
  }
  ;[[2, 7, GLOW], [26, 9, '#ff8a7a'], [50, 7, GLOW], [82, 7, '#9fe0ff'], [98, 7, GLOW], [114, 7, '#ff8a7a']].forEach(
    ([x, y, col]) => {
      R(x, y + 1, 1, 2, col)
      P(x, y + 1, '#ffffff')
    },
  )

  // warm overall tint
  R(0, 0, 128, 80, 'rgba(255,190,110,0.05)')
}

// ---------------------------------------------------------------- lab

function drawLab(c) {
  const { R, P, S, D } = c
  const TILE = '#41604a'
  const GROUT = '#334c3b'
  const TILE_L = '#527658'
  const METAL = '#7d8b92'
  const METAL_L = '#9aa8ae'
  const METAL_D = '#5d6a72'
  const STEEL = '#4a4f5a'
  const COP = '#c47a3e'
  const COP_D = '#8a4e22'
  const COP_L = '#e09a5a'
  const ZAP = '#9ff0ff'
  const GOO = '#7be35a'
  const GOO_D = '#4fb83c'
  const GOO_L = '#c8ff9a'

  // tiled wall
  R(0, 0, 128, 58, TILE)
  for (let y = 4, row = 0; y < 58; y += 6, row++) {
    R(0, y, 128, 1, GROUT)
    for (let x = row % 2 ? 4 : 0; x < 128; x += 8) {
      R(x, y + 1, 1, 5, GROUT)
      P(x + 1, y + 1, TILE_L)
    }
  }
  // lower wall darker
  R(0, 46, 128, 12, 'rgba(28,34,40,0.22)')
  R(0, 56, 128, 2, '#2c3b34')
  R(0, 58, 128, 1, O)
  // scorch marks + crack
  S(['..s.s..', '.sSsSs.', 'sSSSSSs', '.sSSSs.', '..s.s..'], { s: 'rgba(28,24,30,0.35)', S: 'rgba(28,24,30,0.55)' }, 26, 34)
  S(['o...', '.o..', '.oo.', '...o', '..o.'], {}, 120, 40)

  // checker floor (rows grow toward the viewer)
  const rows = [[59, 4], [63, 5], [68, 5], [73, 7]]
  rows.forEach(([y, h], r) => {
    for (let x = r % 2 ? -8 : 0, k = 0; x < 128; x += 16, k++) {
      R(x, y, 16, h, k % 2 ? '#6a6670' : '#57535e')
    }
    R(0, y, 128, 1, '#47434d')
  })
  // grime
  ;[[20, 66], [70, 61], [110, 77], [40, 76]].forEach(([x, y]) => R(x, y, 3, 1, '#47434d'))

  // ceiling + pipe
  R(0, 0, 128, 3, '#232c28')
  R(0, 3, 128, 4, O)
  R(0, 4, 128, 2, '#8a9098')
  R(0, 4, 128, 1, '#b9bfc7')
  ;[14, 38, 90, 122].forEach((x) => {
    R(x, 2, 3, 6, O)
    R(x + 1, 3, 1, 4, '#b9bfc7')
  })
  P(30, 8, GOO)
  P(30, 10, GOO_D)

  // --- chalkboard
  R(3, 9, 30, 24, O)
  R(4, 10, 28, 22, '#8a5a3a')
  R(4, 10, 28, 1, '#a8744a')
  R(5, 11, 26, 20, '#263830')
  R(5, 11, 26, 1, '#2f443a')
  const CH = '#e8ecef'
  const CH_F = '#8fa69c'
  // lightbulb doodle
  S(['.ccc.', 'c...c', 'c...c', 'c.y.c', '.c.c.', '.ccc.', '..c..'], { c: CH, y: YEL }, 7, 13)
  // arrow to the machine doodle, zap, then a city in the dark
  R(13, 16, 4, 1, CH)
  P(16, 15, CH)
  P(16, 17, CH)
  S(['ccccc', 'c.c.c', 'ccccc', 'c...c', 'ccccc'], { c: CH }, 18, 14)
  S(['..y', '.y.', 'yyy', '.y.', 'y..'], { y: YEL }, 24, 13)
  S(['.c..c..', '.c.cc.c', 'ccccccc'], { c: CH_F }, 23, 18)
  P(30, 13, '#e86fa0')
  P(30, 14, '#e86fa0')
  P(30, 16, '#e86fa0')
  // scribbled maths
  ;[[7, 22, 5], [14, 22, 3], [19, 22, 6], [7, 25, 8], [17, 25, 2], [21, 25, 7], [7, 28, 3], [12, 28, 6]].forEach(
    ([x, y, w], i) => R(x, y, w, 1, i % 3 === 2 ? CH : CH_F),
  )
  R(13, 21, 1, 3, CH_F)
  R(26, 22, 2, 1, CH)
  R(26, 24, 2, 1, CH)
  // circled "!!"
  S(['.yyyy.', 'y.w.wy', 'y.w.wy', 'y....y', 'y.w.wy', '.yyyy.'], { y: YEL, w: CH }, 22, 25)
  // chalk tray
  R(3, 32, 30, 2, O)
  R(4, 32, 28, 1, '#a8744a')
  R(8, 31, 3, 1, CH)
  R(14, 31, 2, 1, '#e86fa0')
  R(25, 30, 5, 2, '#5a4a6a')
  R(25, 30, 5, 1, '#d8d2c6')

  // --- the machine
  // cables up into the ceiling
  ;[46, 82].forEach((x) => {
    R(x, 6, 3, 14, O)
    R(x + 1, 6, 1, 14, '#8a9098')
  })
  // copper coil towers
  ;[32, 86].forEach((tx) => {
    R(tx, 15, 11, 44, O)
    R(tx + 1, 16, 9, 42, COP)
    for (let y = 17; y < 56; y += 3) {
      R(tx + 1, y, 9, 1, COP_D)
      R(tx + 2, y + 1, 2, 1, COP_L)
    }
    R(tx + 8, 16, 2, 42, 'rgba(43,29,42,0.25)')
    // cap + ball
    R(tx - 1, 12, 13, 4, O)
    R(tx, 13, 11, 2, METAL)
    R(tx, 13, 11, 1, METAL_L)
    D(tx + 5, 9, 2, O)
    R(tx + 4, 8, 3, 3, '#c8ccd6')
    P(tx + 4, 8, '#f4f5f8')
  })
  // main cabinet
  R(41, 19, 47, 40, O)
  R(42, 20, 45, 38, METAL)
  R(42, 20, 45, 1, METAL_L)
  R(84, 21, 3, 37, METAL_D)
  R(42, 34, 45, 1, METAL_D)
  R(42, 35, 45, 1, METAL_L)
  ;[[43, 21], [82, 21], [43, 36], [82, 36], [43, 51], [82, 51]].forEach(([x, y]) => P(x, y, '#c8ccd6'))
  // drooping wires from the towers to the chamber
  S(['oo.......', '.oo......', '..ooo....', '....oooo.', '........o'], {}, 47, 9)
  S(['.......oo', '......oo.', '....ooo..', '.oooo....', 'o........'], {}, 73, 9)
  P(48, 10, '#e2463c')
  P(80, 10, '#3f8fd0')
  // energy chamber on top
  R(53, 3, 23, 4, O)
  R(54, 4, 21, 2, METAL)
  R(54, 4, 21, 1, METAL_L)
  R(55, 7, 19, 9, O)
  R(56, 7, 17, 9, '#1f3a44')
  R(56, 7, 17, 1, '#2a4d5a')
  R(53, 16, 23, 4, O)
  R(54, 17, 21, 2, METAL)
  R(54, 17, 21, 1, METAL_L)
  // electrodes + crackle
  R(57, 9, 2, 5, '#c8ccd6')
  R(70, 9, 2, 5, '#c8ccd6')
  S(['..z...z...', '.zZz.zZz.z', 'zZ.ZzZ.ZzZ', '.z...z..z.'], { z: ZAP, Z: '#ffffff' }, 60, 9)
  R(57, 8, 1, 7, 'rgba(255,255,255,0.35)')
  halo(c, 64, 11, 9, '159,240,255', 0.07)
  // hazard + high voltage plates
  S(HAZARD, { y: YEL }, 44, 11)
  R(76, 10, 8, 10, O)
  R(77, 11, 6, 8, YEL)
  S(BOLT, {}, 77, 11)
  // gauges
  ;[[48, 26], [80, 26]].forEach(([gx, gy], i) => {
    D(gx, gy, 4, O)
    D(gx, gy, 3, '#f3e6cc')
    P(gx + 2, gy - 2, '#e2463c')
    P(gx + 3, gy - 1, '#e2463c')
    P(gx, gy, O)
    if (i) {
      P(gx + 1, gy - 1, O)
      P(gx + 2, gy - 2, O)
    } else {
      P(gx - 1, gy - 1, O)
      P(gx - 2, gy - 1, O)
    }
  })
  // screen with a waveform
  R(55, 21, 19, 11, O)
  R(56, 22, 17, 9, '#13261c')
  S(
    [
      '..g......g.......',
      '.g.g....g.g....g.',
      'g...g..g...g..g.g',
      '.....gg.....gg...',
    ],
    { g: '#7dff8a' },
    56,
    24,
  )
  R(56, 29, 17, 1, 'rgba(125,255,138,0.18)')
  P(57, 23, '#c8ffd0')
  // indicator lights
  ;['#e2463c', YEL, '#7dff8a', ZAP, '#e2463c', YEL, '#7dff8a', ZAP, '#e2463c'].forEach((col, i) => {
    const x = 45 + i * 5
    R(x - 1, 37, 4, 4, O)
    R(x, 38, 2, 2, col)
    P(x, 38, '#ffffff')
  })
  // big red button + knobs (left lower panel)
  R(44, 43, 9, 2, O)
  R(45, 41, 7, 3, O)
  R(46, 42, 5, 2, '#e2463c')
  R(46, 42, 2, 1, '#ff8a7a')
  R(45, 45, 7, 2, STEEL)
  ;[[45, 49], [49, 49]].forEach(([x, y]) => {
    R(x, y, 3, 3, O)
    P(x + 1, y + 1, '#c8ccd6')
  })
  // vent grille (middle)
  for (let y = 43; y < 52; y += 2) R(57, y, 15, 1, METAL_D)
  // THE lever (right lower panel), resting in the OFF position
  R(75, 40, 9, 13, O)
  R(76, 41, 7, 11, STEEL)
  R(79, 42, 1, 9, O)
  P(77, 42, '#7dff8a')
  P(77, 50, '#e2463c')
  R(78, 48, 3, 3, '#8a9098')
  R(80, 49, 6, 2, O)
  R(81, 49, 4, 1, '#c8ccd6')
  R(85, 47, 3, 4, O)
  R(86, 47, 2, 3, '#e2463c')
  P(86, 47, '#ff8a7a')
  // hazard-striped base
  for (let y = 53; y < 58; y++) for (let x = 42; x < 87; x++) P(x, y, (x + y) % 6 < 3 ? YEL : O)
  R(42, 53, 45, 1, O)

  // --- bench with experiments
  const B = 43
  R(0, B + 1, 36, 3, O)
  R(0, B + 2, 35, 1, '#8a5a3a')
  R(0, B + 4, 34, 15, O)
  R(0, B + 4, 33, 14, '#6b4a3a')
  R(16, B + 5, 1, 13, O)
  R(0, B + 5, 33, 1, '#7d5a48')
  ;[[7, B + 10], [24, B + 10]].forEach(([x, y]) => R(x, y, 3, 1, '#c8ccd6'))
  R(0, B + 18, 34, 1, '#3a2a28')
  // pink flask foaming over
  S(ERLEN, { a: GLASS, l: '#e86fa0', L: '#c44c80', w: '#ffffff' }, 2, B - 10)
  S(['.pp..', 'pPpp.', '.ppPp', '..p..'], { p: '#f2a0c8', P: '#ffffff' }, 4, B - 14)
  P(9, B - 17, '#f2a0c8')
  P(3, B - 19, '#f2a0c8')
  // round flask on a stand over a burner
  R(22, B - 18, 1, 18, O)
  R(14, B - 1, 10, 2, O)
  R(15, B - 1, 8, 1, '#8a9098')
  R(15, B - 10, 8, 1, O)
  R(17, B - 16, 3, 4, O)
  P(18, B - 15, GLASS)
  P(18, B - 14, GLASS)
  D(18, B - 9, 3, O)
  D(18, B - 9, 2, '#5fd3e0')
  R(17, B - 10, 1, 1, '#ffffff')
  P(18, B - 18, '#9fe8f0')
  P(17, B - 21, '#9fe8f0')
  P(19, B - 20, '#9fe8f0')
  R(16, B - 4, 5, 4, O)
  R(17, B - 3, 3, 2, '#8a9098')
  P(18, B - 5, '#7ab8ff')
  P(17, B - 6, '#cfe8ff')
  P(18, B - 6, '#7ab8ff')
  // test-tube rack
  ;[['#5fd3e0', 25], ['#b6e85a', 28], ['#f0883a', 31]].forEach(([col, x]) => S(TUBE, { a: GLASS, l: col }, x, B - 9))
  R(24, B - 4, 11, 4, O)
  R(25, B - 3, 9, 2, '#a8744a')
  P(26, B - 11, '#b6e85a')
  P(29, B - 12, '#b6e85a')

  // --- shelves + THE GREEN JAR
  shelf(c, 98, 17, 30, '#6b4a3a', '#8a5a3a', '#4a3028')
  shelf(c, 98, 29, 30, '#6b4a3a', '#8a5a3a', '#4a3028')
  halo(c, 110, 10, 11, '150,255,110', 0.1)
  R(104, 2, 13, 3, O)
  R(105, 3, 11, 1, '#5d6a72')
  R(103, 5, 15, 12, O)
  R(104, 6, 13, 10, '#2f5a33')
  R(104, 8, 13, 8, GOO)
  R(104, 8, 13, 1, GOO_L)
  R(104, 13, 13, 3, GOO_D)
  // something floating in it...
  S(['.dd.', 'dddd', 'dEdE', '.dd.'], { d: '#2f6a2a', E: '#f2ff7a' }, 108, 9)
  ;[[105, 10], [114, 9], [113, 12], [106, 7]].forEach(([x, y]) => P(x, y, GOO_L))
  R(105, 6, 1, 9, 'rgba(255,255,255,0.4)')
  // skull label
  R(111, 11, 7, 5, O)
  R(112, 12, 5, 3, '#e8e2c8')
  S(['.o.o.', '..o..'], {}, 112, 12)
  // ooze on the shelf edge
  R(115, 17, 3, 1, GOO)
  P(116, 18, GOO)
  P(116, 20, GOO_D)
  // other jars + books
  ;[[99, '#a8323a'], [101, '#3f6497'], [103, '#c49a3c']].forEach(([x, col], i) => {
    R(x - 1 + 0, 9 + i, 3, 8 - i, O)
    R(x, 10 + i, 1, 7 - i, col)
  })
  R(119, 10, 5, 7, O)
  R(120, 11, 3, 5, '#8a5236')
  R(120, 9, 3, 1, O)
  D(125, 14, 2, O)
  R(124, 13, 3, 3, GLASS)
  P(125, 14, '#3f6497')
  // lower shelf: eyeball jar, beakers, brain
  R(99, 21, 7, 8, O)
  R(100, 22, 5, 6, '#e8d79a')
  R(101, 24, 3, 3, '#ffffff')
  P(102, 25, '#3f8fd0')
  P(102, 24, O)
  S(ERLEN.slice(3), { a: GLASS, l: '#b6e85a', L: '#7ab83a', w: '#ffffff' }, 107, 22)
  R(117, 20, 9, 9, O)
  R(118, 21, 7, 7, '#cfeef0')
  S(['.bbbb.', 'bBbbBb', 'bbBbbb', '.bbbb.'], { b: '#e8899e', B: '#c45c78' }, 118, 23)
  R(118, 21, 7, 1, '#eafcff')

  // --- tesla coil, arcing at the machine
  R(99, 60, 19, 9, O)
  R(100, 61, 17, 7, STEEL)
  R(100, 61, 17, 1, '#6c7380')
  R(103, 64, 4, 2, YEL)
  P(111, 64, '#e2463c')
  R(104, 40, 9, 21, O)
  R(105, 40, 7, 21, COP)
  for (let y = 41; y < 60; y += 2) R(105, y, 7, 1, COP_D)
  R(106, 40, 1, 20, COP_L)
  R(100, 34, 17, 7, O)
  R(101, 35, 15, 5, '#c8ccd6')
  R(101, 35, 15, 1, '#f4f5f8')
  R(101, 39, 15, 1, '#9aa0aa')
  R(107, 31, 3, 3, O)
  P(108, 32, '#f4f5f8')
  // the arc: coil -> right tower
  S(
    [
      '.........zz.',
      '..zz....z..z',
      '.z..z..z....',
      'z....zz.....',
    ],
    { z: ZAP },
    97,
    33,
  )
  R(97, 35, 1, 1, '#ffffff')
  S(['z.z', '.zZ', 'z..'], { z: ZAP, Z: '#ffffff' }, 117, 31)
  S(['.z', 'z.', '.z'], { z: ZAP }, 108, 27)
  halo(c, 108, 37, 10, '159,240,255', 0.07)

  // --- barrel of goo
  R(118, 47, 10, 21, O)
  R(119, 48, 9, 19, '#3f6497')
  R(119, 48, 2, 19, '#506291')
  R(119, 53, 9, 2, YEL)
  R(119, 60, 9, 2, YEL)
  R(119, 47, 9, 1, GOO)
  S(['.g', 'gg', 'g.', 'g.', 'G.'], { g: GOO, G: GOO_D }, 122, 48)

  // --- floor cables
  const cable = (pts, core) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i]
      const [x2, y2] = pts[i + 1]
      const x = Math.min(x1, x2)
      const y = Math.min(y1, y2)
      R(x - 1, y - 1, Math.abs(x2 - x1) + 3, Math.abs(y2 - y1) + 3, O)
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i]
      const [x2, y2] = pts[i + 1]
      R(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1) + 1, Math.abs(y2 - y1) + 1, core)
    }
  }
  // machine -> coil
  cable([[88, 58], [88, 63], [99, 63]], '#e2463c')
  // machine -> off the left edge
  cable([[44, 59], [44, 63], [36, 63], [36, 69], [0, 69]], YEL)
  // machine -> out the front, right side
  cable([[78, 59], [78, 68], [84, 68], [84, 80]], '#3f8fd0')
  // goo puddle
  S(['..gggg...', '.gGggggg.', 'ggggGggGg', '.ggggggg.'], { g: GOO_D, G: GOO }, 92, 72)
  P(94, 72, GOO_L)
  halo(c, 96, 74, 5, '150,255,110', 0.08)

  // hanging caged bulb
  R(96, 7, 1, 6, O)
  S(['.ooo.', 'oyYyo', 'oYyYo', '.ooo.'], { y: GLOW, Y: GLOW_L }, 94, 13)
  halo(c, 96, 15, 7, '255,213,106', 0.08)

  // cool overall tint
  R(0, 0, 128, 80, 'rgba(40,70,90,0.05)')
}

// ---------------------------------------------------------------- export

const ROOMS = {
  bakery: { draw: drawBakery, label: 'Inside the bakery: a glowing brick oven, shelves of bread, and a bubbling sourdough starter with eyes' },
  lab: { draw: drawLab, label: 'Inside the lab: a huge humming machine, bubbling flasks, a tesla coil and a glowing green jar' },
}

const cache = {}

export function RoomA({ kind }) {
  const room = ROOMS[kind] || ROOMS.bakery
  const key = ROOMS[kind] ? kind : 'bakery'
  if (!cache[key]) {
    const c = canvas()
    room.draw(c)
    cache[key] = c.els
  }
  return <Room label={room.label}>{cache[key]}</Room>
}

export const SPOTS_A = {
  bakery: { x: 62, y: 74 },
  lab: { x: 64, y: 74 },
}
