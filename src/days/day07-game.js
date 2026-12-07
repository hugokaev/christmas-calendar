// The simulation behind day 7.
//
// No rendering and no React in here: this only knows where everyone
// is, who is shooting whom and how the storm is doing. day07-3d.js
// draws it and Day07.jsx wires it to the page.
//
// The world is flat, so positions are x and y and the renderer treats
// y as depth. Height only exists for the buildings.

// A proper island. Big enough that there is somewhere to go, and
// busy enough that you will run into somebody on the way there.
export const WORLD = 4100

// The town layout below was drawn against a 2600-wide map, so every
// position is scaled through this. The buildings keep their own
// sizes, which is what keeps the streets wide.
const S = WORLD / 3000

// How far the paved town reaches from the middle. The trees keep out
// of it and the renderer paves exactly this much.
export const TOWN = 920

// A hundred in the lobby. Ninety-nine of them are not you.
const BOT_COUNT = 99

// You can take four times what anybody else can. It is your advent
// calendar; you are allowed to be the main character.
export const PLAYER_HP = 400
const FIGHTER_R = 15
const PLAYER_SPEED = 248
// How quickly you reach that speed, and how quickly you shed it.
// Higher is snappier; these are tuned so a tap of W is a short step
// rather than a teleport.
const ACCEL = 14
const BRAKE = 11
const BOT_SPEED = 158

// Tryhard decorations. Everybody in this lobby picked their gamertag
// at eleven years old and has had to live with it since.
const TAGS = [
  (n) => `xX_${n.replace(/ /g, '')}_Xx`,
  (n) => `${n.replace(/ /g, '')}YT`,
  (n) => `${n.replace(/ /g, '')}_2008`,
  (n) => `Lil ${n}`,
  (n) => `${n} (on phone)`,
  (n) => `${n}ingtonSmythe`,
  (n) => `NotThe${n.replace(/ /g, '')}`,
  (n) => `${n} 4 PM`,
  (n) => `${n}_but_tired`,
  (n) => `Big${n.replace(/ /g, '')}Energy`,
  (n) => `${n.replace(/ /g, '')}_fan_01`,
  (n) => `the real ${n}`,
  (n) => `${n}, allegedly`,
  (n) => `${n.replace(/ /g, '')}69420`,
  (n) => `${n} (dad's account)`,
  (n) => `ur mum's ${n}`,
  (n) => `${n.replace(/ /g, '')}_UK`,
  (n) => `${n} but british`,
  (n) => `Sir ${n}`,
  (n) => `${n.replace(/ /g, '')}OnMain`,
  (n) => `${n} (no wifi)`,
  (n) => `${n}???`,
  (n) => `${n.replace(/ /g, '')}_x_${n.replace(/ /g, '').slice(0, 3)}`,
  (n) => `${n} the third`,
  (n) => `definitely not ${n}`,
  (n) => `${n.replace(/ /g, '')}_zzz`,
]

// A skin each. Nobody drops in without a cosmetic.
// The lobby. Everyone you are shooting at is somebody's favourite
// picture from the internet. `kind` is what the renderer draws.
export const SKINS = [
  { kind: 'sahur',       name: 'Tung Tung Sahur' },
  { kind: 'tralalero',   name: 'Tralalero Tralala' },
  { kind: 'bombardiro',  name: 'Bombardiro Crocodilo' },
  { kind: 'patapim',     name: 'Brr Brr Patapim' },
  { kind: 'chimpanzini', name: 'Chimpanzini Bananini' },
  { kind: 'skibidi',     name: 'Skibidi' },
  { kind: 'ballerina',   name: 'Ballerina Cappuccina' },
  { kind: 'cappuccino',  name: 'Cappuccino Assassino' },
  { kind: 'bombini',     name: 'Bombombini Gusini' },
  { kind: 'labubu',      name: 'Labubu' },
  { kind: 'moodeng',     name: 'Moo Deng' },
  { kind: 'pesto',       name: 'Pesto' },
  { kind: 'sixseven',    name: 'Six Seven' },
  { kind: 'punch',       name: 'Punch The Monkey' },
  { kind: 'brainrot',    name: 'Steal A Brainrot' },
  { kind: 'sahur',       name: 'Sahur (dad\'s account)' },
  { kind: 'tralalero',   name: 'Three Nike Shark' },
  { kind: 'bombardiro',  name: 'Crocodile Bomber' },
  { kind: 'patapim',     name: 'Nose Tree' },
  { kind: 'chimpanzini', name: 'Banana Monke' },
  { kind: 'skibidi',     name: 'Toilet Man' },
  { kind: 'ballerina',   name: 'Latte Girl' },
  { kind: 'cappuccino',  name: 'Double Shot' },
  { kind: 'bombini',     name: 'Goose Bomber' },
  { kind: 'labubu',      name: 'Pop Mart Gremlin' },
  { kind: 'moodeng',     name: 'Bouncy Hippo' },
  { kind: 'pesto',       name: 'Big Chunky Penguin' },
  { kind: 'sixseven',    name: '6 7 Kid' },
  { kind: 'punch',       name: 'Ichikawa Zoo Legend' },
  { kind: 'brainrot',    name: 'Brainrot Thief' },
  { kind: 'skibidi',     name: 'Ohio Final Boss' },
  { kind: 'chillguy',    name: 'Chill Guy' },
]

