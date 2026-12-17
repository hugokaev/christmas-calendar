// 17 December — the number that gets remembered.
//
// Day 17 asks for as many push-ups as you want and seals the total.
// Later days can read it back with sealedPushups() and use it against
// you. This filename does not look like Day17.jsx, so the day-finder
// skips it.

const KEY = 'day17-pushups'

/** { count, sealed, at } or null if day 17 was never finished. */
export function sealedPushups() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    return s && s.sealed ? s : null
  } catch {
    return null
  }
}

export function loadTally() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || { count: 0, sealed: false }
  } catch {
    return { count: 0, sealed: false }
  }
}

export function saveTally(t) {
  try {
    localStorage.setItem(KEY, JSON.stringify(t))
  } catch {
    // private mode: nothing is remembered. Lucky.
  }
}
