// Everything anybody says on 9 December, and what they want for it.
//
// Four people, four wards, one demon, in that order and no other. The
// tasks are real sets done on the floor — the page only waits for you
// to say you have done them — and the jokes are there because nobody
// has ever enjoyed being told to do twenty sit-ups.
//
// The lowercase filename keeps this out of the day-finder in index.js.

/** The four wards, in the order the valley hands them out. */
export const WARDS = [
  {
    id: 'hamlet',
    who: 'elder',
    ward: 'Ward of the Vale',
    short: 'VALE',
    name: 'squats',
    count: '40',
    brief: 'Forty squats, right here in the square. All the way down, every one.',
  },
  {
    id: 'grove',
    who: 'witch',
    ward: 'Ward of Embers',
    short: 'EMBERS',
    name: 'push-ups',
    count: '30',
    brief: 'Thirty push-ups, on the moss, chest to the ground, where she can see you.',
  },
  {
    id: 'forge',
    who: 'smith',
    ward: 'Ward of Iron',
    short: 'IRON',
    name: 'sit-ups',
    count: '60',
    brief: 'Sixty sit-ups, on a floor nobody has swept since 1706. No stopping at fifty.',
  },
  {
    id: 'barrow',
    who: 'ghost',
    ward: 'Ward of Stillness',
    short: 'STILLNESS',
    name: 'plank',
    count: '2 min',
    brief: 'Two minutes in a plank. He has four hundred years. He can wait.',
  },
]

export const TASK_OF = Object.fromEntries(WARDS.map((w) => [w.who, w]))
export const WARD_AT = Object.fromEntries(WARDS.map((w) => [w.id, w]))

/** What each one says: before the set, and after it. */
export const TALK = {
  pip: {
    name: 'Pip the Hopeful',
    colour: '#bfe3a0',
    first: [
      'Hello, traveller! Lovely morning. Flowers are out, bees are working, nobody has been crushed by anything.',
      'I have a quest for you. I have been holding on to it for weeks and you are the first person to walk past.',
      'Down the valley there is a gate, and past the gate there is a village, and past the village there is... well. Malakar.',
      'Baron of the Unearned Rest. He has convinced an entire valley to lie down, and they have not got up since.',
      'Four people down there still want to fight him. They will each ask you for something. It will be sweaty.',
      'Take the path east, through the gate. And traveller — whatever you do down there, do not sit down.',
    ],
    task: [],
    after: [
      'Still here? The gate is that way. The flowers will keep.',
      '"Good luck. I would come, but somebody has to watch the bees."',
    ],
  },
  elder: {
    name: 'Mayor Bramblewick',
    colour: '#e3c27a',
    first: [
      'Welcome, traveller! You have arrived at a bad time, which is the only time anyone arrives.',
      'Malakar has taken the altar at the end of the valley. Baron of the Unearned Rest.',
      'He does not burn villages. He simply makes everyone extremely comfortable, forever.',
      'Gordon has not stood up since Tuesday. Gordon was a dancer.',
      'You can beat him, but not as you are. You need four wards, and wards are not given. They are earned.',
      'Mine is first, and mine is the dull one.',
    ],
    task: ['Fifteen squats. Nobody has ever written a song about squats. Do them anyway.'],
    after: [
      'Ward of the Vale. Look at you, glowing slightly.',
      'Straight on east to the grove. Sister Nettle has the next one. Do not wander — there is nothing out there but wolves and regret.',
    ],
  },

  witch: {
    name: 'Sister Nettle',
    colour: '#7bf0b8',
    first: [
      'Mm. You smell of panic and travel. Good. That is the right smell.',
      'The Ward of Embers is a warming spell, and it will not catch on a cold body.',
      'So warm yourself up. Where I can see you.',
    ],
    task: ['Ten push-ups. Not later. I have watched three heroes say "later" and all three are now cushions.'],
    after: [
      'There. Hot as a kettle. Take it, and stop pulling that face, it was ten.',
      'The forge is next, through the trees. Grumthar is loud but he is honest.',
    ],
  },

  smith: {
    name: 'Grumthar Ironbelly',
    colour: '#ff9c3c',
    first: [
      'You want iron? Everyone wants iron. Nobody wants to pay for iron.',
      'I will not take coin. I will take sit-ups, done properly, on that floor.',
      'That floor has not been swept since my father died. He would have liked that.',
    ],
    task: ['Twenty sit-ups. I count out loud and I count honestly.'],
    after: [
      'Hm. Respectable. Your form was a crime but the number was honest.',
      'Ward of Iron. Do not get it wet, do not sit on it.',
      'The barrow is past the gate behind me. Barnaby is in there. He is dead, and he will tell you about it.',
    ],
  },

  ghost: {
    name: 'Barnaby the Disappointed',
    colour: '#bcd4ff',
    first: [
      'Oh. A living one. How nice. How brief.',
      'I died waiting for something. I cannot remember what. That is the whole tragedy, really.',
      'The Ward of Stillness is mine to give, and stillness is the hardest thing you own.',
    ],
    task: ['Thirty seconds in a plank. Not a rest. A plank. If you drop, you start again, and I will say nothing, which is worse.'],
    after: [
      'You shook at twenty-two seconds and you held anyway. That is the ward. That is literally what the ward is.',
      'Four wards. He is through there, in the ash. Do not sit down.',
    ],
  },
}

