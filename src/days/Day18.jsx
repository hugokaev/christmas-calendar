// Day 18 — presents under the tree.
//
// A Christmas tree with presents around its foot. Each present holds one
// challenge; opening it shows the challenge on a card.
//
// THE CHALLENGES
//
// They come from the day's saved content (Editor -> 18 December -> Edit),
// in the structured-data box. Never put them in this file: the code is
// readable on GitHub. The shape is:
//
//   {
//     "challenges": [
//       { "title": "...", "text": "..." },
//       { "title": "...", "text": "..." }
//     ]
//   }
//
// One present is drawn per entry, in order, so there can be as many as
// you like. Either of title or text can be left out, and an entry can
// also be plain text: "challenges": ["...", "..."]. For a new line inside
// a text, write \n.
//
// The Title and Text boxes in the editor are optional. If filled in, they
// show above the tree for everyone, before any present is opened.
import { useFadeIn } from './gabriel-fade-in.js'
import { useEffect, useRef, useState } from 'react'
import './Day18.css'

// ── Reading the saved content ───────────────────────────────────────

function asText(value) {
  if (typeof value === 'string') return value.trim()
  return typeof value === 'number' ? String(value) : ''
}

// Whatever was saved -> [{ title, text }], leaving out anything blank.
function readChallenges(data) {
  const list = Array.isArray(data?.challenges) ? data.challenges : []
  return list
    .map((entry) =>
      entry !== null && typeof entry === 'object'
        ? { title: asText(entry.title), text: asText(entry.text) }
        : { title: '', text: asText(entry) },
    )
    .filter(({ title, text }) => title || text)
}

// ── The tree, worked out pixel by pixel ─────────────────────────────

const TREE_W = 64
const TREE_H = 86

// Each tier of branches: where it starts and ends, and how wide it gets.
const TIERS = [
  { top: 9, bottom: 30, from: 1, to: 14 },
  { top: 22, bottom: 49, from: 5, to: 22 },
  { top: 39, bottom: 72, from: 10, to: 30 },
]

// The bottom edge of a tier hangs in points, lowest in the middle.
function tierBottom(tier, x) {
  const fromMiddle = Math.abs(x - 31.5)
  const points = [0, 1, 2, 3, 2, 1][(x + 64) % 6]
  return tier.bottom - points - Math.floor((fromMiddle / tier.to) ** 2 * 4)
}

function inTier(tier, x, y) {
  if (y < tier.top || y > tierBottom(tier, x)) return false
  const along = (y - tier.top) / (tier.bottom - tier.top)
  return Math.abs(x - 31.5) <= tier.from + (tier.to - tier.from) * along
}

