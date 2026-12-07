// 15 December — the rolling table behind the casino.
//
// This filename deliberately does not look like Day15.jsx, so the
// day-finder in index.js skips it.
//
// The shape of a run is fixed even though every spin looks random:
// ten pulls, with the fourth always an Ultra Rare and the tenth
// always INFINITY. That is not a cheat so much as the whole point —
// these games are built around the moment the screen goes dark, and
// a moment you might not get is not worth building. What is actually
// random is *which* exercise comes out of each tier, and no exercise
// is ever handed out twice, so the bill at the end is always a
// different shape.

export const SPINS = 10

/**
 * The ladder.
 *
 * `odds` is the one-in-N number the game shouts at you. It is for
 * show: the run is scripted. `weight` is what actually decides the
 * eight ordinary pulls.
 */
export const RARITIES = {
  common: {
    key: 'common',
    name: 'COMMON',
    odds: 2,
    weight: 72,
    hype: null,
  },
  uncommon: {
    key: 'uncommon',
    name: 'UNCOMMON',
    odds: 14,
    weight: 28,
    hype: null,
  },
  ultra: {
    key: 'ultra',
    name: 'ULTRA RARE',
    odds: 1250000,
    weight: 0,
    hype: 'THE MACHINE IS SHAKING',
  },
  infinity: {
    key: 'infinity',
    name: 'INFINITY',
    odds: 999999999999,
    weight: 0,
    hype: 'THIS HAS NEVER HAPPENED BEFORE',
  },
}

/** The order they sit in on the reel, worst to best. */
export const LADDER = ['common', 'uncommon', 'ultra', 'infinity']

/** 1250000 -> "1 in 1,250,000" */
export function oddsLabel(n) {
  return `1 in ${n.toLocaleString('en-GB')}`
}

// ── what you actually have to do ───────────────────────────────────
//
// Commons are one small set of something. Uncommons are the same
// idea with the numbers turned up. The two rare ones are single
// lines that are meant to make you put the phone down.

const COMMONS = [
  '5 press ups',
  '10 sit ups',
  '10 star jumps',
  '15 squats',
  '20 jumping jacks',
  '15 second plank',
  '10 calf raises',
  '5 burpees',
  '20 high knees',
  '10 glute bridges',
  '15 second wall sit',
  '10 shoulder taps',
]

const UNCOMMONS = [
  '15 press ups',
  '30 sit ups',
  '45 second plank',
  '25 squats',
  '12 burpees',
  '40 mountain climbers',
  '20 lunges on each leg',
  '30 star jumps',
  '15 tricep dips',
  '60 second wall sit',
  '25 jump squats',
]

const ULTRAS = ['1 handstand press up']

const INFINITIES = ['200 Russian twists']

const POOLS = {
  common: COMMONS,
  uncommon: UNCOMMONS,
  ultra: ULTRAS,
  infinity: INFINITIES,
}

function shuffled(list) {
  const out = list.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const swap = out[i]
    out[i] = out[j]
    out[j] = swap
  }
  return out
}

/** Pick one of the ordinary tiers, by weight. */
function rollOrdinary() {
  const total = RARITIES.common.weight + RARITIES.uncommon.weight
  return Math.random() * total < RARITIES.common.weight ? 'common' : 'uncommon'
}

/**
 * Build a whole run of ten.
 *
 * Done up front rather than one pull at a time, because drawing
 * without replacement needs to know what has already gone, and
 * because the fourth and the tenth are spoken for.
 */
export function newRun() {
  // a fresh bag per tier, so nothing repeats inside one run
  const bags = {}
  for (const key of LADDER) bags[key] = shuffled(POOLS[key])

  const pulls = []
  for (let i = 1; i <= SPINS; i++) {
    let key
    if (i === SPINS) key = 'infinity'
    else if (i === 4) key = 'ultra'
    else key = rollOrdinary()

    // if a bag somehow runs dry, refill it rather than hand out
    // nothing — eight pulls from twelve commons cannot, but a later
    // edit to the lists should not be able to break the page
    if (!bags[key].length) bags[key] = shuffled(POOLS[key])

    pulls.push({
      n: i,
      rarity: RARITIES[key],
      task: bags[key].pop(),
    })
  }
  return pulls
}

/** How long a pull should take to land, in milliseconds. */
export function spinTime(key) {
  if (key === 'infinity') return 5200
  if (key === 'ultra') return 3800
  return 1500
}

/**
 * The reel for one pull.
 *
 * It flickers through tiers and lands on the real one. A rare pull
 * teases: the last stretch keeps showing ULTRA RARE and INFINITY so
 * the thing feels like it is building to something, which is the
 * only reason anyone sits through five seconds of it.
 */
export function reelFace(key, progress) {
  if (progress >= 1) return RARITIES[key]
  const rare = key === 'ultra' || key === 'infinity'
  if (rare && progress > 0.72) {
    return Math.random() < 0.5 ? RARITIES.ultra : RARITIES.infinity
  }
  const pool = rare ? LADDER : ['common', 'uncommon', 'uncommon', 'ultra']
  return RARITIES[pool[Math.floor(Math.random() * pool.length)]]
}
