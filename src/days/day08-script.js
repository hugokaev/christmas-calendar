// Day 8 script — everything the characters say and make you do.
//
// HOW IT WORKS
//
// SCRIPT is a list of visits, played in order. Each visit happens at one
// place: 'bakery', 'lab', 'stable' or 'plant'. You walk into a place and
// tap the person inside to talk. Talking to the wrong person gets a
// wrong-place reply (see `wrong`) and doesn't move you on.
//
// A visit plays, in this order (leave out any part you don't need):
//
//   lines       what they say when you talk to them
//   exercise    { name, reps } or { name, seconds }
//                 reps:    "I did it" stays locked ~1 second per rep
//                 seconds: a countdown, then "I did it" unlocks
//                 retry: true adds an "I dropped, start again" button
//                 that restarts the countdown
//   after       what they say once the exercise is done
//   event       'powercut' | 'powerback' | 'egg'  (special moments)
//   eventLines  what is said after the event
//   wrong       replies if you talk to someone else during this visit,
//               e.g. { lab: ['...'] }. Anything left out uses
//               defaultWrong() at the bottom.
//
// A line is plain text (said by whoever is in that place) or
// { who: 'lab', text: '...' } for someone else. who: null = narrator.
//
// COLOURS: any mention of a person or place listed in MENTIONS is drawn
// in that place's colour automatically, so "go to the baker" shows
// "the baker" in red.

export const PLACES = {
  bakery: { name: 'THE BAKER', where: 'the baker', label: 'BAKERY', colour: '#e0413a' },
  lab: { name: 'THE SCIENTIST', where: 'the scientist', label: 'LAB', colour: '#3fae58' },
  stable: { name: 'THE STABLE OWNER', where: 'the stable owner', label: 'STABLE', colour: '#3d7cf0' },
  plant: { name: 'THE WORKER', where: 'the power plant', label: 'POWER PLANT', colour: '#e0a810' },
}

// Phrases that get coloured in dialogue, longest first.
export const MENTIONS = [
  ['the stable owner', 'stable'],
  ['the power plant', 'plant'],
  ['the scientist', 'lab'],
  ['the bakery', 'bakery'],
  ['the stable', 'stable'],
  ['the worker', 'plant'],
  ['the baker', 'bakery'],
  ['the lab', 'lab'],
]

export const INTRO = 'The scientist is waiting in the lab.'

export const EGG = {
  title: 'You got an egg!',
  text: 'It is warm. It hums. Check the top right of the calendar.',
}