export const GUNS = {
  pistol:  { name: 'PISTOL',     tier: 'grey',   damage: 19, cool: 0.34, speed: 820,  spread: 0.05, pellets: 1 },
  smg:     { name: 'SMG',        tier: 'green',  damage: 8,  cool: 0.07, speed: 900,  spread: 0.12, pellets: 1 },
  ar:      { name: 'ASSAULT',    tier: 'blue',   damage: 13, cool: 0.11, speed: 980,  spread: 0.07, pellets: 1 },
  // The pump is a one-shot: connect at all and they are gone. Six
  // pellets still leave the barrel, because one pellet does not look
  // like a shotgun, but any of them is the end of it.
  shotgun: { name: 'PUMP',       tier: 'gold',   damage: 999, cool: 0.9, speed: 760, spread: 0.26, pellets: 6 },
  // The mega laser is not a bullet at all. It is a beam that is on
  // for as long as you hold the trigger, and it goes through people.
  laser:   { name: 'MEGA LASER', tier: 'mythic', damage: 999, cool: 0.05, speed: 2600, spread: 0.0, pellets: 1, beam: true },
}

/**
 * How hard the other ninety-nine hit each other.
 *
 * They shoot at full strength at you and you shoot back at full
 * strength, but between themselves it is a scratch. The island stays
 * busy and crowded instead of emptying out while you are still
 * looking for a gun — the storm is what thins them, not each other.
 */
const BOT_VS_BOT = 0.1

/**
 * What a shot actually takes off.
 *
 * Full strength whenever you are at either end of it. Between two
 * bots it is capped first, so the one-shot weapons do not undo this:
 * a bot with the pump still cannot clear the island.
 */
function dealt(fromYou, target, dmg) {
  if (fromYou || target.you) return dmg
  return Math.min(dmg, 20) * BOT_VS_BOT
}

const GUN_KEYS = ['pistol', 'smg', 'ar', 'shotgun']

// Scaled to the bigger island, and one extra ring, so a match still
// comes to a head in a couple of minutes rather than a hike.
const PHASES = [
  { wait: 15, close: 15, r: 1420 },
  { wait: 12, close: 13, r: 950 },
  { wait: 10, close: 11, r: 600 },
  { wait: 9,  close: 10, r: 360 },
  { wait: 8,  close: 8,  r: 200 },
  { wait: 7,  close: 7,  r: 100 },
  { wait: 6,  close: 9,  r: 28 },
]

function rand(a, b) { return a + Math.random() * (b - a) }
function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v }

/**
 * Closest distance squared from a point to the line the bullet
 * travelled this frame.
 *
 * Testing only where a bullet lands misses anyone it jumped over: at
 * 2400 units a second a bullet moves about 38 units between frames,
 * which is further than a person is wide.
 */
function segDist2(ax, ay, bx, by, cx, cy) {
  const dx = bx - ax
  const dy = by - ay
  const len2 = dx * dx + dy * dy
  let t = len2 > 0 ? ((cx - ax) * dx + (cy - ay) * dy) / len2 : 0
  t = clamp(t, 0, 1)
  const qx = ax + dx * t
  const qy = ay + dy * t
  return (cx - qx) * (cx - qx) + (cy - qy) * (cy - qy)
}

/**
 * Tilted Towers: a tight block of tall buildings around a crossroads,
 * with the clock tower in the middle and houses scattered outside.
 */
/**
 * Tilted Towers, opened right up: four small blocks around a wide
 * crossroads with the clock tower in the middle, and houses dotted
 * out in the fields. The streets are deliberately far too wide — it
 * is nicer to run around in than it is realistic.
 */