function buildTree() {
  const grid = Array.from({ length: TREE_H }, () => Array(TREE_W).fill(null))
  const put = (x, y, colour) => {
    if (grid[y]?.[x] !== undefined) grid[y][x] = colour
  }
  const box = (x, y, w, h, colour) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, colour)
  }

  // Trunk and pot.
  box(28, 66, 8, 11, '#3b2412')
  box(29, 66, 3, 11, '#6b4020')
  box(21, 75, 22, 4, '#3a1010')
  box(22, 76, 20, 2, '#b93a32')
  box(22, 76, 7, 1, '#dc6a55')
  for (let y = 79; y < 85; y++) {
    const inset = 23 + Math.floor((y - 79) / 3)
    box(inset, y, TREE_W - inset * 2, 1, '#3a1010')
    box(inset + 1, y, TREE_W - inset * 2 - 2, 1, '#8f2722')
    box(inset + 1, y, 4, 1, '#b93a32')
  }
  box(25, 85, 14, 1, '#3a1010')

  // Branches, lowest tier first so each one overhangs the next.
  for (const tier of [...TIERS].reverse()) {
    for (let y = tier.top; y <= tier.bottom; y++) {
      for (let x = 0; x < TREE_W; x++) {
        if (!inTier(tier, x, y)) continue
        const edge =
          !inTier(tier, x - 1, y) || !inTier(tier, x + 1, y) || !inTier(tier, x, y + 1)
        const side = (x - 31.5) / tier.to // -1 left, 1 right
        const needle = (x * 7 + y * 11 + ((x * y) % 5)) % 9
        let colour = '#1f6b3a'
        if (side > 0.35) colour = '#185630'
        if (side < -0.3) colour = '#2a8247'
        if (needle === 0) colour = side > 0.35 ? '#1f6b3a' : '#3b9a57'
        if (needle === 4) colour = '#124526'
        if (tierBottom(tier, x) - y < 3) colour = side < -0.3 ? '#1f6b3a' : '#124526'
        if (edge) colour = '#0a2a18'
        put(x, y, colour)
      }
    }
  }

  // Gold tinsel, sagging from left to right across each tier.
  const tinsel = [
    { y: 20, sag: 2, tilt: 0.16 },
    { y: 38, sag: 3, tilt: 0.12 },
    { y: 58, sag: 4, tilt: 0.09 },
  ]
  tinsel.forEach(({ y, sag, tilt }, i) => {
    const tier = TIERS[i]
    for (let x = 0; x < TREE_W; x++) {
      const off = x - 31.5
      const row = Math.round(y + off * tilt + sag * (1 - (off / tier.to) ** 2))
      if (!inTier(tier, x, row)) continue
      put(x, row, x % 3 === 0 ? '#fff0b0' : '#e2b33c')
      if (x % 2 === 0 && inTier(tier, x, row + 1)) put(x, row + 1, '#b27f22')
    }
  })

  // Baubles.
  const baubles = [
    [31, 15, 'r'], [25, 27, 'b'], [37, 28, 'p'], [32, 33, 'r'], [19, 44, 'p'],
    [29, 47, 'b'], [43, 45, 'r'], [40, 36, 'b'], [13, 66, 'r'], [24, 67, 'b'],
    [35, 68, 'p'], [48, 67, 'b'], [20, 56, 'p'], [42, 57, 'r'],
  ]
  const shades = {
    r: ['#c8332e', '#f08a7c', '#7d1a1c'],
    b: ['#3f7fd0', '#a6d0f7', '#234a86'],
    p: ['#c95aa4', '#f3b3dc', '#7b2f62'],
  }
  for (const [x, y, kind] of baubles) {
    const [mid, light, dark] = shades[kind]
    box(x - 1, y, 4, 2, mid)
    box(x, y - 1, 2, 4, mid)
    put(x, y, light)
    box(x, y + 2, 2, 1, dark)
    put(x + 2, y + 1, dark)
  }

  // The star.
  const star = [
    '.....##.....',
    '....#ww#....',
    '....#wy#....',
    '#####wy#####',
    '#wwwwyyyyyy#',
    '.#wyyyyyyo#.',
    '..#yyyyyo#..',
    '..#yyyyyo#..',
    '.#yyo##yyo#.',
    '.#yo#..#oo#.',
    '.###....###.',
  ]
  const starShades = { '#': '#7a4e10', w: '#fff6c8', y: '#ffd84a', o: '#e0a02a' }
  star.forEach((line, y) =>
    [...line].forEach((mark, x) => {
      if (starShades[mark]) put(26 + x, y, starShades[mark])
    }),
  )

  // Runs of one colour become one rectangle, to keep the drawing small.
  const rects = []
  grid.forEach((line, y) => {
    let start = 0
    for (let x = 1; x <= TREE_W; x++) {
      if (x < TREE_W && line[x] === line[start]) continue
      if (line[start]) rects.push({ x: start, y, w: x - start, fill: line[start] })
      start = x
    }
  })
  return rects
}

const TREE = buildTree()

// Little lights that twinkle out of step with each other.
const LIGHTS = [
  [27, 22], [36, 19], [22, 35], [35, 42], [45, 41], [16, 50], [27, 54],
  [38, 52], [49, 59], [12, 61], [30, 62], [41, 64], [54, 67], [18, 69],
]
const LIGHT_COLOURS = ['#fff3b8', '#ff8f7a', '#9fe3ff', '#b8ff9e']

