// The question bank for day 9.
//
// Five tiers of correct answer, worth one point through to five. They
// are all right; the ones nobody else would have said are worth more,
// which is the whole game.
//
// Matching is forgiving in two ways: it ignores case, spaces, accents,
// punctuation and a leading "the" (see clean), and it offers you the
// full answer when you have given part of it or mistyped it (nearest).
//
// The filename deliberately does not look like Day09.jsx, so the
// day-finder in index.js ignores it.

export const TIERS = ['common', 'less', 'uncommon', 'rare', 'wild']

export const SCORES = { common: 1, less: 2, uncommon: 3, rare: 4, wild: 5 }

export const TIER_NAMES = {
  common: 'COMMON',
  less: 'LESS OBVIOUS',
  uncommon: 'UNCOMMON',
  rare: 'RARE',
  wild: 'WILDCARD',
}

/** Five points a question, seven questions. */
export const MAX_SCORE = 35

export const QUESTIONS = [
  {
    ask: 'NAME SOMETHING YOU MIGHT FIND INSIDE A CHRISTMAS CRACKER',
    common: ['paper crown', 'joke'],
    less: ['plastic ring', 'little metal puzzle'],
    uncommon: ['mini screwdriver', 'nail clippers'],
    rare: ['fortune telling fish', 'tiny tape measure'],
    wild: ['miniature spirit level', 'tiny shoehorn'],
  },
  {
    ask: 'NAME A GIFT THAT WOULD BE A NIGHTMARE TO WRAP',
    common: ['bike', 'football'],
    less: ['guitar', 'teddy bear'],
    uncommon: ['rocking horse', 'houseplant'],
    rare: ['floor lamp', 'watering can'],
    wild: ['open umbrella', 'fully assembled drum kit'],
  },
  {
    ask: 'NAME A FOOD YOU WOULD FIND ON A BRITISH CHRISTMAS DINNER TABLE',
    common: ['turkey', 'roast potatoes'],
    less: ['brussels sprouts', 'pigs in blankets'],
    uncommon: ['stuffing', 'parsnips'],
    rare: ['bread sauce', 'red cabbage'],
    wild: ['chestnuts', 'roast goose'],
  },
  {
    ask: 'NAME SOMETHING THAT COULD GIVE AWAY SOMEONE SNEAKING DOWNSTAIRS TO OPEN PRESENTS',
    common: ['creaky stair', 'barking dog'],
    less: ['rustling wrapping paper', 'squeaky door'],
    uncommon: ['phone torch', 'jangling keys'],
    rare: ['motion sensor light', 'knocking a bauble off the tree'],
    wild: ['accidentally stepping on a singing christmas decoration', 'doorbell camera catching their reflection'],
  },
  {
    ask: 'NAME SOMETHING A SNOWMAN COULD HAVE FOR A NOSE IF YOU HAVE RUN OUT OF CARROTS',
    common: ['stick', 'pebble'],
    less: ['button', 'lump of coal'],
    uncommon: ['pine cone', 'brussels sprout'],
    rare: ['candy cane', 'gherkin'],
    wild: ['cocktail sausage', 'chocolate finger', 'dildo'],
  },
  {
    ask: 'NAME SOMETHING MENTIONED IN THE TWELVE DAYS OF CHRISTMAS',
    common: ['partridge', 'pear tree'],
    less: ['gold rings', 'turtle doves'],
    uncommon: ['french hens', 'swans'],
    rare: ['drummers', 'calling birds'],
    wild: ['maids', 'pipers'],
  },
  {
    ask: 'NAME SOMETHING FROM CHRISTMAS YOU COULD STILL FIND IN YOUR HOUSE IN JULY',
    common: ['fairy lights', 'baubles'],
    less: ['wrapping paper', 'christmas cards'],
    uncommon: ['unused gift tags', 'christmas crackers'],
    rare: ['pine needles in the carpet', 'a forgotten chocolate coin'],
    wild: ['a cracker joke someone kept because it was actually funny', 'last years christmas pudding'],
  },
]

/** Strip everything that should not stop an answer counting. */
export function clean(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')   // accents
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Which tier an answer falls into, or null if it is not on the list. */
export function grade(question, answer) {
  const said = clean(answer)
  if (!said) return null
  for (let i = TIERS.length - 1; i >= 0; i--) {
    const tier = TIERS[i]
    if ((question[tier] || []).some((one) => clean(one) === said)) return tier
  }
  return null
}

// Words that carry no meaning on their own, so they never count as a
// match by themselves.
const FILLER = new Set(['a', 'an', 'the', 'of', 'and', 'on', 'in', 'to', 'for', 'off', 'it', 'was'])

function words(text) {
  return clean(text).split(' ').filter((w) => w && !FILLER.has(w))
}

/** Crude plural trimming, so "drums" finds "drum kit". */
function stem(word) {
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`
  if (word.length > 4 && word.endsWith('es')) return word.slice(0, -2)
  if (word.length > 3 && word.endsWith('s')) return word.slice(0, -1)
  return word
}

/**
 * How many edits turn one word into the other, counting a swapped
 * pair of letters as one — "forg" for "frog" is the commonest typo
 * there is, and plain Levenshtein charges two for it.
 */
function distance(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 99
  const rows = []
  for (let i = 0; i <= a.length; i++) rows.push(new Array(b.length + 1).fill(0))
  for (let i = 0; i <= a.length; i++) rows[i][0] = i
  for (let j = 0; j <= b.length; j++) rows[0][j] = j

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + cost,
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, rows[i - 2][j - 2] + 1)
      }
      rows[i][j] = best
    }
  }
  return rows[a.length][b.length]
}

/**
 * The answer they were going for.
 *
 * Two ways in. Either they mistyped it — one slip in a short word, a
 * couple in a long one — or they gave part of it: "drums" and "drum
 * kit" both point at "fully assembled drum kit". Part-answers have to
 * match on whole words, so "ring" finds "plastic ring" but "r" finds
 * nothing, and the shortest answer containing those words wins, so a
 * guess is corrected up to the thing it is actually part of.
 */
export function nearest(question, answer) {
  const said = clean(answer)
  if (said.length < 3) return null
  const saidWords = words(answer).map(stem)
  if (saidWords.length === 0) return null

  let typo = null
  let partial = null

  for (const tier of TIERS) {
    for (const one of question[tier] || []) {
      const target = clean(one)
      if (target === said) return null   // already exact; nothing to suggest

      // a mistyping of the whole thing
      const allowed = target.length <= 5 ? 1 : target.length <= 9 ? 2 : 3
      const d = distance(said, target)
      if (d <= allowed && (!typo || d < typo.d)) typo = { word: one, tier, d }

      // or part of it: every word they gave is in the answer
      const targetWords = words(one).map(stem)
      const covered = saidWords.every((w) => targetWords.includes(w))
      if (covered) {
        const extra = targetWords.length - saidWords.length
        if (!partial || extra < partial.extra) partial = { word: one, tier, extra }
      }
    }
  }

  if (typo && (!partial || typo.d <= 1)) return typo
  return partial || typo
}

/** All seven, in a different order every time. */
export function sevenQuestions() {
  return [...QUESTIONS].sort(() => Math.random() - 0.5)
}