function makeBuildings() {
  const out = []
  const C = WORLD / 2
  const push = (x, y, w, d, h, kind) => out.push({ x, y, w, h: d, height: h, kind })

  // four corner blocks, well back from the crossroads
  const towers = [
    [-620, -600, 170, 150, 330], [-380, -620, 140, 140, 440], [-600, -360, 150, 150, 270],
    [ 300, -610, 180, 150, 390], [ 540, -580, 140, 140, 300], [ 320, -350, 150, 140, 230],
    [-620,  320, 170, 150, 300], [-370,  360, 140, 140, 410], [-600,  570, 150, 150, 240],
    [ 310,  330, 170, 150, 470], [ 550,  370, 140, 140, 280], [ 320,  580, 150, 140, 350],
  ]
  for (const [dx, dy, w, d, h] of towers) push(C + dx * S, C + dy * S, w, d, h, 'tower')

  // the clock tower, alone in the middle with room all round it
  push(C - 55 * S, C - 60 * S, 110, 110, 620, 'clock')

  // houses out in the fields, spread thin so there is always a way past
  const houses = [
    [240, 300, 180, 150, 110], [2000, 320, 190, 150, 120], [300, 2000, 180, 150, 115],
    [2040, 2020, 180, 150, 125], [1280, 190, 170, 140, 105], [220, 1280, 160, 140, 100],
    [2120, 1260, 170, 150, 110], [1280, 2160, 180, 150, 118],
    [640, 560, 140, 120, 95], [1880, 620, 150, 130, 100],
    [620, 1900, 140, 130, 98], [1900, 1920, 150, 120, 104],
  ]
  for (const [x, y, w, d, h] of houses) push(x * S, y * S, w, d, h, 'house')

  return out
}

function makeTrees() {
  const out = []
  const C = WORLD / 2
  for (let i = 0; i < 400; i++) {
    const x = rand(60, WORLD - 60)
    const y = rand(60, WORLD - 60)
    // the town is paved, and nothing grows through tarmac
    if (Math.abs(x - C) < TOWN && Math.abs(y - C) < TOWN) continue
    out.push({ x, y, r: rand(14, 24), h: rand(70, 130) })
  }
  return out
}