function Tree() {
  return (
    <svg
      className="day18__tree"
      viewBox={`0 0 ${TREE_W} ${TREE_H}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {TREE.map(({ x, y, w, fill }) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height="1" fill={fill} />
      ))}
      {LIGHTS.map(([x, y], i) => (
        <rect
          key={`light-${x}-${y}`}
          className="day18__light"
          x={x}
          y={y}
          width="2"
          height="2"
          fill={LIGHT_COLOURS[i % LIGHT_COLOURS.length]}
          style={{ animationDelay: `${-(i % 5) * 0.5}s` }}
        />
      ))}
    </svg>
  )
}

// ── The presents ────────────────────────────────────────────────────

// Paper: main, light, dark. Ribbon: main, dark.
const WRAPPINGS = [
  { paper: ['#b7322d', '#d9574a', '#7c1c1d'], ribbon: ['#f2cf63', '#b98a24'] },
  { paper: ['#2c7a4b', '#45a267', '#195033'], ribbon: ['#f4ece0', '#b9a992'] },
  { paper: ['#33619f', '#5588c9', '#1f3d6b'], ribbon: ['#f08a7c', '#b34a42'] },
  { paper: ['#e8dcc4', '#fff8e6', '#ab9a7b'], ribbon: ['#b7322d', '#7c1c1d'] },
  { paper: ['#7a4a92', '#a06cba', '#4d2b60'], ribbon: ['#f2cf63', '#b98a24'] },
  { paper: ['#c9852f', '#e9ad58', '#8a551a'], ribbon: ['#2c7a4b', '#195033'] },
  { paper: ['#b84f83', '#dc7ca9', '#7a2c54'], ribbon: ['#f4ece0', '#b9a992'] },
]

// Left edge, top of the lid and width, on a 24 × 24 grid.
const SHAPES = [
  { x: 3, top: 9, w: 18 },
  { x: 5, top: 6, w: 14 },
  { x: 1, top: 12, w: 22 },
  { x: 4, top: 10, w: 16 },
]

function Present({ index, opened }) {
  const { paper, ribbon } = WRAPPINGS[index % WRAPPINGS.length]
  const { x, top, w } = SHAPES[index % SHAPES.length]
  const dotted = index % 3 === 1
  const striped = index % 3 === 2
  const mid = x + w / 2
  const body = top + 4 // the lid is four pixels deep

  const marks = []
  if (dotted) {
    for (let y = body + 2; y < 22; y += 3) {
      for (let i = x + 2 + (y % 2); i < x + w - 2; i += 4) {
        marks.push(<rect key={`${i}-${y}`} x={i} y={y} width="1" height="1" fill={paper[1]} />)
      }
    }
  }
  if (striped) {
    for (let y = body + 2; y < 22; y += 3) {
      marks.push(<rect key={y} x={x + 2} y={y} width={w - 4} height="1" fill={paper[1]} />)
    }
  }

  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
      {/* The box. */}
      <rect x={x} y={body} width={w} height={24 - body} fill="#22110c" />
      <rect x={x + 1} y={body} width={w - 2} height={23 - body} fill={paper[0]} />
      <rect x={x + w - 3} y={body} width="2" height={23 - body} fill={paper[2]} />
      {marks}
      <rect x={mid - 2} y={body} width="4" height={23 - body} fill={ribbon[0]} />
      <rect x={mid + 1} y={body} width="1" height={23 - body} fill={ribbon[1]} />
      <rect x={x + 1} y={body} width={w - 2} height="1" fill={paper[2]} />

      {opened ? (
        // Open: glowing inside, with the lid gone.
        <g>
          <rect x={x} y={body - 2} width={w} height="3" fill="#22110c" />
          <rect x={x + 1} y={body - 1} width={w - 2} height="1" fill="#ffe9a0" />
          <rect x={x + 3} y={body - 4} width="1" height="1" fill="#ffe9a0" />
          <rect x={mid} y={body - 6} width="1" height="2" fill="#fff8dc" />
          <rect x={x + w - 4} y={body - 5} width="1" height="1" fill="#ffd84a" />
        </g>
      ) : (
        // Shut: lid and bow.
        <g className="day18__lid">
          <rect x={x - 1} y={top} width={w + 2} height="5" fill="#22110c" />
          <rect x={x} y={top + 1} width={w} height="3" fill={paper[0]} />
          <rect x={x} y={top + 1} width={w} height="1" fill={paper[1]} />
          <rect x={mid - 2} y={top + 1} width="4" height="3" fill={ribbon[0]} />
          <rect x={mid + 1} y={top + 1} width="1" height="3" fill={ribbon[1]} />

          <rect x={mid - 6} y={top - 4} width="5" height="5" fill="#22110c" />
          <rect x={mid + 1} y={top - 4} width="5" height="5" fill="#22110c" />
          <rect x={mid - 5} y={top - 3} width="3" height="3" fill={ribbon[0]} />
          <rect x={mid + 2} y={top - 3} width="3" height="3" fill={ribbon[0]} />
          <rect x={mid - 4} y={top - 2} width="1" height="1" fill={ribbon[1]} />
          <rect x={mid + 3} y={top - 2} width="1" height="1" fill={ribbon[1]} />
          <rect x={mid - 2} y={top - 3} width="4" height="4" fill="#22110c" />
          <rect x={mid - 1} y={top - 2} width="2" height="2" fill={ribbon[0]} />
        </g>
      )}
    </svg>
  )
}

// ── The card inside a present ───────────────────────────────────────

function Card({ number, challenge, onClose }) {
  const dialogRef = useRef(null)
  const headingRef = useRef(null)
  const pressedOutside = useRef(false)

  // A modal <dialog> keeps the keyboard inside it, closes on Escape and
  // hands focus back to the present afterwards.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
    headingRef.current.focus()
  }, [])

  const close = () => dialogRef.current.close()

  return (
    <dialog
      ref={dialogRef}
      className="day18__card"
      aria-labelledby="day18-card-title"
      onClose={onClose}
      onPointerDown={(event) => {
        pressedOutside.current = event.target === dialogRef.current
      }}
      onClick={(event) => {
        // Only a press that began and ended outside the card closes it.
        if (pressedOutside.current && event.target === dialogRef.current) close()
      }}
    >
      <div className="day18__cardinner">
        {challenge.title && <p className="day18__cardnumber">Present {number}</p>}
        <h2 id="day18-card-title" ref={headingRef} className="day18__cardtitle" tabIndex={-1}>
          {challenge.title || `Present ${number}`}
        </h2>
        {challenge.text && <p className="day18__cardtext">{challenge.text}</p>}
        <button type="button" className="day18__close" onClick={close}>
          Close
        </button>
      </div>
    </dialog>
  )
}

// ── The page ────────────────────────────────────────────────────────

export default function Day18({ secret }) {
  useFadeIn()
  const [openIndex, setOpenIndex] = useState(null)
  const [opened, setOpened] = useState(() => new Set())

  const challenges = readChallenges(secret?.data)
  const title = asText(secret?.title)
  const intro = asText(secret?.instructions)
  const current = openIndex === null ? null : challenges[openIndex]

  // More presents, smaller presents.
  const size = challenges.length <= 6 ? 'big' : challenges.length <= 14 ? 'mid' : 'small'

  function open(index) {
    setOpenIndex(index)
    setOpened((before) => new Set(before).add(index))
  }

  return (
    <div className="day18">
      <div className="day18__wall">
        <h1 className={title ? 'day18__title' : 'day18__hidden'}>
          {title || 'Presents under the Christmas tree'}
        </h1>
        {intro && <p className="day18__intro">{intro}</p>}
        <Tree />
      </div>

      <div className="day18__floor">
        {challenges.length > 0 ? (
          <ul className={`day18__presents day18__presents--${size}`}>
            {challenges.map((_, index) => {
              const isOpened = opened.has(index)
              return (
                <li key={index}>
                  <button
                    type="button"
                    className="day18__present"
                    aria-haspopup="dialog"
                    aria-label={`Present ${index + 1}${isOpened ? ', opened' : ''}`}
                    onClick={() => open(index)}
                  >
                    <Present index={index} opened={isOpened} />
                    <span className="day18__tag">{index + 1}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="day18__empty">No presents under the tree yet</p>
        )}
      </div>

      {current && (
        <Card number={openIndex + 1} challenge={current} onClose={() => setOpenIndex(null)} />
      )}
    </div>
  )
}
