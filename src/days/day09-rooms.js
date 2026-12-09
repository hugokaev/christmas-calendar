// The Vale, as seven rooms in a straight line.
//
// Meadow → Gate → Lowbarrow → Grove → Forge → Barrow → Ash. One way through,
// one door per room, and the door only opens once you have done what
// the room asked. Nothing to miss, nothing to wander off into.
//
// Everything in here is in buffer pixels: the scene is painted 180
// pixels tall and blown up, so these are the real art units.
//
// Lowercase filename, so index.js does not read it as a day.

export const PH = 180            // the painted picture is this many pixels tall
export const FLOOR_Y = 142       // the line everybody stands on
export const START_X = 70

/** Each room: a palette, a person, and one door on the right. */
export const ROOMS = {
  meadow: {
    id: 'meadow',
    name: 'PIPPIN MEADOW',
    kind: 'meadow',
    w: 760,
    birds: true,
    seed: 5,
    sky: ['#f6c98a', '#f3a97f', '#c98aa0', '#8e7fb4'],
    far: '#6f8f6a',
    mid: '#4c7254',
    near: '#2f5540',
    ground: '#23422f',
    groundTop: '#6fae6a',
    accent: '#ffe6a0',
    weather: 'petals',
    daylight: true,
    shafts: true,
    bugs: true,
    fireflies: true,
    who: 'pip',
    whoX: 430,
    next: 'gate',
    nextName: 'THE VALE GATE',
  },

  gate: {
    id: 'gate',
    name: 'THE VALE GATE',
    kind: 'gate',
    w: 420,
    snowcaps: true,
    seed: 11,
    sky: ['#0a1028', '#151c3f', '#26315f', '#44538c'],
    far: '#1e2748',
    mid: '#151b35',
    near: '#0d1124',
    ground: '#090c1c',
    groundTop: '#39456f',
    accent: '#ffd56a',
    weather: 'rain',
    stars: true,
    next: 'hamlet',
    nextName: 'LOWBARROW',
  },

  hamlet: {
    id: 'hamlet',
    name: 'LOWBARROW',
    kind: 'stone',
    w: 900,
    snowcaps: true,
    birds: true,
    seed: 23,
    sky: ['#0e1838', '#1b2a58', '#334478', '#5a6ea8'],
    far: '#27335c',
    mid: '#19213f',
    near: '#10152a',
    ground: '#0c1024',
    groundTop: '#8fa0c8',
    accent: '#ffd56a',
    weather: 'snow',
    stars: true,
    smoke: true,
    who: 'elder',
    whoX: 540,
    next: 'grove',
    nextName: 'THE GROVE',
  },

  grove: {
    id: 'grove',
    name: 'THE GLOWING GROVE',
    kind: 'grove',
    w: 900,
    birds: true,
    seed: 37,
    sky: ['#04201b', '#0a3029', '#145045', '#2b7a63'],
    far: '#15463a',
    mid: '#0d2f26',
    near: '#071c16',
    ground: '#051611',
    groundTop: '#2f7a5c',
    accent: '#7bf0b8',
    weather: 'spores',
    fireflies: true,
    shafts: true,
    bugs: true,
    who: 'witch',
    whoX: 620,
    ambush: true,
    next: 'forge',
    nextName: 'THE FORGE',
  },

  forge: {
    id: 'forge',
    name: 'IRONBELLY’S FORGE',
    kind: 'forge',
    w: 860,
    seed: 53,
    sky: ['#190c10', '#2c1418', '#4a2020', '#7a3426'],
    far: '#3a1d1a',
    mid: '#271314',
    near: '#170c0e',
    ground: '#120909',
    groundTop: '#6b3a2c',
    accent: '#ff9c3c',
    weather: 'embers',
    smoke: true,
    who: 'smith',
    whoX: 560,
    next: 'barrow',
    nextName: 'THE BARROW',
  },

  barrow: {
    id: 'barrow',
    name: 'THE BARROW',
    kind: 'crypt',
    w: 860,
    snowcaps: true,
    seed: 71,
    sky: ['#080b1a', '#111735', '#1f2a54', '#3d4c80'],
    far: '#222b4d',
    mid: '#161c35',
    near: '#0e1224',
    ground: '#0a0d1c',
    groundTop: '#56618c',
    accent: '#bcd4ff',
    weather: 'wisps',
    bats: true,
    stars: true,
    who: 'ghost',
    whoX: 560,
    next: 'ash',
    nextName: 'THE ASH',
  },

  ash: {
    id: 'ash',
    name: 'THE ASH',
    kind: 'ash',
    w: 900,
    seed: 97,
    sky: ['#170710', '#2a0c15', '#4a1419', '#7d2420'],
    far: '#3c1418',
    mid: '#280d11',
    near: '#17080c',
    ground: '#12060a',
    groundTop: '#7a2a28',
    accent: '#ff6a5a',
    weather: 'ash',
    boss: true,
    bossX: 640,
    next: null,
  },
}

/** Who stands in each room, in the order you meet them. */
export const ORDER = ['meadow', 'gate', 'hamlet', 'grove', 'forge', 'barrow', 'ash']

/** The door out of a room sits here. */
export const doorX = (def) => def.w - 80