export const SCRIPT = [
  // ── Ingredient 1: the loaf ──────────────────────────────────────
  {
    at: 'lab',
    lines: [
      'AH. A visitor. Don\'t touch the green jar.',
      'Tonight I attempt the GREATEST EXPERIMENT of the CENTURY.',
      'I need two ingredients. First: the breath of a fresh loaf.',
      'Go and see the baker.',
    ],
  },
  {
    at: 'bakery',
    lines: [
      'Shhh. My sourdough is sleeping. He has opinions.',
      'A fresh loaf? He won\'t rise without a lucky horseshoe.',
      'Get one from the stable owner. He says he\'s a man.',
    ],
  },
  {
    at: 'stable',
    lines: [
      'Good evening. I am a normal human man. *clop clop*',
      'A horseshoe? For the horses. Which I am not.',
      'Prove you are human too. Humans love squats.',
    ],
    exercise: { name: 'Squats', reps: 15 },
    after: [
      'A perfect human. Like me.',
      'Here\'s a horseshoe. It\'s warm. Don\'t ask. Take it to the baker.',
    ],
  },
  {
    at: 'bakery',
    lines: [
      'The horseshoe! Hold it up so he can see...',
      'He\'s RISING. Now knead the dough. One arm at a time. Properly.',
    ],
    exercise: { name: 'One-handed push-ups (5 each arm)', reps: 10 },
    after: [
      '*the loaf exhales*',
      'There. The breath of a fresh loaf, in a jar. Take it to the scientist.',
    ],
  },

  // ── Ingredient 2: the horse hair ────────────────────────────────
  {
    at: 'lab',
    lines: [
      'The breath! *the jar fogs up* It\'s angry. Good.',
      'Next: one hair from a horse\'s mane.',
      'Ask the stable owner. He\'ll say he isn\'t a horse. He is.',
    ],
  },
  {
    at: 'stable',
    lines: [
      'A horse hair? I have a HAIRSTYLE. It\'s called "the mane".',
      'Fine. But first, a sugar cube. For a friend. Not me.',
      'The baker has sugar cubes.',
    ],
  },
  {
    at: 'bakery',
    lines: [
      'Sugar? For HIM? He ate all of them last Christmas.',
      'One cube. But my sourdough needs hay to nap on.',
      'Get some from the stable owner. Ironic, I know.',
    ],
  },
  {
    at: 'stable',
    lines: [
      'My hay? I mean, the HORSES\' hay. My dinner. THEIR dinner.',
      'Fine. But humans must be strong to carry hay. Hold a plank.',
      'A minute and a half. If you drop, you start again. Those are the human rules.',
    ],
    exercise: { name: 'Plank', seconds: 90, retry: true },
    after: ['Here. I only licked it a little. Take it to the baker.'],
  },
  {
    at: 'bakery',
    lines: [
      '*the sourdough snuggles into the hay and snores*',
      'The sugar\'s on the top shelf, so HE can\'t reach it. Jump.',
    ],
    exercise: { name: 'Jumping jacks', reps: 50 },
    after: ['One sugar cube. Take it to the stable owner.'],
  },
  {
    at: 'stable',
    lines: [
      'THE CUBE. *crunch* My friend says thank you.',
      'Now the hair. Plucking it hurts. Do push-ups while I pull. Lots of them.',
    ],
    exercise: { name: 'Push-ups', reps: 35 },
    after: [
      '*pluck* NEEEIGH— I mean, ow. A human ow.',
      'One hair. Take it to the scientist. Tell no one.',
    ],
  },

  // ── Power cut ───────────────────────────────────────────────────
  {
    at: 'lab',
    lines: [
      'The hair. Oh, it\'s PERFECT.',
      '*the scientist drops it into the machine. Something inside growls.*',
      'Loaf breath. Horse hair. All that\'s missing now is... POWER.',
      'Every volt in the city, straight into this machine. All at once.',
      'Is that safe? Absolutely not. Put these goggles on.',
      'You\'ve earned this. Pull the lever.',
    ],
    event: 'powercut',
    eventLines: [
      '...I may have used all the electricity in the city.',
      'Go to the power plant. Down the street, to the right.',
    ],
  },
  {
    at: 'plant',
    lines: [
      'Oh. A visitor. I\'ve been awake for nine years.',
      'Let me guess: the scientist. He does this every year.',
      'The backup generator is that hamster wheel. The hamster quit in 2019.',
      'So it\'s you now. Get in. Thirty minutes.',
    ],
    exercise: { name: 'Run on the wheel', seconds: 30 * 60, run: true },
    after: [
      'Huh. The lights are back. Nobody\'s ever done that.',
      'Go back to the scientist. Tell him to stop.',
    ],
    event: 'powerback',
  },

  // ── Results and the egg ─────────────────────────────────────────
  {
    at: 'lab',
    lines: [
      'The machine is FINISHED. Behold, the result...',
      '*ding*',
      '...an egg.',
      'I don\'t know what\'s inside. Neither does the egg.',
      'It likes you. Keep it safe. Away from the green jar.',
    ],
    event: 'egg',
  },
]

const SENDER_LINES = {
  bakery: (t) => [`Why are you back? Go to ${t}.`],
  lab: (t) => [`Why are you here? Go to ${t}! The green jar is watching.`],
  stable: (t) => [`Hello again, fellow human. Go to ${t}.`],
  plant: (t) => [`...Go to ${t}. I'm too tired for this.`],
}

const CONFUSED_LINES = {
  bakery: (t) => [`You look lost. Try ${t}.`],
  lab: (t) => [`I didn't send for you. Shouldn't you be with ${t}?`],
  stable: (t) => [`I am a man. And you should be with ${t}.`],
  plant: (t) => [`Go to ${t}. Leave me alone.`],
}

export function defaultWrong(place, target, sender) {
  if (sender === null) return [{ who: null, text: 'The scientist is waiting in the lab.' }]
  const t = PLACES[target].where
  if (place === sender) return SENDER_LINES[place](t)
  return CONFUSED_LINES[place](t)
}

// Shown when a shop is shut during the power cut.
export const CLOSED_LINE = 'It\'s closed. Everything is dark. Somewhere inside, something neighs.'
