// The egg you earn at the end of day 8. It's kept on this device and
// shown by the egg button on the calendar (src/extras/top/GabrielEgg.jsx).
//
// Later days give it EXP, which grows it through the stages in
// egg-stages.jsx. EXP is kept on this device too.
const EGG_KEY = 'day08-egg'
const EXP_KEY = 'egg-exp'
const CLAIMED_KEY = 'egg-exp-claimed' // which days have already paid out

export function hasEgg() {
  try {
    return localStorage.getItem(EGG_KEY) === '1'
  } catch {
    return false
  }
}

export function giveEgg() {
  try {
    localStorage.setItem(EGG_KEY, '1')
  } catch {
    // Storage blocked: the egg just won't be remembered.
  }
}

export function getEggExp() {
  try {
    return Number(localStorage.getItem(EXP_KEY)) || 0
  } catch {
    return 0
  }
}

function claimedList() {
  try {
    return JSON.parse(localStorage.getItem(CLAIMED_KEY)) ?? []
  } catch {
    return []
  }
}

export function hasClaimedExp(source) {
  return claimedList().includes(source)
}

// Gives `amount` EXP once per `source` (e.g. 'day10'). Returns the EXP
// before and after, or null if that source has already paid out.
export function addEggExp(source, amount) {
  if (hasClaimedExp(source)) return null
  const before = getEggExp()
  const after = before + amount
  try {
    localStorage.setItem(EXP_KEY, String(after))
    localStorage.setItem(CLAIMED_KEY, JSON.stringify([...claimedList(), source]))
  } catch {
    // Storage blocked: the EXP just won't be remembered.
  }
  return { before, after }
}
