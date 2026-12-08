// Day 8 pixel art, part B: the stable and power plant interiors, plus the
// giant hamster wheel that backs up the city's grid. Everything is painted
// onto an integer grid first, then flattened into merged horizontal runs.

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

const FONT = {
  A: ['.x.', 'x.x', 'xxx', 'x.x', 'x.x'],
  B: ['xx.', 'x.x', 'xx.', 'x.x', 'xx.'],
  C: ['.xx', 'x..', 'x..', 'x..', '.xx'],
  D: ['xx.', 'x.x', 'x.x', 'x.x', 'xx.'],
  E: ['xxx', 'x..', 'xx.', 'x..', 'xxx'],
  F: ['xxx', 'x..', 'xx.', 'x..', 'x..'],
  H: ['x.x', 'x.x', 'xxx', 'x.x', 'x.x'],
  I: ['xxx', '.x.', '.x.', '.x.', 'xxx'],
  K: ['x.x', 'x.x', 'xx.', 'x.x', 'x.x'],
  L: ['x..', 'x..', 'x..', 'x..', 'xxx'],
  M: ['x.x', 'xxx', 'xxx', 'x.x', 'x.x'],
  N: ['x.x', 'xxx', 'xxx', 'xxx', 'x.x'],
  O: ['.x.', 'x.x', 'x.x', 'x.x', '.x.'],
  P: ['xx.', 'x.x', 'xx.', 'x..', 'x..'],
  R: ['xx.', 'x.x', 'xx.', 'x.x', 'x.x'],
  S: ['.xx', 'x..', '.x.', '..x', 'xx.'],
  T: ['xxx', '.x.', '.x.', '.x.', '.x.'],
  U: ['x.x', 'x.x', 'x.x', 'x.x', 'xxx'],
  W: ['x.x', 'x.x', 'xxx', 'xxx', 'x.x'],
  Y: ['x.x', 'x.x', '.x.', '.x.', '.x.'],
  0: ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'],
  1: ['.x.', 'xx.', '.x.', '.x.', 'xxx'],
  2: ['xx.', '..x', '.x.', 'x..', 'xxx'],
  9: ['xxx', 'x.x', 'xxx', '..x', 'xxx'],
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
function mix(a, b, t) {
  const A = hex(a)
  const B = hex(b)
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

// A paint-by-pixel grid: draw with R / P / S / T / line, tint whole areas,
// then emit() flattens it into as few rects as possible.
function grid(w, h) {
  const g = Array.from({ length: h }, () => new Array(w).fill(null))
  const P = (x, y, c) => {
    if (c && x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c
  }
  const R = (x, y, ww, hh, c) => {
    for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) P(i, j, c)
  }
  // String sprite: '.' = transparent, 'o' = outline.
  const S = (rows, pal, ox, oy) =>
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const ch = row[i]
        if (ch !== '.') P(ox + i, oy + j, ch === 'o' ? O : pal[ch] || '#ff00ff')
      }
    })
  const T = (str, x, y, c) =>
    [...str].forEach((ch, n) => {
      const f = FONT[ch]
      if (f) f.forEach((row, j) => [...row].forEach((b, k) => b === 'x' && P(x + n * 4 + k, y + j, c)))
    })
  const line = (x0, y0, x1, y1, c) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
    for (let s = 0; s <= n; s++) {
      const t = n ? s / n : 0
      P(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), c)
    }
  }
  // fn(x, y) -> [colour, amount] | null, blended into whatever is painted there.
  const tint = (fn) => {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!g[y][x]) continue
        const r = fn(x, y)
        if (r) g[y][x] = mix(g[y][x], r[0], r[1])
      }
  }
  const emit = () => {
    const out = []
    g.forEach((row, y) => {
      let x = 0
      while (x < w) {
        const c = row[x]
        let e = x + 1
        while (e < w && row[e] === c) e++
        if (c) out.push(<rect key={out.length} x={x} y={y} width={e - x} height={1} fill={c} />)
        x = e
      }
    })
    return out
  }
  return { g, P, R, S, T, line, tint, emit }
}

const tw = (str) => str.length * 4 - 1

// Discrete on/off blink overlays (crisp, no fades).
function blinkers(list) {
  return list.map(([x, y, w, h, c, dur, begin, inv], i) => (
    <rect key={`b${i}`} x={x} y={y} width={w} height={h} fill={c} opacity={inv ? 0 : 1}>
      <animate
        attributeName="opacity"
        values={inv ? '0;1' : '1;0'}
        calcMode="discrete"
        dur={`${dur}s`}
        begin={`${begin}s`}
        repeatCount="indefinite"
      />
    </rect>
  ))
}

