// 13 December — the table behind ORB RNG.
//
// This filename deliberately does not look like Day13.jsx, so the
// day-finder in index.js skips it.
//
// HOW A ROLL WORKS (the same way the Roblox RNG games do it)
//
// Every rarity has two numbers:
//
//   shown  — the "1 in N" the game shouts at you. These are absurd on
//            purpose: 1 in 23,479,237,492,740,174,423.
//   chance — the real one-in-N. These are small on purpose, so people
//            actually see the big cutscenes. The rarest thing in the
//            game is really about 1 in 650 before luck.
//
// A roll checks the rarities from the top down. Each one gets a single
// try at luck / chance; the first that succeeds is what you get, and if
// none of them do you get a Common. So luck makes every rare thing more
// likely at once, and with enough of it the commons stop coming at all.
//
// The rarer the pull, the EASIER the exercise. Commons are punishments
// that mean "keep rolling", and even a Rare is 200 push-ups. The very
// rarest is one push-up. Every exercise is just you: no props, and
// nobody else needed.
//
// Nothing Epic or better can come out of the first nine rolls; the
// tenth (which is also the first x10 bonus roll) is the first that can.

/**
 * The ladder, from most common to rarest.
 *
 * level   how big the cutscene is: 0 barely anything, 5 the sky falls
 * colors  [main, accent] for the orb, the aura and the text
 * flavor  the line under the reveal
 * pool    the challenges this rarity can hand out
 */
export const TIERS = [
  {
    key: 'common',
    name: 'COMMON',
    shown: '2',
    chance: 1,
    level: 0,
    colors: ['#c3cad6', '#8a93a3'],
    flavor: 'Keep rolling. Seriously.',
    pool: [
      "2,000 push-ups",
      "3,000 squats",
      "1,500 burpees",
      "Run a marathon. Today.",
      "A 2-hour plank",
      "5,000 star jumps",
    ],
  },
  {
    key: 'uncommon',
    name: 'UNCOMMON',
    shown: '9',
    chance: 4,
    level: 0,
    colors: ['#7ef08a', '#2f9e4f'],
    flavor: 'Still a no. Roll again.',
    pool: [
      "800 lunges on each leg",
      "1,500 jump squats",
      "A 1-hour wall sit",
      "2,000 calf raises",
      "A 30 km run, no stopping",
    ],
  },
  {
    key: 'unusual',
    name: 'UNUSUAL',
    shown: '50',
    chance: 7,
    level: 0,
    colors: ['#5ff2d6', '#1d9c8f'],
    flavor: 'Getting warmer. Barely.',
    pool: [
      "1,000 sit-ups",
      "A 40-minute plank",
      "1,500 mountain climbers",
      "800 leg raises",
      "1,000 bicycle crunches",
    ],
  },
  {
    key: 'rare',
    name: 'RARE',
    shown: '324',
    chance: 18,
    level: 1,
    colors: ['#5aa0ff', '#2a55d8'],
    flavor: 'Now we are talking.',
    pool: [
      "200 push-ups",
      "200 diamond push-ups",
      "200 wide push-ups",
      "200 push-ups with a clap at the top (or try)",
    ],
  },
  {
    key: 'epic',
    name: 'EPIC',
    shown: '2,048',
    chance: 34,
    level: 1,
    colors: ['#c27bff', '#7a2fe0'],
    flavor: 'The orb respects you.',
    pool: [
      "150 jump squats",
      "100 burpees",
      "150 tuck jumps",
      "200 star jumps as high as you can",
    ],
  },
  {
    key: 'legendary',
    name: 'LEGENDARY',
    shown: '47,000',
    chance: 65,
    level: 2,
    colors: ['#ffd23f', '#ff8a00'],
    flavor: 'They will write songs about this roll.',
    pool: [
      "100 push-ups, 100 squats, 100 sit-ups",
      "A 6-minute plank, then 50 burpees",
      "100 lunges, then 60 push-ups",
    ],
  },
  {
    key: 'mythic',
    name: 'MYTHIC',
    shown: '3,247,324',
    chance: 120,
    level: 3,
    colors: ['#ff5fb0', '#b0006a'],
    flavor: 'The server felt that.',
    pool: [
      "75 push-ups, 5 seconds down on every one",
      "120 squats, holding 2 seconds at the bottom",
      "A 4-minute plank on your elbows",
    ],
  },
  {
    key: 'ethereal',
    name: 'ETHEREAL',
    shown: '3,247,324,920',
    chance: 230,
    level: 4,
    colors: ['#c9fbff', '#5fd8ff'],
    flavor: 'You are not supposed to be here.',
    pool: [
      "40 push-ups on one knee… then the other",
      "60 slow squats, eyes closed",
      "A 2-minute side plank, 1 minute each side",
    ],
  },
  {
    key: 'celestial',
    name: 'CELESTIAL',
    shown: '902,385,112,004',
    chance: 330,
    level: 5,
    colors: ['#ffe9a8', '#7d6bff'],
    flavor: 'The stars aligned. Just for you.',
    pool: [
      "20 push-ups",
      "30 star jumps",
      "A 1-minute plank, looking at the ceiling",
    ],
  },
  {
    key: 'void',
    name: 'VOID',
    shown: '66,666,666,666,666',
    chance: 450,
    level: 5,
    colors: ['#a64dff', '#0a0014'],
    flavor: 'The void is generous today.',
    pool: [
      "10 push-ups in the dark",
      "15 squats, eyes closed",
      "A 30-second plank in total silence",
    ],
  },
  {
    key: 'secret',
    name: '???',
    shown: '23,479,237,492,740,174,423',
    chance: 650,
    level: 5,
    colors: ['#ffffff', '#ff4fd8'],
    flavor: 'Nobody has ever pulled this. Until now.',
    pool: [
      '1 push-up.',
    ],
  },
]