/** Malakar, who talks far too much for someone about to lose. */
export const MALAKAR = {
  name: 'MALAKAR',
  colour: '#ff6a5a',
  meet: [
    'Ah. The one with the lantern and the opinions.',
    'Sit down. There is a chair. I had it brought in for you.',
    'You have walked, what, a mile? Two? You must be exhausted. Nobody would blame you.',
    'No? Then you have four wards and I have three rings of comfort. Break them if you can.',
  ],
  rounds: [
    {
      ring: 'WARMTH',
      taunt: 'My first ring is WARMTH. Nobody has ever left a warm room on purpose.',
      name: 'jump squats',
      count: '40',
      brief: 'Forty jump squats. Explosive. Leave the floor every single one.',
      back: 'MALAKAR drops and does sixty of his own, one wing behind his back, counting out loud.',
      backSet: '60 jump squats',
      broke: 'The warmth goes out of the air. He stops smiling.',
    },
    {
      ring: 'SOFTNESS',
      taunt: 'My second is SOFTNESS. Feel your knees agreeing with me.',
      name: 'burpees',
      count: '30',
      brief: 'Thirty burpees. Chest to the floor, up, jump. No pausing at the top.',
      back: 'MALAKAR answers with fifty burpees, still holding the mace, still looking at you.',
      backSet: '50 burpees',
      broke: 'Something in the ring cracks. He drags the mace off the floor.',
    },
    {
      ring: 'TOMORROW',
      taunt: 'My last is TOMORROW. You could do all of this tomorrow.',
      name: 'mountain climbers',
      count: '80',
      brief: 'Eighty mountain climbers, fast, knees driving. Count both legs.',
      back: 'MALAKAR does a hundred, hits ninety-nine, starts again from one out of spite.',
      backSet: '100 mountain climbers',
      broke: 'The last ring falls apart. He is just a large bird with a stick now.',
    },
    {
      ring: 'NOTHING LEFT',
      taunt: 'No rings. No chair. No tomorrow. Come on then, bird.',
      name: 'clap push-ups',
      count: '20',
      brief: 'Twenty clap push-ups. Hands off the floor every rep. End him.',
      back: 'MALAKAR gets down to answer, and his arms do not come back up.',
      backSet: '20 clap push-ups',
      broke: 'MALAKAR goes down like a dropped wardrobe.',
    },
  ],
  hitLines: [
    'MALAKAR staggers. The mace scrapes a furrow in the ash.',
    'MALAKAR drops to one knee and swings at nothing.',
    'MALAKAR screams. The chains behind him snap, one by one.',
    'MALAKAR does not get up.',
  ],
  swipes: [
    'He swings back. The ash lifts off the floor and so do you.',
    'The mace comes down where you were standing a half-second ago.',
    'He bellows, and the braziers all blow out at once.',
  ],
  dead: [
    'Malakar lies still in the ash. The braziers go out, one by one.',
    'Somewhere behind you, in the village, a man called Gordon stands up for the first time in four days.',
  ],
}

/** The opening card, and the signpost at the gate. */
export const INTRO = [
  'A valley, the ninth of December, and something at the end of it that wants you comfortable.',
  'Walk right. Talk to everyone. Do what they ask.',
]

/** What the day actually costs you, once the story is over. */
export const DEFAULT_TITLE = 'THE VALE’S PRICE'
export const DEFAULT_ITEMS = [
  '40 push-ups',
  '60 sit-ups',
  'a 2 km run, outside, in the cold',
]

/** The pack that jumps you halfway through the grove. */
export const WOLVES = {
  who: 'THE PACK',
  colour: '#8fa6d8',
  meet: [
    'Something moves in the moss. Then four somethings. Then teeth.',
    'Wolves. Lean, patient, and extremely interested in a bird travelling alone.',
    'There is no talking your way out of this one. Kick.',
  ],
  name: 'flying kicks',
  count: '15',
  brief: 'Fifteen flying kicks. Actual ones, off the floor, both legs, no half measures.',
  after: [
    'The last one looks at you, decides it has somewhere else to be, and goes there.',
    'The grove is quiet again. Nettle has not moved an inch, and is applauding slowly.',
  ],
}

/** The odd thing that happens in each place on the way through. */
export const EVENTS = {
  storm: {
    who: 'THE GATE',
    colour: '#9fd8ff',
    lines: [
      'The wind comes down the valley like it has been waiting for you.',
      'Head down. Lean into it. The gate is at the far end and it is not coming to you.',
    ],
  },
  gordon: {
    who: 'GORDON',
    colour: '#cbb08a',
    down: [
      'Gordon is horizontal on a bench. Gordon has been horizontal since Tuesday.',
      '"...is it still Tuesday?"',
      '"Tell Malakar I said the cushion thing was a good idea, actually."',
    ],
    up: [
      'Gordon is standing. Gordon is, frankly, amazed about it.',
      '"I can see over the wall! There is a whole other bit of village!"',
    ],
  },
  heat: {
    who: 'THE FORGE',
    colour: '#ff9c3c',
    lines: [
      'The forge is venting. Ember storm, right down the middle of the yard.',
      'Grumthar is at the far end, entirely unbothered. Run it before the heat drives you back.',
    ],
    failed: 'The heat drives you back to the gate. Again.',
  },
  wisps: {
    who: 'THE BARROW',
    colour: '#bcd4ff',
    lines: [
      'The barrow swallows your lantern whole.',
      'Three cold lights are drifting in the dark. Walk into each one and it will remember how to burn.',
      'Barnaby will not come out until all three are lit. Barnaby is very particular.',
    ],
    done: 'The third wisp catches. The barrow comes back out of the dark, and there is somebody standing in it.',
  },
  crown: [
    'The valley comes out to the square — Bramblewick, Nettle, Grumthar, Barnaby, and Gordon, standing up.',
    'They have found a crown. It is slightly too big and definitely stolen.',
  ],
}