function Svg({ w, h, label, children }) {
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

// ---------------------------------------------------------------- sprites

const HORSESHOE = ['oo..oo', 'ho..oh', 'ho..oh', 'hhoohh', '.hhhh.']

const LANTERN = [
  '...o...',
  '..o.o..',
  '.ooooo.',
  'oMMMMMo',
  'ooooooo',
  'oMgggMo',
  'oMgwgMo',
  'oMgwgMo',
  'oMgggMo',
  'oMGGGMo',
  'ooooooo',
  '.oMMMo.',
  '..ooo..',
]

const PITCHFORK = [
  '.o...o...o.',
  'omo.omo.omo',
  'omo.omo.omo',
  'omo.omo.omo',
  'omo.omo.omo',
  'omooomooomo',
  'oMmmmmmmmMo',
  '.oooowoooo.',
  '....owo....',
]

const FEDORA = [
  '...ooooo...',
  '..oFFfFFo..',
  '.oFFFFFFFo.',
  '.orrrrrrro.',
  'oFFFFFFFFFo',
  '.ooooooooo.',
]

const MUG = ['.oooo...', 'owwwwoo.', 'owrrwo.o', 'owwwwo.o', 'owwwwoo.', '.oooo...']

const GAUGE = ['..ooo..', '.owwwo.', 'owwwwro', 'owwowro', 'owowwwo', '.owwwo.', '..ooo..']

const KNOB = ['.ooo.', 'orwro', 'orrro', 'orRRo', '.ooo.']

const BIG_BUTTON = ['..ooo..', '.orwro.', 'orrrrro', 'oRRRRRo', 'ooooooo', 'oyoyoyo', 'ooooooo']

const BIG_ZERO = ['.xxx.', 'xx.xx', 'xx.xx', 'xx.xx', 'xx.xx', 'xx.xx', 'xx.xx', 'xx.xx', '.xxx.']

const BOLT_S = ['..oo', '.oo.', 'oooo', '.oo.', 'oo..']

const HAM_BED = [
  '...ooooooooooooooo...',
  '.ooPPPPPPPPPPPPPPPoo.',
  'oPPpppppppppppppppPPo',
  'oPPpppppppppppppppPPo',
  'oPPPpppppppppppppPPPo',
  'oPPPPPPPPPPPPPPPPPPPo',
  '.oDDDDDDDDDDDDDDDDDo.',
  '..ooooooooooooooooo..',
]

const CONE = [
  '.....o.....',
  '....oCo....',
  '....oCo....',
  '...oWWWo...',
  '...oCCCo...',
  '..oCCCCCo..',
  '..oWWWWWo..',
  '.oCCCCCCCo.',
  '.oCcCCCCCo.',
  'ooooooooooo',
  'oDDDDDDDDDo',
  'ooooooooooo',
]

// ---------------------------------------------------------------- stable

const HAY = '#e6c25c'
const HAY_D = '#c49a3c'
const HAY_L = '#f4dc8e'
const TWINE = '#8a5a3a'

function bale(c, x, y, w, h) {
  const { R, P } = c
  R(x, y, w, h, O)
  R(x + 1, y + 1, w - 2, h - 2, HAY)
  R(x + 1, y + 1, w - 2, 1, HAY_L)
  R(x + 1, y + h - 2, w - 2, 1, HAY_D)
  for (let j = y + 2; j < y + h - 2; j++)
    for (let i = x + 1; i < x + w - 1; i++) if ((i * 7 + j * 3) % 9 === 0) P(i, j, HAY_D)
  ;[Math.floor(w / 3), w - 1 - Math.floor(w / 3)].forEach((dx) => R(x + dx, y + 1, 1, h - 2, TWINE))
  // stray straws poking out
  P(x - 1, y + 3, HAY)
  P(x + w, y + 5, HAY)
  P(x + 3, y - 1, HAY)
  P(x + w - 4, y - 1, HAY_D)
}

function tuft(c, x, y, flip) {
  const { P } = c
  P(x, y, HAY)
  P(x + 1, y, HAY_D)
  P(x + (flip ? 2 : -1), y - 1, HAY)
  P(x + 3, y + 1, HAY_L)
}

function drawStable(c) {
  const { R, P, S, T, line, tint } = c
  const WOOD = '#8a5a3a'
  const WOOD_A = '#946240'
  const WOOD_D = '#6e4430'
  const WOOD_DD = '#553222'
  const WOOD_L = '#a8744a'
  const BEAM = '#6a4128'
  const BEAM_L = '#85553a'
  const FLOOR = '#a6763f'
  const FLOOR_L = '#bb8a4e'
  const FLOOR_D = '#7d5430'
  const DOOR = '#a23f36'
  const CREAM = '#e8d2a0'
  const CREAM_D = '#cdb27a'
  const RED_INK = '#a23f36'

  // back wall of vertical planks
  for (let i = 0; i < 16; i++) {
    const x = i * 8
    R(x, 6, 8, 50, i % 2 ? WOOD : WOOD_A)
    R(x, 6, 1, 50, WOOD_DD)
    R(x + 1, 6, 1, 50, i % 2 ? '#93613f' : '#9d6a46')
    const jy = 14 + ((i * 13) % 34)
    R(x + 1, jy, 7, 1, WOOD_DD)
    P(x + 3, jy - 2, '#3e2a22')
    P(x + 3, jy + 2, '#3e2a22')
    if (i % 3 === 1) {
      const ky = 10 + ((i * 7) % 40)
      R(x + 4, ky, 2, 1, WOOD_D)
      P(x + 5, ky + 1, WOOD_DD)
    }
  }
  // skirting shadow where the wall meets the floor
  R(0, 54, 128, 2, WOOD_D)
  R(0, 56, 128, 1, WOOD_DD)
  R(0, 57, 128, 1, O)

  // floorboards
  for (let r = 0, y = 58; y < 80; r++, y += 4) {
    R(0, y, 128, 4, FLOOR)
    R(0, y, 128, 1, FLOOR_D)
    R(0, y + 1, 128, 1, FLOOR_L)
    for (let x = (r * 19) % 31; x < 128; x += 31) {
      R(x, y + 1, 1, 3, FLOOR_D)
      P(x + 2, y + 2, '#5e3e24')
    }
  }

  // ceiling beam + posts with knee braces
  R(0, 0, 128, 7, O)
  R(0, 1, 128, 5, BEAM)
  R(0, 1, 128, 1, BEAM_L)
  R(0, 5, 128, 1, WOOD_DD)
  for (let x = 6; x < 128; x += 20) P(x, 3, '#3e2a22')
  ;[[0, 1], [124, -1]].forEach(([px, dir]) => {
    R(px, 6, 4, 52, O)
    R(px + (dir > 0 ? 0 : 1), 6, 3, 52, BEAM)
    R(px + (dir > 0 ? 1 : 2), 6, 1, 52, BEAM_L)
    for (let t = 0; t < 7; t++) {
      const bx = dir > 0 ? px + 4 + t : px - 1 - t
      R(bx, 7 + t, 1, 3, BEAM)
      P(bx, 7 + t + 3, O)
    }
  })
  // a little cobweb in the top-right corner
  line(116, 7, 123, 14, '#d8d0c8')
  line(119, 7, 123, 11, '#d8d0c8')
  line(116, 10, 120, 7, '#bfb6ae')
  P(121, 9, '#bfb6ae')

  // NO HORSES ALLOWED
  R(6, 9, 41, 16, O)
  R(7, 10, 39, 14, CREAM)
  R(7, 23, 39, 1, CREAM_D)
  R(7, 10, 39, 1, '#f4e4bc')
  T('NO HORSES', 9, 11, RED_INK)
  T('ALLOWED', 13, 17, RED_INK)
  P(8, 11, '#6e5a50')
  P(44, 11, '#6e5a50')

  // stall: posts, top rail, a gate marked OFFICE
  R(5, 27, 4, 33, O)
  R(6, 27, 2, 33, BEAM)
  R(6, 27, 1, 33, BEAM_L)
  R(43, 27, 4, 33, O)
  R(44, 27, 2, 33, BEAM)
  R(44, 27, 1, 33, BEAM_L)
  R(9, 27, 34, 3, O)
  R(9, 28, 34, 1, BEAM_L)
  // shadowy stall with a hay pile and a feed bucket
  R(9, 30, 34, 10, '#5a3826')
  R(9, 30, 34, 1, '#4a2e20')
  R(11, 35, 18, 5, O)
  R(12, 34, 14, 1, O)
  R(12, 35, 16, 5, HAY)
  R(13, 35, 12, 1, HAY_L)
  R(12, 38, 16, 2, HAY_D)
  P(15, 33, HAY)
  P(22, 33, HAY_L)
  P(19, 36, HAY_D)
  R(32, 34, 8, 6, O)
  R(33, 35, 6, 5, '#8a9098')
  R(33, 35, 6, 1, '#c3c8d2')
  R(33, 37, 6, 1, '#6e727c')
  line(32, 33, 35, 31, O)
  line(39, 33, 36, 31, O)
  // gate
  R(9, 40, 34, 20, O)
  R(10, 41, 32, 18, TRIM)
  R(12, 43, 28, 15, DOOR)
  R(12, 43, 28, 1, '#7a2c28')
  for (let t = 0; t < 15; t++) {
    const d = Math.round((t * 27) / 14)
    R(12 + d, 43 + t, 1, 1, TRIM)
    R(39 - d, 43 + t, 1, 1, TRIM)
  }
  R(13, 46, 26, 7, O)
  R(14, 47, 24, 5, CREAM)
  R(14, 51, 24, 1, CREAM_D)
  T('OFFICE', 15, 47, '#4b4a5c')
  P(26, 45, '#6e5a50')
  P(41, 50, '#3e2a22')

  // lucky horseshoe + leaning pitchfork
  S(HORSESHOE, { h: '#c3c8d2' }, 50, 12)
  P(52, 11, '#6e5a50')
  S(PITCHFORK, { m: '#c3c8d2', M: '#8a9098', w: '#c9a26a' }, 48, 20)
  R(52, 29, 3, 31, O)
  R(53, 29, 1, 31, '#c9a26a')
  R(53, 40, 1, 1, '#a07c48')
  R(53, 47, 1, 1, '#a07c48')

  // window onto the snowy night
  R(60, 10, 17, 16, O)
  R(61, 11, 15, 14, DARK)
  R(61, 11, 15, 2, DARK_L)
  R(61, 21, 15, 4, SNOW_S)
  R(61, 20, 6, 1, SNOW_S)
  R(70, 20, 6, 1, SNOW_S)
  R(61, 22, 15, 3, SNOW)
  R(63, 13, 2, 2, '#f6efc8')
  P(63, 13, DARK)
  ;[[71, 13], [74, 16], [66, 18], [62, 17], [72, 19]].forEach(([x, y]) => P(x, y, '#ffffff'))
  R(68, 11, 1, 14, O)
  R(61, 17, 15, 1, O)
  R(59, 26, 19, 2, O)
  R(60, 26, 17, 1, CREAM)
  R(60, 25, 3, 1, SNOW)
  R(73, 25, 3, 1, SNOW)

  // certificate of humanity (signed with a hoofprint)
  R(83, 9, 27, 20, O)
  R(84, 10, 25, 18, '#d9a83a')
  R(84, 10, 25, 1, '#f2d06a')
  R(84, 27, 25, 1, '#a8782a')
  R(86, 12, 21, 14, O)
  R(87, 13, 19, 12, '#f4ecd8')
  R(89, 14, 15, 1, '#b8a888')
  T('HUMAN', 87, 16, '#3c2f4a')
  R(88, 22, 6, 1, '#b8a888')
  R(97, 22, 7, 1, '#b8a888')
  S(['o..o', 'o..o', '.oo.'], {}, 89, 23)
  R(101, 23, 3, 2, '#c8403c')
  P(102, 23, '#e8897e')
  P(100, 25, '#c8403c')
  P(104, 25, '#c8403c')
  P(96, 8, '#6e5a50')

  // tiny desk with a tie, an inkpot and a mug of something hot
  R(84, 43, 23, 3, O)
  R(85, 44, 21, 1, WOOD_L)
  R(86, 46, 3, 13, O)
  R(87, 46, 1, 13, WOOD)
  R(102, 46, 3, 13, O)
  R(103, 46, 1, 13, WOOD)
  R(89, 46, 13, 5, O)
  R(90, 46, 11, 4, WOOD_D)
  R(94, 47, 3, 1, '#c3a24a')
  // the tie, draped over the edge
  R(88, 41, 9, 2, O)
  R(89, 41, 7, 1, '#a8423c')
  R(91, 43, 3, 9, O)
  R(92, 43, 1, 8, '#a8423c')
  R(91, 52, 3, 1, O)
  P(92, 45, '#f1e8da')
  P(92, 48, '#f1e8da')
  P(89, 41, '#f1e8da')
  // inkpot + quill
  R(86, 39, 4, 4, O)
  R(87, 40, 2, 2, '#3c2f4a')
  line(88, 39, 91, 34, '#f4ecd8')
  P(90, 35, '#d8d0c8')
  // mug + steam
  S(MUG, { w: '#f1e8da', r: '#a23f36' }, 98, 37)
  P(100, 35, '#f6f3ec')
  P(101, 34, '#f6f3ec')
  P(100, 33, '#f6f3ec')

  // coat rack with a fedora and a striped scarf
  R(112, 17, 4, 40, O)
  R(113, 17, 2, 40, WOOD_L)
  R(114, 17, 1, 40, WOOD)
  R(108, 56, 12, 3, O)
  R(109, 57, 10, 1, WOOD)
  R(108, 21, 4, 2, O)
  R(116, 21, 4, 2, O)
  R(107, 20, 1, 2, O)
  R(120, 20, 1, 2, O)
  S(FEDORA, { F: '#4b4a5c', f: '#6a6880', r: '#a8423c' }, 109, 12)
  R(108, 23, 3, 14, O)
  for (let y = 23; y < 36; y++) P(109, y, (y >> 1) % 2 ? '#e2463c' : '#f1e8da')
  R(107, 36, 5, 2, O)
  P(108, 36, '#e2463c')
  P(110, 36, '#f1e8da')

  // hay bales (front left) and loose hay everywhere
  bale(c, 10, 55, 18, 11)
  bale(c, 2, 65, 18, 12)
  bale(c, 19, 65, 18, 12)
  ;[[40, 62], [47, 70], [80, 66], [86, 73], [44, 76], [76, 77], [112, 61], [58, 60]].forEach(([x, y], i) =>
    tuft(c, x, y, i % 2),
  )
  ;[[30, 58], [33, 59], [39, 59], [6, 60]].forEach(([x, y]) => R(x, y, 3, 1, HAY_D))

  // water trough with ice floating in it
  R(92, 64, 34, 3, O)
  R(93, 65, 32, 1, WOOD_L)
  R(94, 67, 30, 9, O)
  R(95, 67, 28, 8, WOOD)
  R(95, 67, 28, 1, '#4f8ec0')
  R(95, 68, 28, 1, WOOD_D)
  ;[101, 109, 117].forEach((x) => R(x, 68, 1, 7, WOOD_DD))
  R(95, 70, 28, 1, '#8a9098')
  R(95, 73, 28, 1, '#8a9098')
  R(93, 64, 32, 1, O)
  R(94, 64, 30, 1, '#6fb0e0')
  R(97, 64, 3, 1, '#ffffff')
  R(108, 64, 2, 1, '#eaf6ff')
  R(117, 64, 4, 1, '#ffffff')
  R(96, 76, 3, 2, O)
  R(119, 76, 3, 2, O)
  R(103, 63, 2, 1, '#dff5ff')

  // light: warm lantern glow, slightly darker corners
  const LX = 81
  const LY = 21
  tint((x, y) => {
    const d = Math.hypot(x + 0.5 - LX, (y + 0.5 - LY) * 1.1)
    if (d < 9) return [GLOW, 0.32]
    if (d < 16) return [GLOW, 0.2]
    if (d < 26) return [GLOW, 0.1]
    const e = Math.hypot((x - 64) / 64, (y - 40) / 40)
    if (e > 1.15) return [O, 0.18]
    if (e > 0.95) return [O, 0.08]
    return null
  })

  // the lantern itself, on its chain
  R(81, 7, 1, 6, '#6e5a50')
  S(LANTERN, { M: '#8a6a3a', g: GLOW, w: '#ffffff', G: GLOW_D }, 78, 12)
}

// ---------------------------------------------------------------- power plant

function drawPlant(c) {
  const { R, P, S, T, line, tint } = c
  const M = '#8e929b'
  const M_L = '#a9adb6'
  const M_D = '#767a84'
  const M_DD = '#5c606a'
  const PIPE = '#b9bfc7'
  const PIPE_L = '#dfe3e8'
  const PIPE_D = '#8a9098'
  const CONS = '#5f8a7a'
  const CONS_L = '#7aa594'
  const CONS_D = '#4a6e62'
  const INK = '#2b3a52'

  // riveted wall panels
  R(0, 10, 128, 40, M)
  for (let x = 0; x < 128; x += 16) {
    R(x, 10, 1, 40, M_DD)
    R(x + 1, 10, 1, 40, M_L)
    R(x + 13, 10, 3, 40, M_D)
    ;[12, 27, 33, 47].forEach((y) => {
      P(x + 3, y, M_DD)
      P(x + 12, y, M_DD)
      P(x + 3, y - 1, M_L)
      P(x + 12, y - 1, M_L)
    })
  }
  R(0, 30, 128, 1, M_DD)
  R(0, 31, 128, 1, M_L)
  // grime streaks
  ;[[22, 31, 6], [58, 12, 9], [90, 31, 5], [118, 14, 8]].forEach(([x, y, h]) => R(x, y, 1, h, M_D))

  // hazard-striped skirting
  R(0, 49, 128, 1, O)
  for (let y = 50; y < 55; y++) for (let x = 0; x < 128; x++) P(x, y, (((x - y) % 6) + 6) % 6 < 3 ? YEL : O)
  R(0, 55, 128, 1, O)

  // diamond-plate floor
  R(0, 56, 128, 24, '#5d616b')
  R(0, 56, 128, 1, '#3e4250')
  R(0, 57, 128, 1, '#4e525c')
  for (let y = 59; y < 80; y++)
    for (let x = 0; x < 128; x++) {
      if ((x % 4 === 1 && y % 4 === 1) || (x % 4 === 3 && y % 4 === 3)) P(x, y, '#767a84')
    }
  ;[32, 64, 96].forEach((x) => R(x, 58, 1, 22, '#4a4e58'))
  R(0, 68, 128, 1, '#4a4e58')
  // painted safety line + hazard zone around the wheel
  R(0, 61, 74, 1, YEL)
  for (let x = 76; x < 128; x++) P(x, 61, ((x >> 1) % 2 ? YEL : O))
  for (let y = 61; y < 80; y++) P(76, y, ((y >> 1) % 2 ? YEL : O))
  // oil stain
  R(44, 72, 7, 2, '#4a4e58')
  R(46, 71, 4, 1, '#4a4e58')
  P(47, 72, '#7a7f9a')

  // ceiling and its plumbing
  R(0, 0, 128, 10, '#45495a')
  R(0, 9, 128, 1, O)
  R(0, 2, 128, 5, O)
  R(0, 3, 128, 3, PIPE)
  R(0, 3, 128, 1, PIPE_L)
  R(0, 5, 128, 1, PIPE_D)
  ;[20, 52, 84, 116].forEach((x) => {
    R(x, 1, 4, 7, O)
    R(x + 1, 2, 2, 5, PIPE_D)
    R(x + 1, 2, 1, 1, PIPE_L)
  })
  R(0, 7, 128, 1, '#c9503c')
  R(0, 8, 128, 1, '#8f3428')

  // vertical yellow pipe with a valve wheel
  R(74, 10, 4, 46, O)
  R(75, 10, 1, 46, '#f5d76e')
  R(76, 10, 1, 46, '#e0b03a')
  ;[30, 46].forEach((y) => R(73, y, 6, 2, O))
  S(['..ooo..', '.oRRRo.', 'oRo.oRo', 'oR.o.Ro', 'oRo.oRo', '.oRRRo.', '..ooo..'], { R: '#d8574c' }, 72, 14)

  // DAYS SINCE LAST BLACKOUT: 0
  R(2, 12, 70, 17, O)
  R(3, 13, 68, 15, '#ece6d2')
  R(3, 27, 68, 1, '#cfc7ae')
  R(3, 13, 68, 1, '#fbf7ea')
  T('DAYS SINCE', 5, 14, INK)
  T('LAST BLACKOUT', 5, 21, INK)
  R(59, 14, 11, 13, O)
  R(60, 15, 9, 11, '#2a2342')
  S(BIG_ZERO.map((r) => r.replace(/x/g, 'r')), { r: '#e2463c' }, 62, 16)
  R(60, 20, 1, 1, '#4a4366')
  R(68, 20, 1, 1, '#4a4366')
  P(4, 14, M_DD)
  P(69, 26, M_DD)

  // control panel
  R(2, 31, 33, 14, O)
  R(3, 32, 31, 12, CONS)
  R(3, 32, 31, 1, CONS_L)
  R(32, 32, 2, 12, CONS_D)
  // dead-flat oscilloscope
  R(5, 33, 13, 9, O)
  R(6, 34, 11, 7, '#1d3a2c')
  for (let y = 35; y < 41; y += 2) R(6, y, 11, 1, '#16301f')
  R(6, 37, 11, 1, '#7cf08a')
  P(6, 34, '#3a6a4c')
  S(GAUGE, { w: '#f1ede0', r: '#e2463c' }, 19, 34)
  S(GAUGE, { w: '#f1ede0', r: '#e2463c' }, 26, 34)
  R(20, 42, 5, 1, CONS_D)
  R(27, 42, 5, 1, CONS_D)
  // desk ledge
  R(1, 44, 35, 3, O)
  R(2, 45, 33, 1, CONS_L)
  // lower cabinet
  R(2, 47, 33, 12, O)
  R(3, 47, 31, 11, CONS_D)
  R(32, 47, 2, 11, '#3e5c52')
  const LIGHTS = ['#e2463c', '#7cf08a', YEL, '#7cf08a', '#e2463c']
  ;[49, 52].forEach((y, r) =>
    LIGHTS.forEach((col, i) => {
      R(4 + i * 4, y, 3, 3, O)
      P(5 + i * 4, y + 1, r === 1 && i % 2 ? '#2a3a34' : col)
    }),
  )
  S(BIG_BUTTON, { r: '#e2463c', R: '#a8322c', w: '#ffb0a8', y: YEL }, 24, 49)
  R(4, 56, 18, 1, '#3e5c52')
  R(4, 57, 18, 1, '#2f4a42')

  // the big lever (stuck in UP)
  R(35, 49, 8, 10, O)
  R(36, 50, 6, 8, M_D)
  R(36, 50, 6, 1, M_L)
  for (let x = 36; x < 42; x++) P(x, 56, x % 2 ? YEL : O)
  R(38, 51, 2, 4, O)
  R(37, 37, 3, 15, O)
  R(38, 37, 1, 14, PIPE_L)
  S(KNOB, { r: '#e2463c', R: '#a8322c', w: '#ffb0a8' }, 36, 33)

  // memorial plaque and the empty hamster bed
  R(44, 31, 30, 14, O)
  R(45, 32, 28, 12, '#c9a24a')
  R(45, 32, 28, 1, '#e8c86a')
  R(45, 43, 28, 1, '#9a7a30')
  T('RETIRED', 46, 33, '#4a3418')
  T('2019', 52, 39, '#4a3418')
  S(HAM_BED, { P: '#b9788a', p: '#e2b8c0', D: '#8e5466' }, 47, 51)
  // tiny pillow, folded blanket, a wilted flower
  R(50, 52, 5, 2, '#f6f3ec')
  R(50, 54, 5, 1, '#d8d0c8')
  R(57, 54, 7, 2, '#7a9ad0')
  R(57, 55, 7, 1, '#5a7ab0')
  // dusty empty bowl with one sad seed
  R(68, 56, 6, 3, O)
  R(69, 56, 4, 1, '#8a9098')
  R(69, 57, 4, 1, '#c3c8d2')
  P(70, 55, '#4a3b2a')
  // cobweb across the bed
  line(47, 50, 51, 52, '#d8dce4')
  line(48, 53, 50, 50, '#d8dce4')

  // BACKUP sign hanging over the wheel
  R(88, 10, 1, 2, O)
  R(114, 10, 1, 2, O)
  R(83, 12, 37, 11, O)
  R(84, 13, 35, 9, YEL)
  R(84, 13, 35, 1, '#f8d968')
  R(84, 21, 35, 1, '#c9971e')
  T('BACKUP', 90, 15, O)
  S(BOLT_S, {}, 85, 15)
  S(BOLT_S, {}, 114, 15)

  // junction box where the wheel's cable meets the wall
  R(124, 50, 4, 8, O)
  R(125, 51, 3, 6, M_D)
  R(125, 51, 3, 1, M_L)
  R(126, 10, 1, 40, '#3a3442')
  R(127, 10, 1, 40, '#5c5468')

  // traffic cone and a dropped wrench
  S(CONE, { C: '#f28a2a', c: '#ffb46a', W: '#f6f3ec', D: '#3e4250' }, 56, 65)
  R(36, 75, 7, 2, O)
  R(37, 75, 5, 1, PIPE)
  S(['oo', '.o', 'oo'], {}, 42, 74)
  R(35, 74, 2, 4, O)

  // lighting: cool overhead lamps, gloomier corners
  tint((x, y) => {
    const a = Math.hypot((x - 30) / 1.3, y - 14)
    const b = Math.hypot((x - 100) / 1.3, y - 14)
    const d = Math.min(a, b)
    if (d < 10) return ['#f4f8ff', 0.18]
    if (d < 20) return ['#f4f8ff', 0.08]
    const e = Math.hypot((x - 64) / 64, (y - 40) / 40)
    if (e > 1.15) return [O, 0.22]
    if (e > 0.95) return [O, 0.1]
    return null
  })

  // caged lamps in the ceiling
  ;[27, 97].forEach((x) => {
    R(x, 8, 7, 4, O)
    R(x + 1, 9, 5, 2, '#fff7d8')
    R(x + 2, 9, 1, 1, '#ffffff')
    P(x + 3, 10, O)
    P(x + 1, 11, O)
    P(x + 5, 11, O)
  })
}

const PLANT_BLINKS = [
  [5, 50, 1, 1, '#2a3a34', 1.2, 0],
  [13, 50, 1, 1, '#2a3a34', 0.8, 0.3],
  [9, 53, 1, 1, '#7cf08a', 1.6, 0.5],
  [21, 53, 1, 1, '#2a3a34', 0.6, 0.1],
  [6, 37, 11, 1, '#1d3a2c', 2.4, 1.0],
  [62, 16, 5, 9, '#2a2342', 1.0, 0, true],
]

const STABLE_BLINKS = [
  [81, 18, 1, 2, GLOW_L, 0.7, 0],
  [80, 17, 1, 1, GLOW, 1.1, 0.4],
]

// ---------------------------------------------------------------- rooms

const ROOMS = {
  stable: { draw: drawStable, label: "Inside Dave's stable", blinks: STABLE_BLINKS },
  plant: { draw: drawPlant, label: 'Inside the power plant', blinks: PLANT_BLINKS },
}
const roomCache = {}

export function RoomB({ kind }) {
  const k = ROOMS[kind] ? kind : 'stable'
  if (!roomCache[k]) {
    const c = grid(128, 80)
    ROOMS[k].draw(c)
    roomCache[k] = c.emit()
  }
  return (
    <Svg w={128} h={80} label={ROOMS[k].label}>
      {roomCache[k]}
      {blinkers(ROOMS[k].blinks)}
    </Svg>
  )
}

export const SPOTS_B = {
  stable: { x: 64, y: 74 },
  plant: { x: 22, y: 74 },
}

// ---------------------------------------------------------------- hamster wheel

export const WHEEL_SIZE = { w: 48, h: 52 }
export const WHEEL_SPOT = { x: 102, y: 76 }
export const WHEEL_RUNNER = { x: 24, y: 38 }

const W_CX = 24
const W_CY = 22
const wheelCache = []

function drawWheel(frame) {
  const c = grid(WHEEL_SIZE.w, WHEEL_SIZE.h)
  const { R, P, S, line } = c
  const MET = '#a9adb6'
  const MET_L = '#d5d9e0'
  const MET_D = '#767a84'
  const rot = (frame % 4) * 11.25

  // A-frame stand behind the wheel
  const leg = (x0, x1) => {
    line(x0 - 1, W_CY, x1 - 1, 46, O)
    line(x0 + 1, W_CY, x1 + 1, 46, O)
    line(x0, W_CY, x1, 46, MET_D)
  }
  leg(22, 8)
  leg(25, 39)

  // rim, running track with rungs, inner lip
  for (let y = 0; y < 46; y++)
    for (let x = 0; x < 48; x++) {
      const dx = x + 0.5 - W_CX
      const dy = y + 0.5 - W_CY
      const d = Math.hypot(dx, dy)
      if (d >= 21) continue
      if (d >= 20) P(x, y, O)
      else if (d >= 19) P(x, y, dx + dy < -4 ? MET_L : dx + dy > 6 ? MET_D : MET)
      else if (d >= 17.5) {
        const a = (((Math.atan2(dy, dx) * 180) / Math.PI - rot) % 22.5 + 22.5) % 22.5
        P(x, y, a < 5 ? MET_L : '#5c606a')
      } else if (d >= 16.5) P(x, y, O)
    }

  // spokes (8, stepping 11.25 degrees per frame)
  for (let k = 0; k < 8; k++) {
    const a = ((rot + k * 45) * Math.PI) / 180
    const x0 = W_CX - 0.5 + Math.cos(a) * 3
    const y0 = W_CY - 0.5 + Math.sin(a) * 3
    const x1 = W_CX - 0.5 + Math.cos(a) * 16
    const y1 = W_CY - 0.5 + Math.sin(a) * 16
    line(Math.round(x0), Math.round(y0) + 1, Math.round(x1), Math.round(y1) + 1, O)
    line(Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1), MET)
  }

  // hub
  R(21, 19, 6, 6, O)
  R(22, 20, 4, 4, MET)
  R(22, 20, 2, 1, MET_L)
  R(23, 21, 2, 2, YEL)
  P(23, 21, '#f8d968')
  P(23 + (frame % 2), 22 - (frame % 2), O)

  // riveted plinth with hazard stripes and a bolt plate
  R(2, 45, 44, 7, O)
  R(3, 46, 42, 5, '#8e929b')
  R(3, 46, 42, 1, MET_L)
  for (let x = 3; x < 45; x++) {
    P(x, 48, ((x + 0) >> 1) % 2 ? YEL : O)
    P(x, 49, ((x + 1) >> 1) % 2 ? YEL : O)
  }
  R(3, 50, 42, 1, MET_D)
  ;[5, 42].forEach((x) => P(x, 47, '#5c606a'))
  R(20, 45, 8, 7, O)
  R(21, 46, 6, 5, YEL)
  S(['..o', '.o.', 'ooo', '.o.', 'o..'], {}, 22, 46)

  // power cable out to the wall
  R(45, 47, 3, 2, '#3a3442')
  R(46, 30, 2, 19, '#3a3442')
  R(46, 30, 1, 19, '#5c5468')
  R(45, 30, 1, 3, O)

  return c.emit()
}

export function HamsterWheel({ frame = 0 }) {
  const f = ((frame % 4) + 4) % 4
  if (!wheelCache[f]) wheelCache[f] = drawWheel(f)
  return (
    <Svg w={WHEEL_SIZE.w} h={WHEEL_SIZE.h} label="A giant hamster wheel generator">
      {wheelCache[f]}
    </Svg>
  )
}
