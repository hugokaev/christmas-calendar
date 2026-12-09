// Day 9 pixel art for the interface: portraits for the dialogue box
// and badges for the four wards. String grids become crisp SVG rects,
// the same way day 8 does it.
//
// Lowercase filename, so index.js does not read it as a day.

const O = '#120d16'

function runs(rows, palette) {
  const out = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      let e = x + 1
      while (e < row.length && row[e] === ch) e++
      if (ch !== '.') {
        out.push(
          <rect key={`${y}-${x}`} x={x} y={y} width={e - x} height={1} fill={palette[ch] || '#ff00ff'} />,
        )
      }
      x = e
    }
  })
  return out
}

function Pix({ w, h, label, className, children }) {
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={label}
      className={className}
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      {children}
    </svg>
  )
}

// ── a chicken head, 16 x 16, facing right ─────────────────────────

const HEAD = [
  '...c..c..c......',
  '..ccc.ccc.cc....',
  '..ooooooooo.....',
  '.obbbbbbbbbo....',
  'obbbbbbbbbbbo...',
  'obbwwwwbbbbbo...',
  'obbwwppbbbbboo..',
  'obbwwppbbbbbkkko',
  'obbwwwwbbbbbkko.',
  'obbbbbbbbbbbo...',
  '.obbbbbbbbbccc..',
  '..obbbbbbbocco..',
  '...oBBBBBo......',
  '....oBBBo.......',
  '....oBBBo.......',
  '.....ooo........',
]

const HAT = [
  '................',
  '.....ooooo......',
  '....ohhhhho.....',
  '....ohhhhho.....',
  '..ooohhhhhooo...',
  '..ohhhhhhhhho...',
  '..ooooooooooo...',
]

// a wolf head, for the ambush
const WOLF = [
  '..o..........o..',
  '.oko........oko.',
  '.okko......okko.',
  '.okkko....okkko.',
  '.okkbbooooobbko.',
  '..obbbbbbbbbbo..',
  '.obbbbbbbbbbbbo.',
  'obbbwwobbobwwbbo',
  'obbbwpobbobpwbbo',
  'obbbbbobbobbbbbo',
  '.obbbbbbbbbbbbo.',
  '..obbbkkkkbbbo..',
  '...obkwkwkwkbo..',
  '....obkkkkkbo...',
  '.....obbbbbo....',
  '......ooooo.....',
]

export const FACES = {
  player: { b: '#dfe6f2', B: '#9fb0cc', c: '#e2463c', k: '#f5b63c', p: '#1b2340' },
  pip: { b: '#f2efe4', B: '#c9c3b0', c: '#e2463c', k: '#f0b03c', p: '#2b1d2a', h: '#5b8f4a' },
  gordon: { b: '#cbb08a', B: '#9b8260', c: '#d8453f', k: '#f0b03c', p: '#2b1d2a' },
  elder: { b: '#e3c27a', B: '#b0904f', c: '#d8453f', k: '#f0b03c', p: '#2b1d2a', h: '#5b3a29' },
  witch: { b: '#2f6f5b', B: '#1d4a3c', c: '#7bf0b8', k: '#f0b03c', p: '#0c241d', h: '#14312a' },
  smith: { b: '#b05a34', B: '#7e3a21', c: '#e2463c', k: '#f0b03c', p: '#2b1d2a' },
  ghost: { b: '#8fa6d8', B: '#6579a8', c: '#bcd4ff', k: '#cfd8ea', p: '#1b2340' },
  wolves: { b: '#3a3f52', B: '#232736', c: '#525a73', k: '#232736', p: '#ffd34a' },
  boss: { b: '#2a1020', B: '#1a0a14', c: '#6e1424', k: '#c98b28', p: '#ff5244' },
}

/** The head in the dialogue box. `talking` opens the beak a pixel. */
export function Portrait({ who, talking }) {
  const pal = { o: O, w: who === 'wolves' ? '#ffd34a' : '#ffffff', ...(FACES[who] || FACES.player) }
  const base = who === 'wolves' ? WOLF : HEAD
  const rows = talking && who !== 'wolves'
    ? base.map((r, i) => (i === 8 ? 'obbwwwwbbbbb.kko' : r))
    : base
  return (
    <Pix w={16} h={16} label={who}>
      {runs(rows, pal)}
      {pal.h ? <g transform="translate(0,-5)">{runs(HAT, { o: O, h: pal.h })}</g> : null}
    </Pix>
  )
}