export function createGame({ onEvent }) {
  const buildings = makeBuildings()
  const trees = makeTrees()

  const fighters = []
  const bullets = []
  const loot = []
  const beams = []      // laser flashes, drawn then forgotten

  const storm = {
    cx: WORLD / 2, cy: WORLD / 2, r: WORLD * 0.78, from: WORLD * 0.78,
    target: WORLD * 0.78, phase: 0, timer: PHASES[0].wait, closing: false,
  }
  let elapsed = 0
  let over = null
  let placement = 0
  let yaw = 0
  // how close you have to be before E will reach it, and what is in
  // reach right now
  const REACH = 72
  let nearest = null

  function blocked(x, y, r) {
    for (const b of buildings) {
      if (x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h) return b
    }
    return null
  }

  /**
   * A spot with nothing in it. Random darts first, because that keeps
   * the drops spread out; then a sweep of the whole map on a grid,
   * which cannot fail while there is one clear square left. Landing
   * inside a building and not being able to move was the old bug, and
   * it came from giving up after a fixed number of darts and using
   * whatever the last throw happened to be.
   */
  function freeSpot(r, darts = 60) {
    for (let i = 0; i < darts; i++) {
      const x = rand(r + 30, WORLD - r - 30)
      const y = rand(r + 30, WORLD - r - 30)
      if (!blocked(x, y, r)) return { x, y }
    }
    const step = 40
    const cells = []
    for (let x = r + 30; x < WORLD - r - 30; x += step) {
      for (let y = r + 30; y < WORLD - r - 30; y += step) {
        if (!blocked(x, y, r)) cells.push({ x, y })
      }
    }
    if (cells.length) return cells[Math.floor(Math.random() * cells.length)]
    // nowhere at all at this size: take the loosest spot going
    return { x: WORLD / 2, y: WORLD / 2 }
  }

  /** Last resort: if somebody is inside a wall, shove them out of it. */
  function pushOut(f, r = FIGHTER_R) {
    for (let n = 0; n < 8; n++) {
      const b = blocked(f.x, f.y, r)
      if (!b) return
      // out by whichever face is closest
      const left = f.x - (b.x - r)
      const right = (b.x + b.w + r) - f.x
      const up = f.y - (b.y - r)
      const down = (b.y + b.h + r) - f.y
      const least = Math.min(left, right, up, down)
      if (least === left) f.x = b.x - r - 1
      else if (least === right) f.x = b.x + b.w + r + 1
      else if (least === up) f.y = b.y - r - 1
      else f.y = b.y + b.h + r + 1
      f.x = clamp(f.x, r, WORLD - r)
      f.y = clamp(f.y, r, WORLD - r)
    }
  }

  // ── who is playing ────────────────────────────────────────────────

  const player = {
    id: 0, you: true, name: 'YOU', x: 0, y: 0, hp: PLAYER_HP, shield: 0,
    alive: true, aim: 0, gun: 'pistol', cool: 0, kills: 0, hurt: 0,
    speed: PLAYER_SPEED, skin: SKINS[SKINS.length - 1], step: 0, vx: 0, vy: 0,
  }
  fighters.push(player)

  const shuffled = SKINS.slice(0, SKINS.length - 1).sort(() => Math.random() - 0.5)
  for (let i = 0; i < BOT_COUNT; i++) {
    fighters.push({
      id: i + 1, you: false, name: '',
      x: 0, y: 0, hp: 100, shield: 0, alive: true, aim: rand(0, 6.28),
      gun: 'pistol', cool: rand(0, 1), kills: 0, hurt: 0,
      speed: BOT_SPEED * rand(0.86, 1.08), step: rand(0, 6),
      think: 0, wanderX: rand(200, WORLD - 200), wanderY: rand(200, WORLD - 200),
      skill: rand(0.5, 1), stuck: 0,
      skin: shuffled[i % shuffled.length],
    })
    // name them after the face they are wearing, so the kill feed
    // reads like an argument between posters
    const me = fighters[fighters.length - 1]
    me.name = Math.random() < 0.8
      ? TAGS[Math.floor(Math.random() * TAGS.length)](me.skin.name)
      : me.skin.name
  }

  // Everyone picks their own landing spot, and you land clear of them.
  for (const f of fighters) {
    if (f.you) continue
    const spot = freeSpot(FIGHTER_R + 10)
    f.x = spot.x
    f.y = spot.y
    pushOut(f)
  }
  for (let tries = 0; tries < 60; tries++) {
    // room to turn round in, rather than nose against a wall
    const spot = freeSpot(FIGHTER_R + 46)
    player.x = spot.x
    player.y = spot.y
    let nearest = Infinity
    for (const f of fighters) {
      if (f.you) continue
      nearest = Math.min(nearest, dist2(player.x, player.y, f.x, f.y))
    }
    if (nearest > 320 * 320) break
  }
  pushOut(player, FIGHTER_R)

  // ── what there is to find ─────────────────────────────────────────

  for (let i = 0; i < 180; i++) {
    const spot = freeSpot(22)
    const x = spot.x
    const y = spot.y
    loot.push({
      x, y,
      gun: GUN_KEYS[Math.floor(rand(0, GUN_KEYS.length))],
      shield: Math.random() < 0.3,
      taken: false, bob: rand(0, 6.28),
    })
  }

  // One mega laser, at the foot of the clock tower. Everyone knows
  // where it is, which is the point.
  loot.push({
    x: WORLD / 2 + 110, y: WORLD / 2 + 10,
    gun: 'laser', shield: false, taken: false, bob: 0, mega: true,
  })

  // ── input ─────────────────────────────────────────────────────────

  const keys = new Set()
  const stick = { active: false, dx: 0, dy: 0 }
  let firing = false

  // ── fighting ──────────────────────────────────────────────────────

  /** Hand an item to somebody and mark it gone. */
  function take(f, item) {
    if (item.taken) return
    item.taken = true
    if (item.shield) {
      f.shield = Math.min(100, f.shield + 50)
      if (f.you) onEvent?.({ type: 'pickup', what: 'SHIELD' })
    } else {
      f.gun = item.gun
      if (f.you) onEvent?.({ type: 'pickup', what: GUNS[item.gun].name, mega: item.mega })
      else if (item.mega) onEvent?.({ type: 'megagone', who: f.name })
    }
  }

  function slide(f, nx, ny) {
    if (!blocked(nx, f.y, FIGHTER_R)) f.x = nx
    else if (f.vx) f.vx = 0
    if (!blocked(f.x, ny, FIGHTER_R)) f.y = ny
    else if (f.vy) f.vy = 0
    f.x = clamp(f.x, FIGHTER_R, WORLD - FIGHTER_R)
    f.y = clamp(f.y, FIGHTER_R, WORLD - FIGHTER_R)
  }

  function alive() { return fighters.filter((f) => f.alive) }

  /** Is there a wall between these two points? */
  function sees(ax, ay, bx, by) {
    const dx = bx - ax
    const dy = by - ay
    const steps = Math.min(60, Math.ceil(Math.hypot(dx, dy) / 24))
    for (let i = 1; i < steps; i++) {
      const k = i / steps
      if (blocked(ax + dx * k, ay + dy * k, 2)) return false
    }
    return true
  }

  /**
   * Who the player is pointing at.
   *
   * The world is flat and the camera is not, so lining a shot up by
   * eye is harder than it looks. Anyone inside a generous cone, in
   * range and not behind a wall counts, and the closest to the middle
   * of the cone wins. Shots then go exactly at them.
   */
  const ASSIST_CONE = 0.42
  const ASSIST_RANGE = 1100

  function aimedAt(f) {
    let best = null
    let bestOff = ASSIST_CONE
    for (const o of fighters) {
      if (!o.alive || o === f) continue
      const dx = o.x - f.x
      const dy = o.y - f.y
      const range = Math.hypot(dx, dy)
      if (range > ASSIST_RANGE) continue
      let off = Math.abs(Math.atan2(dy, dx) - f.aim)
      while (off > Math.PI) off = Math.abs(off - Math.PI * 2)
      // a wider cone up close, where you cannot miss anyway
      const cone = ASSIST_CONE * (range < 260 ? 1.8 : 1)
      if (off > cone) continue
      if (!sees(f.x, f.y, o.x, o.y)) continue
      const score = off / cone
      if (score < bestOff) { bestOff = score; best = o }
    }
    return best
  }

  function shoot(f, angle) {
    const gun = GUNS[f.gun]
    if (f.cool > 0) return
    f.cool = gun.cool

    // Your shots lock onto whoever you are pointing at and travel
    // fast enough to be as good as instant. Damage is the gun's own.
    const lock = f.you ? aimedAt(f) : null
    const aim = lock ? Math.atan2(lock.y - f.y, lock.x - f.x) : angle
    const spread = f.you ? (lock ? 0 : gun.spread * 0.4) : gun.spread
    const speed = f.you ? Math.max(gun.speed, 2400) : gun.speed

    // the beam is instant: nothing travels, the line is simply drawn
    // and whoever is standing in it is finished
    if (gun.beam) {
      const RANGE = 2600
      const ex = f.x + Math.cos(aim) * RANGE
      const ey = f.y + Math.sin(aim) * RANGE
      // walls stop it, so find how far it actually reaches first
      let far = RANGE
      for (let d = 24; d < RANGE; d += 18) {
        if (blocked(f.x + Math.cos(aim) * d, f.y + Math.sin(aim) * d, 2)) { far = d; break }
      }
      const hx = f.x + Math.cos(aim) * far
      const hy = f.y + Math.sin(aim) * far
      const reach = FIGHTER_R + (f.you ? 16 : 6)
      for (const o of fighters) {
        if (!o.alive || o.id === f.id) continue
        if (segDist2(f.x, f.y, hx, hy, o.x, o.y) < reach * reach) {
          hurt(o, dealt(f.you, o, gun.damage), f.id)
          if (f.you) onEvent?.({ type: 'hit', down: !o.alive })
        }
      }
      // the drawn beam starts out past the muzzle: from your own eyes
      // the first stretch of it is inside your head, and filled the
      // screen with purple
      const START = 90
      beams.push({
        x: f.x + Math.cos(aim) * START,
        y: f.y + Math.sin(aim) * START,
        a: aim, len: Math.max(20, far - START), life: 0.1, you: f.you,
      })
      if (f.you) onEvent?.({ type: 'shot', beam: true })
      return
    }

    for (let p = 0; p < gun.pellets; p++) {
      const a = aim + rand(-spread, spread)
      const sx = f.x + Math.cos(a) * (FIGHTER_R + 6)
      const sy = f.y + Math.sin(a) * (FIGHTER_R + 6)
      bullets.push({
        x: sx, y: sy, px: sx, py: sy,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        dmg: gun.damage,
        owner: f.id, life: 1.1,
        you: f.you, beam: false,
      })
    }
    if (f.you) onEvent?.({ type: 'shot', beam: false })
  }

  function hurt(f, amount, byId) {
    if (!f.alive) return
    let left = amount
    if (f.shield > 0) {
      const taken = Math.min(f.shield, left)
      f.shield -= taken
      left -= taken
    }
    f.hp -= left
    f.hurt = 0.22

    if (f.hp <= 0) {
      f.alive = false
      f.hp = 0
      const by = fighters.find((o) => o.id === byId)
      if (by) by.kills += 1
      placement = alive().length + 1
      onEvent?.({
        type: 'down',
        who: f.name,
        by: by ? by.name : 'the storm',
        youDidIt: Boolean(by?.you),
        youDied: Boolean(f.you),
        left: alive().length,
      })
      if (f.you) {
        over = 'dead'
        onEvent?.({ type: 'dead', place: placement })
      } else if (alive().length === 1 && alive()[0].you) {
        over = 'win'
        onEvent?.({ type: 'win', kills: player.kills })
      }
    }
  }

  // ── the loop ──────────────────────────────────────────────────────

  function update(dt) {
    if (over) return
    elapsed += dt

    storm.timer -= dt
    const phase = PHASES[Math.min(storm.phase, PHASES.length - 1)]
    if (!storm.closing && storm.timer <= 0) {
      storm.closing = true
      storm.timer = phase.close
      storm.from = storm.r
      storm.target = phase.r
      onEvent?.({ type: 'storm', phase: storm.phase + 1 })
    } else if (storm.closing) {
      const k = 1 - clamp(storm.timer / phase.close, 0, 1)
      storm.r = storm.from + (storm.target - storm.from) * k
      if (storm.timer <= 0) {
        storm.closing = false
        storm.phase = Math.min(storm.phase + 1, PHASES.length - 1)
        storm.timer = PHASES[storm.phase].wait
        const drift = (storm.r - PHASES[storm.phase].r) * 0.5
        storm.cx = clamp(storm.cx + rand(-drift, drift), storm.r, WORLD - storm.r)
        storm.cy = clamp(storm.cy + rand(-drift, drift), storm.r, WORLD - storm.r)
      }
    }

    const stormDps = 1 + storm.phase * 1.6

    // you — movement is relative to where the camera is pointing
    if (player.alive) {
      // Never let the player be stuck.
      //
      // slide() moves one axis at a time, which is the right way to
      // walk along a wall — but if the point you are standing on is
      // itself inside a building, then every neighbouring point is
      // too, both axes are refused every frame, and you are welded
      // to the spot with no way out. Rather than hunt for every way
      // that could happen, check for it directly: if the ground
      // underneath you is solid, shove yourself out of it.
      if (blocked(player.x, player.y, FIGHTER_R)) {
        pushOut(player, FIGHTER_R)
        player.vx = 0
        player.vy = 0
      }
      let fwd = 0
      let side = 0
      if (keys.has('w') || keys.has('arrowup')) fwd += 1
      if (keys.has('s') || keys.has('arrowdown')) fwd -= 1
      if (keys.has('d') || keys.has('arrowright')) side += 1
      if (keys.has('a') || keys.has('arrowleft')) side -= 1
      if (stick.active) { side += stick.dx; fwd -= stick.dy }

      const len = Math.hypot(fwd, side)
      let wantX = 0
      let wantY = 0
      if (len > 0) {
        fwd /= len
        side /= len
        const sin = Math.sin(yaw)
        const cos = Math.cos(yaw)
        // Right-hand side of the facing direction. Looking along
        // (sin, cos), the player's right is (-cos, sin) — getting
        // this backwards is what made A and D swap over.
        wantX = (sin * fwd - cos * side) * player.speed
        wantY = (cos * fwd + sin * side) * player.speed
      }

      // Ease on and ease off rather than snapping between stopped and
      // full tilt: you get up to speed in about a tenth of a second
      // and coast for about the same, which is what makes it feel
      // like a person running instead of a cursor being dragged.
      const grip = len > 0 ? ACCEL : BRAKE
      const k = 1 - Math.exp(-grip * dt)
      player.vx += (wantX - player.vx) * k
      player.vy += (wantY - player.vy) * k
      if (Math.abs(player.vx) < 2) player.vx = 0
      if (Math.abs(player.vy) < 2) player.vy = 0

      if (player.vx || player.vy) {
        slide(player, player.x + player.vx * dt, player.y + player.vy * dt)
        player.step += dt * 9 * Math.min(1, Math.hypot(player.vx, player.vy) / player.speed)
      }
      player.aim = Math.atan2(Math.cos(yaw), Math.sin(yaw))
      player.cool -= dt
      if (firing) shoot(player, player.aim)
    }

    // them
    for (const f of fighters) {
      if (!f.alive || f.you) continue
      f.cool -= dt
      f.think -= dt

      const d = Math.hypot(f.x - storm.cx, f.y - storm.cy)
      let goalX
      let goalY
      let target = null

      if (d > storm.r - 70) {
        goalX = storm.cx
        goalY = storm.cy
      } else {
        let best = Infinity
        for (const o of fighters) {
          if (!o.alive || o === f) continue
          const dd = dist2(f.x, f.y, o.x, o.y)
          if (dd < best) { best = dd; target = o }
        }
        if (target && best < 620 * 620) {
          goalX = target.x
          goalY = target.y
        } else {
          if (f.think <= 0) {
            f.think = rand(2, 5)
            f.wanderX = clamp(storm.cx + rand(-storm.r * 0.7, storm.r * 0.7), 80, WORLD - 80)
            f.wanderY = clamp(storm.cy + rand(-storm.r * 0.7, storm.r * 0.7), 80, WORLD - 80)
          }
          goalX = f.wanderX
          goalY = f.wanderY
        }
      }

      let ang = Math.atan2(goalY - f.y, goalX - f.x)
      // A city is full of corners to get wedged on. If they have not
      // moved for a moment, set off sideways instead.
      if (f.stuck > 0.5) ang += 1.4
      const close = target ? Math.sqrt(dist2(f.x, f.y, target.x, target.y)) : Infinity
      const move = close < 170 ? -0.35 : 1
      const was = { x: f.x, y: f.y }
      slide(f, f.x + Math.cos(ang) * f.speed * dt * move, f.y + Math.sin(ang) * f.speed * dt * move)
      const went = Math.hypot(f.x - was.x, f.y - was.y)
      f.stuck = went < f.speed * dt * 0.3 ? f.stuck + dt : 0
      if (f.stuck > 1.4) f.stuck = 0
      if (went > 0.1) f.step += dt * 9

      if (target && close < 440) {
        f.aim = Math.atan2(target.y - f.y, target.x - f.x)
        const wobble = (1 - f.skill) * 0.5 + (close / 440) * 0.22
        if (Math.random() < 0.6) shoot(f, f.aim + rand(-wobble, wobble))
      } else {
        f.aim = ang
      }
    }

    for (const f of fighters) {
      if (!f.alive) continue
      const d = Math.hypot(f.x - storm.cx, f.y - storm.cy)
      if (d > storm.r) hurt(f, stormDps * dt, null)
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i]
      b.px = b.x
      b.py = b.y
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.life -= dt
      let gone = b.life <= 0 || b.x < 0 || b.y < 0 || b.x > WORLD || b.y > WORLD
      if (!gone && blocked(b.x, b.y, 2)) gone = true
      if (!gone) {
        for (const f of fighters) {
          if (!f.alive || f.id === b.owner) continue
          const reach = b.you ? FIGHTER_R + 16 : FIGHTER_R + 4
          if (segDist2(b.px, b.py, b.x, b.y, f.x, f.y) < reach * reach) {
            hurt(f, dealt(b.you, f, b.dmg), b.owner)
            if (b.you) onEvent?.({ type: 'hit', down: !f.alive })
            gone = true
            break
          }
        }
      }
      if (gone) bullets.splice(i, 1)
    }

    for (let i = beams.length - 1; i >= 0; i--) {
      beams[i].life -= dt
      if (beams[i].life <= 0) beams.splice(i, 1)
    }

    // What you are standing over, and whether you asked for it.
    // Everybody else still just walks into things; you have to press
    // E, so you cannot lose a gun you like by wandering past a worse
    // one.
    nearest = null
    let nearestD = REACH * REACH
    for (const item of loot) {
      if (item.taken) continue
      item.bob += dt * 3

      if (player.alive) {
        const d = dist2(player.x, player.y, item.x, item.y)
        if (d < nearestD) { nearestD = d; nearest = item }
      }

      for (const f of fighters) {
        if (!f.alive || f.you) continue
        if (dist2(f.x, f.y, item.x, item.y) < 34 * 34) {
          take(f, item)
          break
        }
      }
    }

    for (const f of fighters) if (f.hurt > 0) f.hurt -= dt
  }

  /** The little map in the corner, still drawn in 2D. */
  /**
   * The map in the corner, drawn the way the rest of the day is: pen
   * on paper. Buildings are outlines, the storm is hatched over the
   * ground you cannot stand on, and everyone is a mark rather than a
   * dot of colour.
   */
  function drawMap(ctx, size) {
    const k = size / WORLD
    ctx.clearRect(0, 0, size, size)
    ctx.fillStyle = '#f4efe1'
    ctx.fillRect(0, 0, size, size)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    // the two roads, ruled faintly
    ctx.strokeStyle = 'rgba(27,26,24,0.22)'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(0, size / 2); ctx.lineTo(size, size / 2)
    ctx.moveTo(size / 2, 0); ctx.lineTo(size / 2, size)
    ctx.stroke()

    // the buildings, as little boxes
    ctx.lineWidth = 1
    for (const b of buildings) {
      ctx.fillStyle = b.kind === 'clock' ? 'rgba(168,117,20,0.35)' : 'rgba(27,26,24,0.12)'
      ctx.fillRect(b.x * k, b.y * k, b.w * k, b.h * k)
      ctx.strokeStyle = '#1b1a18'
      ctx.strokeRect(b.x * k, b.y * k, b.w * k, b.h * k)
    }

    // everything outside the circle is scribbled over
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, size, size)
    ctx.arc(storm.cx * k, storm.cy * k, storm.r * k, 0, 6.3, true)
    ctx.closePath()
    ctx.clip()
    ctx.strokeStyle = 'rgba(106,63,176,0.55)'
    ctx.lineWidth = 1
    for (let i = -size; i < size; i += 5) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + size, size); ctx.stroke()
    }
    ctx.restore()

    // the circle itself, dashed the way you would draw it
    ctx.strokeStyle = '#4a2b86'
    ctx.lineWidth = 1.6
    ctx.setLineDash([4, 3])
    ctx.beginPath(); ctx.arc(storm.cx * k, storm.cy * k, storm.r * k, 0, 6.3); ctx.stroke()
    ctx.setLineDash([])

    // the mega laser gets a star
    const mega = loot.find((l) => l.mega && !l.taken)
    if (mega) {
      const mx = mega.x * k
      const my = mega.y * k
      ctx.strokeStyle = '#8a3fb0'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI
        ctx.moveTo(mx - Math.cos(a) * 4, my - Math.sin(a) * 4)
        ctx.lineTo(mx + Math.cos(a) * 4, my + Math.sin(a) * 4)
      }
      ctx.stroke()
    }

    // everybody else is a cross; you are a ring with a dot in it
    for (const f of fighters) {
      if (!f.alive) continue
      const x = f.x * k
      const y = f.y * k
      if (f.you) {
        ctx.strokeStyle = '#1b1a18'
        ctx.lineWidth = 1.6
        ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.3); ctx.stroke()
        ctx.fillStyle = '#1b1a18'
        ctx.beginPath(); ctx.arc(x, y, 1.4, 0, 6.3); ctx.fill()
      } else {
        ctx.strokeStyle = '#c0241c'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(x - 2.6, y - 2.6); ctx.lineTo(x + 2.6, y + 2.6)
        ctx.moveTo(x + 2.6, y - 2.6); ctx.lineTo(x - 2.6, y + 2.6)
        ctx.stroke()
      }
    }
  }

  function snapshot() {
    return {
      onTarget: player.alive ? Boolean(aimedAt(player)) : false,
      hp: Math.max(0, Math.round(player.hp)),
      maxHp: PLAYER_HP,
      shield: Math.round(player.shield),
      kills: player.kills,
      left: alive().length,
      gun: GUNS[player.gun],
      storm: {
        closing: storm.closing,
        timer: Math.max(0, storm.timer),
        phase: storm.phase + 1,
        outside: Math.hypot(player.x - storm.cx, player.y - storm.cy) > storm.r,
      },
      over,
      placement,
      elapsed,
    }
  }

  return {
    update,
    drawMap,
    snapshot,
    keys,
    /** What you could pick up this moment, for the prompt on screen. */
    nearby() {
      if (!nearest || nearest.taken) return null
      return {
        what: nearest.shield ? 'SHIELD' : GUNS[nearest.gun].name,
        tier: nearest.shield ? 'shield' : GUNS[nearest.gun].tier,
        mega: Boolean(nearest.mega),
      }
    },
    /** E. Takes whatever you are standing over. */
    grab() {
      if (!nearest || nearest.taken || !player.alive) return false
      take(player, nearest)
      nearest = null
      return true
    },
    stick,
    setFiring(v) { firing = v },
    setYaw(v) { yaw = v },
    get yaw() { return yaw },
    world() { return { buildings, trees, loot, fighters, bullets, beams, storm } },
    get player() { return player },
  }
}
