// Day 8 pixel art: full-body townsfolk and the running player.
// Same palette and outline as day08-art.jsx; string grids become crisp rects.

const O = '#2b1d2a' // outline (warm near-black)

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

// Adds an outline around cells of the given characters where they touch transparency.
function outlined(rows, chars) {
  const at = (x, y) => (rows[y] && rows[y][x]) || '.'
  return rows.map((row, y) =>
    [...row]
      .map((ch, x) =>
        ch === '.' && [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some((n) => chars.includes(n)) ? 'o' : ch,
      )
      .join(''),
  )
}

// Swap whole rows of a grid: patch = { rowIndex: 'new row' }.
function patched(rows, patch) {
  if (!patch) return rows
  return rows.map((r, i) => (patch[i] !== undefined ? patch[i] : r))
}

// ---------------------------------------------------------------- townsfolk (24 x 42)

export const PERSON_SIZE = { w: 24, h: 42 }

// Margot Crumb: chef hat, wild eyes, flour everywhere, and Gerald the loaf.
const BAKER = [
  '.......oooo..oooo.......',
  '......oWWWWooWWWWo......',
  '.....oWWWWWWWWWWfWo.....',
  '.....oWWWWWWWWWWwWo.....',
  '......oWWfWWWWWwwo......',
  '.......oWWWWWWWWo.......',
  '.......oWWWWWWwwo.......',
  '.......owwwwwwwwo.......',
  '....hhoooooooooooohh....',
  '...hhhokkkkkkkkkkohhh...',
  '...hhhokoookkoookohhh...',
  '...hhhokeeekkeeekohhh...',
  '...hhhokeepkkpeekohhh...',
  '....hhobkkkKKkfkbohh....',
  '......okooooooooko......',
  '......okkoeeeeokko......',
  '......oKkkoooookKo......',
  '.......oooooooooo.......',
  '......oWWokkkkoWWo......',
  '....ooWWWorrrroWWWoo....',
  '...oWWWWWWorroWWWWWWo...',
  '..oWWWWWaAAAAAAaWWWWWo..',
  '..oWWWwWaAfAAAAaWwWWWo..',
  '..oWWWwWaAAAAfAaWwWWWo..',
  '..oWfWwWaAAAAAAaWwWWWo..',
  '..oWWWwWaAAAAAAaWwWfWo..',
  '..owwwwWaAAAAAAaWwwwwo..',
  '...ooWWWaAAAAAAaWWWoo...',
  '....oWWWaAAAAAAaWWWo....',
  '....oWWWaAAAAAAaWWWo....',
  '...oWWWWaAAAAAAaWWWWo...',
  '...oWWWaAAAfAAAAaWWWo...',
  '...owWWaAAAAAAAAaWWwo...',
  '...owWaAAfAAAAAAAaWwo...',
  '...owWaAAAAAAAfAAaWwo...',
  '...owwaaaaaaaaaaaawwo...',
  '....oooooooooooooooo....',
  '......oddddooddddo......',
  '......oddddooddddo......',
  '......oDDDDooDDDDo......',
  '.....oSSSSSooSSSSSo.....',
  '.....oooooooooooooo.....',
]
const BAKER_F1 = { 12: '...hhhokepekkepekohhh...' }
const GERALD = [
  '..o.oooo.o..',
  '.oloLllLlo..',
  'ollLlllLlllo',
  'ollLlllLlllo',
  'ollepllepllo',
  'olllloollllo',
  'oLLLLLLLLLLo',
  '.oooooooooo.',
]
const GERALD_F1 = { 4: 'olloolloollo' }
const HAND = ['.oo.', 'okko', 'okKo', '.oo.']

// Dr. Pipette Vonklump: goggles up, hair everywhere, scorched coat, bubbling flask.
const SCIENTIST = [
  '........................',
  '.....H..HH.HHH.HH..H....',
  '....HHHHHHHHHHHHHHHHH...',
  '...HHHGHHHHHHHHHHGHHHH..',
  '..HHHHHoooHHHHoooHHHHH..',
  '.HHHHHolLLoggolLLoHHHHH.',
  '..HHHGoLLLoggoLLLoGHHH..',
  '..HHHHHoookkkkoooHHHHH..',
  '...HHHokkkkkkkkkkoHHH...',
  '...HHGokkkkkkoookoGHH...',
  '....HHokoookkkkkkoHH....',
  '.....HokkkkkkeeekoH.....',
  '.....HokoookkepekoH.....',
  '......okkkkkkeeeko......',
  '......okskkKKkkkko......',
  '......okkoooooooko......',
  '......okkoeeeeeoko......',
  '......oskkoooookKo......',
  '.......oooooooooo.......',
  '......oWWokkkkoWWo......',
  '....ooWWWonnnnoWWWoo....',
  '...oWWWWWWonnoWWWqWWo...',
  '..oWWwWWWWWonoWWWqWWo...',
  '..oWWwWWWWWonoWWWWWWo...',
  '..oWWwWsWWWonoWWWWWWo...',
  '..oWWwWWWWWonoWWWWWWo...',
  '..oWWwWWWWWWoWWWWWWWo...',
  '..oWWwWWWWWWoWWWWsWWo...',
  '..owwwWWWWWWoWWWWWWWo...',
  '..okkoWWWWWWoWWWWWWWo...',
  '..okKoWWWWsWoWWWWWWWo...',
  '...ooWWWWWWWoWWWWWWwo...',
  '...oWWWWWWWWoWWWWWWwo...',
  '...oWWWWWWWWoWWWWWWwo...',
  '...osWWWWWWWoWWWWWsso...',
  '...obsbWWsbsoWsbWsbbo...',
  '...oobobsbooobbobobo....',
  '........oddooddo........',
  '........oddooddo........',
  '........oddooddo........',
  '.......oSSSooSSSo.......',
  '.......oooooooooo.......',
]
const SCIENTIST_F1 = { 12: '.....HokoookkeepkoH.....' }
// raised right arm (sleeve) holding the flask
const SCI_ARM = [
  '.okkko.',
  '.okKko.',
  'oWWWWWo',
  'oWWWWWo',
  'owWWWWo',
  'owWWWWo',
  'owWWWo.',
  'owWWWo.',
  'oowWWo.',
  '.oowwo.',
]
const FLASK = [
  'oooooo',
  '.oaao.',
  '.oaao.',
  'oaaaao',
  'occcco',
  'olcclo',
  'oCCCCo',
  'oooooo',
]
const BUBBLES = [
  ['...c..', '..c...', '....c.', '..cc..'],
  ['..c...', '....c.', '..c.c.', '...c..'],
]

// Dave: a horse in a trench coat, fedora and a very convincing moustache.
const STABLE = [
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
  'oTTToTTTTTtootTTTTToTTTo',
  'oTTToTTTTTbTTbTTTTToTTTo',
  'oTTToTTTTTTtTTTTTTToTTTo',
  'oTTToTTTTTTtTTTTTTToTTTo',
  'oTTTobbbbbbyybbbbbboTTTo',
  'otttoTTTTTbtTbTTTTTottto',
  'oVVVoTTTTTTtTTTTTTToVVVo',
  'ovvvoTTTTTTtTTTTTTToovvo',
  '.ooooTTTTTTtTTTTTTToooo.',
  '...oTTTTTTTtTTTTTTTTo...',
  '...oTTTTTTTtTTTTTTTTo...',
  '...otttttttttttttttto...',
  '...oooooooooooooooooo...',
  '......oddddooddddo......',
  '......oddddooddddo......',
  '......ohhhhoohhhho......',
  '.....oVVVVVooVVVVVo.....',
  '.....oooooooooooooo.....',
]
const STABLE_F1 = {
  11: '.......ohephhepho.......',
  17: '.......MMMMMMMMMMMMMM...',
  18: '.....Mommmmmmmmmmo...M..',
}
const TAIL = ['...o', '..oH', '.oHh', '.oHH', 'oHHo', 'oHho', 'oHo.', '.o..']

// Volta: hard hat, static hair, eye bags, coffee and a clipboard.
const WORKER = [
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
  '...onVVVVVonnoVVVVVno...',
  '..onnRRRRRonnoRRRRRnno..',
  '..onnVVVVVonnoVVVVVnno..',
  '..onnVVVVVVooVVVVVVnno..',
  '..onnVVVVVVooVVVVVVnno..',
  '..onnRRRRRRooRRRRRRnno..',
  '..onnVVVVVVooVVVVVVnno..',
  '..okkVVVVVVooVVVVVVkko..',
  '..okKVVVVVVooVVVVVVKko..',
  '...ooVVVVVVooVVVVVVoo...',
  '....oVVVVVVooVVVVVVo....',
  '....oddddddddddddddo....',
  '....oddddddddddddddo....',
  '.....odddddoodddddo.....',
  '.....odddddoodddddo.....',
  '.....odddddoodddddo.....',
  '.....odddddoodddddo.....',
  '.....odddddoodddddo.....',
  '.....oDDDDDooDDDDDo.....',
  '....oSSSSSSooSSSSSSo....',
  '....oSSSSSSooSSSSSSo....',
  '....oooooooooooooooo....',
]
const WORKER_F1 = {
  0: '.......z.........z......',
  4: '.h...oYYYYYyyYYYYYo.....',
  5: 'h.h.oYYYYYYyyYYYYYYo..h.',
  11: '......okoookkoooko......',
}
const MUG = ['ooooo.', 'oCCCoo', 'oMYMoo', 'oMMMoo', 'ooooo.']
const STEAM = [
  ['.s..', '..s.', '.s..'],
  ['..s.', '.s..', '..s.'],
]
const CLIPBOARD = ['..oo..', 'ooggoo', 'oPPPPo', 'oPllPo', 'oPPPPo', 'oPllPo', 'oPPPPo', 'oPlPPo', 'oooooo']

const PEOPLE = {
  baker: {
    label: 'Margot Crumb, the baker',
    rows: BAKER,
    f1: BAKER_F1,
    pal: {
      W: '#fbf8f2', w: '#d9d2c6', f: '#ffffff', h: '#8a3f2a', k: '#f2c6a0', K: '#d79a7a', e: '#ffffff',
      p: O, b: '#e8897e', r: '#c8403c', A: '#e0675b', a: '#b84a42', d: '#5a4656', D: '#463644', S: '#7a4330',
    },
    draw(S, frame) {
      S(patched(GERALD, frame ? GERALD_F1 : null), { l: '#d8963f', L: '#a8652a', e: '#ffffff', p: O }, 6, 24)
      S(HAND, { k: '#f2c6a0', K: '#d79a7a' }, 3, 27)
      S(HAND, { k: '#f2c6a0', K: '#d79a7a' }, 17, 27)
    },
  },
  scientist: {
    label: 'Dr. Pipette Vonklump, the scientist',
    rows: SCIENTIST,
    f1: SCIENTIST_F1,
    outline: 'HG',
    pal: {
      H: '#f4f6ea', G: '#b3dca0', l: '#eafcff', L: '#6fd0e6', g: '#6b4a2e', k: '#f0c4a0', K: '#d49878',
      e: '#ffffff', p: O, s: '#5e5650', b: '#3a302c', W: '#f6f6f2', w: '#d6d8cc', n: '#3f8f57', q: '#e86fa0',
      d: '#4a4a5c', S: '#3a3440',
    },
    draw(S, frame) {
      S(SCI_ARM, { W: '#f6f6f2', w: '#d6d8cc', k: '#f0c4a0', K: '#d49878' }, 17, 19)
      S(FLASK, { a: '#dff5f2', c: '#b6e85a', l: '#e2ff9a', C: '#7fbf3a' }, 17, 11)
      S(BUBBLES[frame ? 1 : 0], { c: '#b6e85a' }, 17, 7)
    },
  },
  stable: {
    label: 'Dave, definitely a human man',
    rows: STABLE,
    f1: STABLE_F1,
    pal: {
      h: '#8a5a3a', H: '#6a4128', F: '#4b4a5c', r: '#a8423c', e: '#ffffff', p: O, w: '#f1e8da',
      m: '#c99d7c', M: '#2e221d', T: '#c9a26a', t: '#a07c48', b: '#6a4a2e', y: '#f2c230',
      V: '#4a3a34', v: '#33282a', d: '#5a5a6a',
    },
    under(S) {
      S(TAIL, { H: '#6a4128', h: '#8a5a3a' }, 0, 32)
    },
  },
  worker: {
    label: 'Volta, the power plant worker',
    rows: WORKER,
    f1: WORKER_F1,
    pal: {
      z: '#fff27a', Y: '#f2c230', y: '#c9971e', h: '#4a3b52', k: '#efc19c', K: '#d39677', e: '#ffffff',
      b: '#b98aa0', V: '#f28a2a', R: '#eef0e6', n: '#4a6aa0', d: '#3e4660', D: '#30374d', S: '#6a4a2a',
    },
    draw(S, frame) {
      S(MUG, { C: '#6a3f22', M: '#eef0e6', Y: '#f2c230' }, 0, 26)
      S(STEAM[frame ? 1 : 0], { s: '#f6f6f8' }, 1, 23)
      S(CLIPBOARD, { g: '#b9bfc7', P: '#b98a5a', l: '#f4f1e6' }, 18, 25)
    },
  },
}

export function Person({ who, frame = 0 }) {
  const d = PEOPLE[who] || PEOPLE.baker
  const els = []
  const S = (rows, palette, ox = 0, oy = 0) => pushRuns(els, rows, { o: O, ...palette }, ox, oy)
  if (d.under) d.under(S, frame)
  const rows = patched(d.rows, frame ? d.f1 : null)
  S(d.outline ? outlined(rows, d.outline) : rows, d.pal)
  if (d.draw) d.draw(S, frame)
  return (
    <Pix w={PERSON_SIZE.w} h={PERSON_SIZE.h} label={d.label}>
      {els}
    </Pix>
  )
}

// ---------------------------------------------------------------- runner (14 x 22)

export const RUNNER_SIZE = { w: 14, h: 22 }

const RUNNER_HEAD = [
  '......ooo.....',
  '.....oWWWo....',
  '....oorrroo...',
  '...orrrrrrro..',
  '..orrrRrrrrro.',
  '..oBBBBBBBBBo.',
  '..ohhkkkkkkko.',
  '..ohkkkkkpkko.',
  '..ohkkkkbkkkko',
  '..ookkkkkokko.',
]

const RUNNER_BODY = [
  [
    '..oggggggggo..',
    'ogggggGgggggoo',
    '.ooooccccccCmo',
    '..oCccccccooo.',
    '.oCCoccccco...',
    '.omocccccco...',
    '..ooCCCCCCo...',
    '...oddddddo...',
    '..oddooodddo..',
    '.oddo...oddo..',
    'oSSo....oSSSSo',
    'ooo.....oooooo',
  ],
  [
    'ogoggggggggo..',
    '.oggGggggggo..',
    '...oCcccccoo..',
    '..oCCcccccccoo',
    '.omoccccccccmo',
    '..oocccccccoo.',
    '...oCCCCCCo...',
    '...oddddddddo.',
    '...oddooddddo.',
    '...oddo..oddo.',
    '..oSSSo..oSSo.',
    '..ooooo...oo..',
  ],
]

const RUNNER_PAL = {
  W: '#fbf8f2', r: '#d8574c', R: '#b84a42', B: '#f3e6cc', h: '#8a5a3a', k: '#f2c6a0', p: O, b: '#e8897e',
  g: '#3f8a4a', G: '#2c6a3a', c: '#4f78ad', C: '#3a5a8a', m: '#e2463c', d: '#4b4a5c', S: '#7a4330',
}

export function Runner({ frame = 0 }) {
  const els = []
  const f = frame ? 1 : 0
  pushRuns(els, [...RUNNER_HEAD, ...RUNNER_BODY[f]], { o: O, ...RUNNER_PAL })
  return (
    <Pix w={RUNNER_SIZE.w} h={RUNNER_SIZE.h} label="You, running">
      {els}
    </Pix>
  )
}
