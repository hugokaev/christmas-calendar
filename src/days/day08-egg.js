// The egg you earn at the end of day 8. It's kept on this device and
// shown by the egg button on the calendar (src/extras/top/GabrielEgg.jsx).
const EGG_KEY = 'day08-egg'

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
