// The Chicken Hero's Sword, earned at the end of day 9. It's kept on
// this device and shown by the sword button on the calendar
// (src/extras/top/HugoSword.jsx), next to Gabriel's egg.
const SWORD_KEY = 'day09-sword'

export function hasSword() {
  try {
    return localStorage.getItem(SWORD_KEY) === '1'
  } catch {
    return false
  }
}

export function giveSword() {
  try {
    localStorage.setItem(SWORD_KEY, '1')
  } catch {
    // Storage blocked: the sword just won't be remembered.
  }
}
