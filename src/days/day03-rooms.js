// The cabin, and what is wrong with each room.
//
// Six rooms, six things to fix. The hall gets the power back on, the
// next four each give up one digit of the door code, and the last one
// finally tells you what order the digits go in.
//
// Every number is drawn fresh each game: the digits, the order, the
// breaker pattern, the weight on the scales, where the tiles lie,
// the light sequence and the stove readings.
//
// The filename deliberately does not look like Day03.jsx, so the
// day-finder in index.js ignores it.
import hall from '../assets/day03-hall.jpg'
import living from '../assets/day03-living.jpg'
import kitchen from '../assets/day03-kitchen.jpg'
import study from '../assets/day03-study.jpg'
import loft from '../assets/day03-loft.jpg'
import porch from '../assets/day03-porch.jpg'

export const ROOMS = {
  hall: {
    name: 'The Hall',
    image: hall,
    puzzle: 'fuses',
    task: 'No power anywhere. Six breakers, and they are wired to each other.',
    arrive: 'BACK IN THE HALL. CHECKING ON ME? ...CHECK THE BOARD INSTEAD. HMPH!',
    opens: 'living',
    solved: 'The lights come up all over the cabin.',
    gives: null,
  },
  living: {
    name: 'The Living Room',
    image: living,
    puzzle: 'fire',
    task: 'The burner is cold, and there is a blank card on the shelf.',
    arrive: 'IT IS FREEZING IN HERE. I DID NOT LEAVE IT COLD FOR YOU. OBVIOUSLY.',
    opens: 'kitchen',
    solved: 'The heat brings writing up out of the card.',
    gives: 'digit',
  },
  kitchen: {
    name: 'The Kitchen',
    image: kitchen,
    puzzle: 'scales',
    task: 'A parcel sits on the scales with no weight marked on it.',
    arrive: 'MY KITCHEN. TOUCH NOTHING. ...EXCEPT THE SCALES. MEOW.',
    opens: 'study',
    solved: 'Under the weight: a number, and the next key.',
    gives: 'digit',
  },
  study: {
    name: 'The Study',
    image: study,
    puzzle: 'pairs',
    task: 'Eight little tiles lie face down on the desk.',
    arrive: 'THE STUDY. I READ IN HERE. SOMETIMES. DO NOT LOOK SO SURPRISED. NYA.',
    opens: 'loft',
    solved: 'The tiles turn over together, and a number is painted underneath.',
    gives: 'digit',
  },
  loft: {
    name: 'The Loft',
    image: loft,
    puzzle: 'lights',
    task: 'A string of lights is blinking a long pattern at you.',
    arrive: 'THAT IS MY BED. DO NOT GET COMFORTABLE. ...UNLESS. HMPH!',
    opens: 'porch',
    solved: 'The string settles, and the last number comes up.',
    gives: 'digit',
  },
  porch: {
    name: 'The Porch',
    image: porch,
    puzzle: 'dial',
    task: 'The stove gauges are both wrong, and the knobs fight each other.',
    arrive: 'YOU CAN SEE THE SNOW FROM HERE. ...IT IS NICE. NOT THAT I LOOK. NYA~',
    opens: null,
    solved: 'Behind the dial, a card: the order the numbers go in.',
    gives: 'order',
  },
}

export const ORDER = ['hall', 'living', 'kitchen', 'study', 'loft', 'porch']

/** The four rooms that hide a digit. */
export const DIGIT_ROOMS = ORDER.filter((key) => ROOMS[key].gives === 'digit')

const BULBS = ['red', 'green', 'gold', 'blue', 'white']

const pick = (list) => list[Math.floor(Math.random() * list.length)]
const shuffle = (list) => {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/* ── the breaker board ───────────────────────────────────────────── */
// Six breakers, but they are crossed: throwing one drags its
// neighbours with it. You want every one of them up. The board is
// scrambled by making legal moves backwards from solved, so there is
// always a way out of it.
const FUSE_N = 6

export function fuseFlip(state, i) {
  return state.map((v, k) => (Math.abs(k - i) <= 1 ? !v : v))
}

function makeFuses() {
  let state = Array.from({ length: FUSE_N }, () => true)
  const moves = 4 + Math.floor(Math.random() * 3)
  for (let n = 0; n < moves; n += 1) state = fuseFlip(state, Math.floor(Math.random() * FUSE_N))
  if (state.every(Boolean)) state = fuseFlip(state, 2)
  return state
}

/* ── laying the fire ─────────────────────────────────────────────── */
// It has to be built in the right order, and nothing tells you what
// that order is except common sense and a few wasted matches.
export const FIRE_STEPS = [
  'Open the flue',
  'Crumple the paper',
  'Lay the kindling',
  'Stack three logs',
  'Strike the match',
  'Work the bellows',
]

/* ── the scales ──────────────────────────────────────────────────── */
// Four weights, both pans. You can only hit some numbers by putting a
// weight down on the same side as the parcel, which is the whole trick.
const SCALE_WEIGHTS = [1, 3, 9, 27]

/* ── the tiles on the desk ──────────────────────────────────────── */
// Four pairs, face down. Turn two over at a time until they are all
// up. Nothing to work out, just somewhere to put your memory.
export const PAIRS = ['snow', 'star', 'tree', 'bauble']

function makePairs() {
  return shuffle([...PAIRS, ...PAIRS])
}

/* ── the light string ────────────────────────────────────────────── */
// Seven flashes now, five colours, and he wants it back to front.

/* ── the stove gauges ────────────────────────────────────────────── */
// Two needles and two knobs, and each knob moves both needles. Built
// by winding forwards from zero, so the pair is always reachable.
export const DIAL_MOVES = {
  damper: { heat: 2, draw: -1 },
  vent: { heat: -1, draw: 2 },
}

function makeDial() {
  let heat = 0
  let draw = 0
  const a = 2 + Math.floor(Math.random() * 5)
  const b = 2 + Math.floor(Math.random() * 5)
  heat += DIAL_MOVES.damper.heat * a + DIAL_MOVES.vent.heat * b
  draw += DIAL_MOVES.damper.draw * a + DIAL_MOVES.vent.draw * b
  return { heat, draw }
}

/** A fresh cabin: new numbers, new order, new everything. */
export function newGame() {
  const digits = {}
  for (const room of DIGIT_ROOMS) digits[room] = 1 + Math.floor(Math.random() * 9)

  const codeOrder = shuffle(DIGIT_ROOMS)

  return {
    digits,
    codeOrder,
    code: codeOrder.map((room) => digits[room]).join(''),
    breakers: makeFuses(),
    fire: { order: FIRE_STEPS, shelf: shuffle(FIRE_STEPS), band: 58 + Math.floor(Math.random() * 18) },
    scales: { weights: SCALE_WEIGHTS, target: 2 + Math.floor(Math.random() * 38) },
    pairs: makePairs(),
    lights: {
      bulbs: BULBS,
      sequence: Array.from({ length: 7 }, () => pick(BULBS)),
    },
    dial: makeDial(),
  }
}