/** "1 in 23,479,…" as a plain number, roughly, for the climbing counter. */
export function shownValue(tier) {
  return Number(tier.shown.replace(/,/g, ''))
}

/**
 * Roll for luck.
 *
 * Each step has a 40% chance to double what you have, so most rolls
 * get nothing, some get x2 or x4, and every so often it runs away to
 * x64 or more. Returns every step, so the screen can count them up.
 */
export function rollLuckChain(random = Math.random) {
  const steps = []
  let luck = 1
  while (luck < 1024 && random() < 0.4) {
    luck *= 2
    steps.push(luck)
  }
  return steps
}

/**
 * Pick a rarity with a given luck.
 *
 * From the rarest down, each rarity gets one try at luck / chance.
 * The first to succeed wins; if nothing does, it is a Common.
 */
export function pickTier(luck, random = Math.random, ceiling = TIERS.length - 1) {
  for (let i = ceiling; i > 0; i--) {
    const tier = TIERS[i]
    if (random() < luck / tier.chance) return i
  }
  return 0
}

/** Epic and above stay locked until this roll. */
export const UNLOCK_ROLL = 10
export const EPIC = TIERS.findIndex((t) => t.key === 'epic')

/** The best rarity roll number `n` is allowed to land on. */
export function ceilingFor(n) {
  return n < UNLOCK_ROLL ? EPIC - 1 : TIERS.length - 1
}

/** A challenge from a rarity, trying not to repeat the one you had. */
export function pickChallenge(tierIndex, avoid, random = Math.random) {
  const pool = TIERS[tierIndex].pool
  if (pool.length === 1) return pool[0]
  let pick = pool[Math.floor(random() * pool.length)]
  if (pick === avoid) pick = pool[(pool.indexOf(pick) + 1) % pool.length]
  return pick
}

/** How long the reveal card should hold during auto-roll, by level. */
export const HOLD = [900, 1500, 2600, 3200, 3600, 4200]

// ── mutations ────────────────────────────────────────────────────────
// Now and then, just before the orb opens, something hits it and it
// mutates. A mutation does not change the rarity: it adds a twist on
// top of whatever exercise you pulled.

export const MUTATION_CHANCE = 0.14

export const MUTATIONS = [
  { key: 'meow', name: 'MEOW', color: '#ff9ad5', cause: 'A stray cat got into the orb', twist: 'Say “meow” after every rep.' },
  { key: 'doubled', name: 'DOUBLED', color: '#ffd23f', cause: 'The orb split in two', twist: 'Do it all twice.' },
  { key: 'glitch', name: 'GLITCHED', color: '#00ffa6', cause: 'The orb glitched out', twist: 'Freeze for 3 seconds halfway through every rep.' },
  { key: 'slowmo', name: 'SLOW-MO', color: '#7fd8ff', cause: 'Time slowed down around the orb', twist: '4 seconds down on every rep.' },
  { key: 'chicken', name: 'CHICKEN', color: '#fff27a', cause: 'A chicken pecked the orb', twist: 'Flap your arms like a chicken after every 10.' },
  { key: 'cursed', name: 'CURSED', color: '#ff2a2a', cause: 'Something dark touched the orb', twist: 'Make a sound and you start again.' },
  { key: 'festive', name: 'FESTIVE', color: '#2fd16a', cause: 'Santa’s sleigh clipped the orb', twist: 'Shout “HO HO HO” after every 10.' },
  { key: 'halved', name: 'BLESSED', color: '#ffffff', cause: 'An angel blessed the orb', twist: 'Only do half. Lucky you.' },
]

/** Maybe a mutation for this roll, or null. */
export function rollMutation(random = Math.random) {
  if (random() >= MUTATION_CHANCE) return null
  return Math.floor(random() * MUTATIONS.length)
}
