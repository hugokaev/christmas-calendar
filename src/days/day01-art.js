// The pixels of day 1.
//
// Every sprite is written out as rows of characters, one character to
// a pixel, so the art is readable and editable as text. The letters
// are looked up in PALETTE below; a dot is nothing at all.
//
// Nothing here is shared with another day: the filename deliberately
// does not look like Day01.jsx, so the day-finder in index.js skips it.

export const PALETTE = {
  R: '#c0392b', // the coat
  D: '#7e2017', // the coat, in shadow
  L: '#e2645a', // the coat, caught by the fire
  W: '#f6f7fb', // fur, and snow
  G: '#cbd3e0', // fur, in shadow
  S: '#e8b887', // skin
  K: '#c0875a', // skin, in shadow
  N: '#cf6a56', // a nose that has been out in the cold
  B: '#17171c', // boots, belt, pupils
  Y: '#f2c94c', // the buckle, and lit windows
  O: '#9c7a2a', // gold, in shadow
  P: '#efe3c4', // paper
  T: '#a08a5e', // the writing on it
  E: '#2f6b3f', // pine
  F: '#1d4a2b', // pine, in shadow
  M: '#8a5a33', // timber
  H: '#5c3a20', // timber, in shadow
  X: '#2a2f3e', // silhouette
}

/** Turn rows of characters into something that can be drawn fast. */
function sprite(rows) {
  return { w: rows[0].length, h: rows.length, rows }
}

/**
 * Santa's head, without his eyes — those are drawn on afterwards, so
 * one head can look pleased, then disappointed, then furious.
 */
export const HEAD = sprite([
  '..............WW....',
  '.............WWWW...',
  '............WWWW....',
  '..........RRRR......',
  '........RRRRRR......',
  '......RRRRRRRRR.....',
  '....RRRRRRRRRRRRR...',
  '..RRRRRRRRRRRRRRRR..',
  '.DDDDDDDDDDDDDDDDDD.',
  '.WWWWWWWWWWWWWWWWWW.',
  '.WWWWWWWWWWWWWWWWWW.',
  '..SSSSSSSSSSSSSSSS..',
  '..SSSSSSSSSSSSSSSS..',
  '..SSSSSSSSSSSSSSSS..',
  '..KSSSSSSSSSSSSSSK..',
  '..WSSSSSNNNNSSSSSW..',
  '..WWSSSSNNNNSSSSWW..',
  '..WWWWSSSSSSSSWWWW..',
  '..WWWWWWWWWWWWWWWW..',
  '...WWWWWWWWWWWWWW...',
  '....WWWWWWWWWWWW....',
  '.....WWWWWWWWWW.....',
  '......WWWWWWWW......',
  '.......WWWWWW.......',
])

/** Where the eyes go on that head, and how they look. */
export const EYES = {
  // pleased with the world
  happy: [
    'BB....BB',
    'BB....BB',
  ],
  // reading something he does not like
  reading: [
    'BBB..BBB',
    '........',
  ],
  // looking straight at you
  cross: [
    'B......B',
    'BB....BB',
  ],
}

/** And the brows above them, which do most of the acting. */
export const BROWS = {
  happy: [
    'WW....WW',
  ],
  reading: [
    'WWW..WWW',
  ],
  cross: [
    'W......W',
    '.WW..WW.',
  ],
}

export const BODY = sprite([
  '....WWWWWWWWWWWW....',
  '...RRRRRRRRRRRRRR...',
  '..RRRRRRRRRRRRRRRR..',
  '.RRRRRRRRRRRRRRRRRR.',
  'RRRRRRRRRRRRRRRRRRRR',
  'RRRRRRRRRRRRRRRRRRRR',
  'RRRRRRRRRRRRRRRRRRRR',
  'DRRRRRRRRRRRRRRRRRRD',
  'BBBBBBBBBBBBBBBBBBBB',
  'BBBBBBBBYYYYBBBBBBBB',
  'BBBBBBBBYOOYBBBBBBBB',
  'DRRRRRRRRRRRRRRRRRRD',
  'RRRRRRRRRRRRRRRRRRRR',
  'RRRRRRRRRRRRRRRRRRRR',
  'DRRRRRRRRRRRRRRRRRRD',
  'WWWWWWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWWWWWW',
  '.GGGG........GGGG...',
  '.BBBB........BBBB...',
  'BBBBBB......BBBBBB..',
  'BBBBBB......BBBBBB..',
])

/** An arm hanging down, and one held up with something in it. */
export const ARM_DOWN = sprite([
  'RRRR',
  'RRRR',
  'RRRR',
  'DRRR',
  'RRRR',
  'RRRR',
  'DRRR',
  'WWWW',
  'WWWW',
  'BBBB',
  'BBBB',
])

