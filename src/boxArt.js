// Pictures that cover a day's box on the calendar trail.
//
// To give a day a picture: put the image in src/assets/, import it here,
// and add it to the list under that day's number. Days not listed keep
// the plain white box.
import day01 from './assets/box-day01.png'
import day02 from './assets/box-day02.png'
import day03 from './assets/box-day03.png'
import day04 from './assets/box-day04.png'
import day04Locked from './assets/box-day04-locked.png'
import day05 from './assets/box-day05.png'
import day06 from './assets/box-day06.png'
import day07 from './assets/box-day07.png'
import day09 from './assets/box-day09.png'
import day11 from './assets/box-day11.png'
import day13 from './assets/box-day13.png'
import day14 from './assets/box-day14.png'

export const BOX_ART = {
  1: day01,
  2: day02,
  3: day03,
  4: day04,
  5: day05,
  6: day06,
  7: day07,
  9: day09,
  11: day11,
  13: day13,
  14: day14,
}

// Optional spoiler-free picture shown instead until the day unlocks.
export const BOX_ART_LOCKED = {
  4: day04Locked,
}
