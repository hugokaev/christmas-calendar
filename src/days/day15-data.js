// 15 December — the numbers behind JESUS SIMULATOR.
//
// This filename deliberately does not look like Day15.jsx, so the
// day-finder in index.js skips it.
//
// It plays like a Roblox simulator: tap to gain FAITH, spend faith on
// upgrades that earn more faith, and unlock the four big miracles.
// Every miracle is locked behind a real set of exercise: you have to
// do the reps yourself before you can press AMEN. The four sets are
// the day's workout.

/** Things you can buy. `click` adds to each tap, `rate` to faith per second. */
export const UPGRADES = [
  { key: 'sandals', name: 'Holy Sandals', icon: '👡', base: 15, click: 1, rate: 0, blurb: '+1 faith per tap' },
  { key: 'disciple', name: 'Disciple', icon: '🧔', base: 50, click: 0, rate: 1, max: 12, blurb: '+1 faith a second. Twelve, tops.' },
  { key: 'loaves', name: 'Loaves & Fishes', icon: '🐟', base: 400, click: 0, rate: 6, blurb: '+6 faith a second' },
  { key: 'staff', name: 'Shepherd’s Staff', icon: '🦯', base: 1200, click: 8, rate: 0, blurb: '+8 faith per tap' },
  { key: 'sermon', name: 'Sermon on the Mount', icon: '⛰️', base: 6000, click: 0, rate: 45, blurb: '+45 faith a second' },
  { key: 'choir', name: 'Angel Choir', icon: '👼', base: 40000, click: 0, rate: 300, blurb: '+300 faith a second' },
]

/** Price of the next one, when you already own `n`. */
export function price(up, n) {
  return Math.ceil(up.base * Math.pow(1.17, n))
}

/** The miracles, in order. Each needs faith AND a real set of reps. */
export const MIRACLES = [
  {
    key: 'wine',
    name: 'Water into Wine',
    cost: 300,
    reps: '25 squats',
    mult: 2,
    line: 'The jars on the shore turn red. Everyone is suddenly very interested.',
  },
  {
    key: 'walk',
    name: 'Walk on Water',
    cost: 4000,
    reps: '30 push-ups',
    mult: 3,
    line: 'Straight out across the Sea of Galilee and back. Not even wet.',
  },
  {
    key: 'storm',
    name: 'Calm the Storm',
    cost: 40000,
    reps: '20 burpees',
    mult: 4,
    line: 'One raised hand and the whole storm just stops.',
  },
  {
    key: 'feed',
    name: 'Feed the 5,000',
    cost: 400000,
    reps: 'A 2-minute plank',
    mult: 5,
    line: 'Five loaves, two fish, five thousand very full people.',
  },
]

/** Big numbers, short: 1.2K, 34M. */
export function short(n) {
  n = Math.floor(n)
  if (n < 1000) return String(n)
  const u = ['K', 'M', 'B', 'T']
  let i = -1
  while (n >= 1000 && i < u.length - 1) {
    n /= 1000
    i++
  }
  return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n)) + u[i]
}