// ── ward badges, 11 x 11 ──────────────────────────────────────────

const BADGES = {
  VALE: [
    '..ooooooo..',
    '.oaaaaaaao.',
    '.oaAaaaAao.',
    '.oaaaaaaao.',
    '.oaaAAAaao.',
    '.oaaaAaaao.',
    '..oaaaaao..',
    '...oaaaao..',
    '....oaao...',
    '.....oo....',
    '...........',
  ],
  EMBERS: [
    '.....o.....',
    '....oao....',
    '...oaAao...',
    '...oaAao...',
    '..oaAAAao..',
    '..oaAbAao..',
    '.oaAAbAAao.',
    '.oaAbbbAao.',
    '.oaaAbAaao.',
    '..oaaaaao..',
    '...ooooo...',
  ],
  IRON: [
    '...........',
    '..ooooooo..',
    '.oaaaaaaao.',
    'oaAAaaaaAao',
    'oaaaaaaaaao',
    '.ooaaaaaoo.',
    '...oaaao...',
    '...oaaao...',
    '..oaaaaao..',
    '.ooooooooo.',
    '...........',
  ],
  STILLNESS: [
    '.ooooooooo.',
    '.oaaaaaaao.',
    '..oaAAAao..',
    '...oaAao...',
    '....oao....',
    '....oao....',
    '...oaAao...',
    '..oaAAAao..',
    '.oaAAAAAao.',
    '.oaaaaaaao.',
    '.ooooooooo.',
  ],
}

const WARD_PAL = {
  VALE: { a: '#e3c27a', A: '#fff0c0', b: '#fff0c0' },
  EMBERS: { a: '#e2463c', A: '#ff9c3c', b: '#fff0c0' },
  IRON: { a: '#8a94a8', A: '#d7dde8', b: '#ffffff' },
  STILLNESS: { a: '#6d86c4', A: '#dbe7ff', b: '#ffffff' },
}

export function Ward({ id, lit }) {
  const pal = { o: O, ...WARD_PAL[id] }
  const dull = { o: O, a: '#4a4a55', A: '#5e5e6b', b: '#6a6a78' }
  return <Pix w={11} h={11} label={id}>{runs(BADGES[id], lit ? pal : dull)}</Pix>
}

/** One of Malakar's three rings of comfort. */
const RING = [
  '..ooooo..',
  '.oaaaaao.',
  'oaa...aao',
  'oa.....ao',
  'oa.....ao',
  'oa.....ao',
  'oaa...aao',
  '.oaaaaao.',
  '..ooooo..',
]

export function Ring({ broken }) {
  const rows = broken
    ? RING.map((r, i) => (i === 3 || i === 4 ? r.slice(0, 2) + '.......' : r))
    : RING
  return <Pix w={9} h={9} label="ring">{runs(rows, { o: O, a: broken ? '#4a4a55' : '#ff6a5a' })}</Pix>
}

// ── the Chicken Hero's Sword ──────────────────────────────────────
// A 16×16 blade: steel with a lit edge, gold crossguard, a wrapped
// grip and a feathered pommel, because the hero is a chicken.
const SWORD = [
  '..............s.',
  '.............soo',
  '............sll.',
  '...........sll..',
  '..........sll...',
  '.........sll....',
  '........sll.....',
  '.......sll......',
  '..g...sll.......',
  '.ggg.sll........',
  '..gggll.........',
  '.wgggg..........',
  'fwwg.g..........',
  'ffw.............',
  'ff..............',
  '.f..............',
]

export function Sword() {
  return (
    <Pix w={16} h={16} label="the Chicken Hero's Sword">
      {runs(SWORD, {
        s: '#f2f6ff',   // the lit edge
        l: '#9aa8c4',   // the blade
        o: '#f2f6ff',   // the tip's spark
        g: '#f5b700',   // the crossguard
        w: '#8a5a32',   // the wrapped grip
        f: '#fffdf6',   // the feather on the pommel
      })}
    </Pix>
  )
}