export const ARM_UP = sprite([
  'BBBB',
  'BBBB',
  'WWWW',
  'WWWW',
  'RRRR',
  'DRRR',
  'RRRR',
  'RRRR',
  'DRRR',
  'RRRR',
  'RRRR',
])

/** The list, which is longer than he was expecting. */
export const SCROLL = sprite([
  'PPPPPPPPPPPP',
  'PTTTTTTTTTTP',
  'PPPPPPPPPPPP',
  'PTTTTTTTTTTP',
  'PPPPPPPPPPPP',
  'PTTTTTTTTTTP',
  'PPPPPPPPPPPP',
  'PTTTTTTTTTTP',
  'PPPPPPPPPPPP',
  'PTTTTTTTTTTP',
  'PPPPPPPPPPPP',
  'PTTTTTTTTTTP',
  'PPPPPPPPPPPP',
  'PTTTTTTTTTTP',
  'PPPPPPPPPPPP',
  'PTTTTTTTTTTP',
  'PPPPPPPPPPPP',
])

/** Two reindeer and a sleigh, in silhouette against the moon. */
export const SLEIGH = sprite([
  '..........................................XX........',
  '.....XX..................XX...............XXX.......',
  '.X...XX.X...........X....XX.X.............XXXX......',
  '.XX.XXXXX..........XX...XXXXX........XXXXXXXXXX.....',
  '..XXXXXXX...........XXXXXXXXX.......XXXXXXXXXXXX....',
  '...XXXXXXXXXX........XXXXXXXXXXX....XXXXXXXXXXXXX...',
  '...XXXXXXXXXX........XXXXXXXXXXX....XXXXXXXXXXXXX...',
  '....XXXXXXXX..........XXXXXXXXX.....XXXXXXXXXXXXX...',
  '....XX...XX...........XX....XX......XXXXXXXXXXXXX...',
  '....XX...XX...........XX....XX.......XXXXXXXXXXX....',
  '....XX...XX...........XX....XX........XXXXXXXXX.....',
  '.....X....X............X.....X.........XXXXXXX......',
])

/** A cabin with the fire going. */
export const CABIN = sprite([
  '..........WW..........',
  '.........WWWW.........',
  '.........HHHH.........',
  '.....WWWWWWWWWWWW.....',
  '....WWWWWWWWWWWWWW....',
  '...WWWWWWWWWWWWWWWW...',
  '..WWWWWWWWWWWWWWWWWW..',
  '.HHHHHHHHHHHHHHHHHHHH.',
  '.MMMMMMMMMMMMMMMMMMMM.',
  '.MMYYYMMMMMMMMMMYYYMM.',
  '.MMYYYMMMHHHHMMMYYYMM.',
  '.MMMMMMMMHYYHMMMMMMMM.',
  '.MMMMMMMMHHHHMMMMMMMM.',
  '.MMMMMMMMHHHHMMMMMMMM.',
  '.HHHHHHHHHHHHHHHHHHHH.',
])

export const TREE_BIG = sprite([
  '....W....',
  '....E....',
  '...WEE...',
  '...EEE...',
  '..EEEEE..',
  '..WEEEE..',
  '.EEEEEEE.',
  '.EEEEEEE.',
  'WEEEEEEEE',
  'EEEEEEEEE',
  'FFFFEFFFF',
  '....M....',
  '....M....',
  '...WMW...',
])

export const TREE_SMALL = sprite([
  '...W...',
  '...E...',
  '..EEE..',
  '..WEE..',
  '.EEEEE.',
  '.EEEEE.',
  'WEEEEEE',
  'FFFEFFF',
  '...M...',
  '..WMW..',
])

/**
 * Draw one sprite with its top-left corner at (x, y), at `scale`
 * screen pixels per sprite pixel. `tint` paints every solid pixel one
 * colour instead, which is how the silhouettes are done.
 */
export function drawSprite(ctx, spr, x, y, scale = 1, tint = null) {
  for (let row = 0; row < spr.h; row++) {
    const line = spr.rows[row]
    for (let col = 0; col < spr.w; col++) {
      const key = line[col]
      if (key === '.' || key === undefined) continue
      ctx.fillStyle = tint || PALETTE[key] || '#ff00ff'
      ctx.fillRect(x + col * scale, y + row * scale, scale, scale)
    }
  }
}

/** Draw rows of characters straight in, for eyes and brows. */
export function drawRows(ctx, rows, x, y, scale, colour) {
  ctx.fillStyle = colour
  for (let row = 0; row < rows.length; row++) {
    for (let col = 0; col < rows[row].length; col++) {
      if (rows[row][col] === '.') continue
      ctx.fillRect(x + col * scale, y + row * scale, scale, scale)
    }
  }
}
