// Pictures that cover a day's box on the calendar trail.
//
// To give a day a picture: put the image in src/assets/, import it here,
// and add it to the list under that day's number. Days not listed keep
// the plain white box.
import day02 from './assets/box-day02.png'
import day04 from './assets/box-day04.png'
import day04Locked from './assets/box-day04-locked.png'

export const BOX_ART = {
  2: day02,
  4: day04,
}

// Optional spoiler-free picture shown instead until the day unlocks.
export const BOX_ART_LOCKED = {
  4: day04Locked,
}
