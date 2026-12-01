// The simulation behind day 7.
//
// No rendering and no React in here: this only knows where everyone
// is, who is shooting whom and how the storm is doing. day07-3d.js
// draws it and Day07.jsx wires it to the page.
//
// The world is flat, so positions are x and y and the renderer treats
// y as depth. Height only exists for the buildings.

// A small island on purpose: everybody is in each other's way within
// a few seconds, so a match is over in a couple of minutes.
export const WORLD = 1500

// The layout below was drawn for a much bigger map. Rather than
// re-place every building by hand, every position is pulled in by
// this; the buildings themselves stay the size they were, so the
// place is tighter and busier.
const S = WORLD / 2600

const BOT_COUNT = 19

// You can take four times what anybody else can. It is your advent
// calendar; you are allowed to be the main character.
export const PLAYER_HP = 400
const FIGHTER_R = 15
const PLAYER_SPEED = 215
const BOT_SPEED = 158

const NAMES = [
  'Tinsel', 'Krampus', 'Jinglz', 'FrostByte', 'SleighKing', 'NoelNoScope',
  'Grinchy', 'YuleLog', 'Snowbean', 'Mistletoe', 'Baubl3', 'Reind33r',
  'SantaCl4us', 'IcicleIke', 'Figgy', 'Comet', 'Blitzen', 'WrapRat',
  'ChimneySweep',
]

// A skin each. Nobody drops in without a cosmetic.
// The lobby. Everyone you are shooting at is somebody's favourite
// picture from the internet. `kind` is what the renderer draws.
export const SKINS = [
  { kind: 'khaled',  name: 'DJ Khaled' },
  { kind: 'chungus', name: 'Big Chungus' },
  { kind: 'grimace', name: 'Grimace' },
  { kind: 'shrek',   name: 'Shrek' },
  { kind: 'chad',    name: 'Gigachad' },
  { kind: 'doge',    name: 'Doge' },
  { kind: 'amogus',  name: 'Amogus' },
  { kind: 'troll',   name: 'Trollface' },
  { kind: 'moai',    name: 'Moai' },
  { kind: 'skibidi', name: 'Skibidi' },
  { kind: 'pepe',    name: 'Pepe' },
  { kind: 'wojak',   name: 'Wojak' },
  { kind: 'doge',    name: 'Cheems' },
  { kind: 'stonks',  name: 'Stonks' },
  { kind: 'chad',    name: 'Sigma' },
  { kind: 'troll',   name: 'Rickroll' },
  { kind: 'grimace', name: 'Purple Guy' },
  { kind: 'moai',    name: 'Stone Face' },
  { kind: 'pepe',    name: 'Sadge' },
]

export const GUNS = {
  pistol:  { name: 'PISTOL',     tier: 'grey',   damage: 19, cool: 0.34, speed: 820,  spread: 0.05, pellets: 1 },
  smg:     { name: 'SMG',        tier: 'green',  damage: 8,  cool: 0.07, speed: 900,  spread: 0.12, pellets: 1 },
  ar:      { name: 'ASSAULT',    tier: 'blue',   damage: 13, cool: 0.11, speed: 980,  spread: 0.07, pellets: 1 },
  shotgun: { name: 'PUMP',       tier: 'gold',   damage: 11, cool: 0.9,  speed: 760,  spread: 0.26, pellets: 6 },
  laser:   { name: 'MEGA LASER', tier: 'mythic', damage: 34, cool: 0.42, speed: 2600, spread: 0.0,  pellets: 1, beam: true },
}

const GUN_KEYS = ['pistol', 'smg', 'ar', 'shotgun']

const PHASES = [
  { wait: 12, close: 10, r: 560 },
  { wait: 10, close: 9,  r: 380 },
  { wait: 9,  close: 8,  r: 240 },
  { wait: 8,  close: 8,  r: 140 },
  { wait: 7,  close: 7,  r: 70 },
  { wait: 6,  close: 9,  r: 24 },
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
function makeBuildings() {
  const out = []
  const C = WORLD / 2
  const push = (x, y, w, d, h, kind) => out.push({ x, y, w, h: d, height: h, kind })

  // the tower block, either side of two streets
  const towers = [
    [-520, -480, 190, 170, 330], [-300, -500, 150, 150, 440], [-120, -470, 160, 140, 250],
    [ 110, -490, 200, 170, 390], [ 330, -460, 150, 140, 300],
    [-540, -250, 160, 180, 270], [-320, -230, 130, 130, 520], [ 150, -240, 180, 160, 360],
    [ 360, -220, 170, 150, 230],
    [-560,  100, 200, 180, 300], [-300,  120, 150, 160, 410], [-110,  140, 140, 130, 240],
    [ 140,  110, 190, 170, 470], [ 360,  130, 160, 150, 280],
    [-520,  360, 180, 160, 350], [-260,  380, 160, 140, 260], [ 120,  370, 170, 160, 320],
    [ 350,  350, 150, 150, 400],
  ]
  for (const [dx, dy, w, d, h] of towers) push(C + dx * S, C + dy * S, w, d, h, 'tower')

  // the clock tower, in the middle of the crossroads
  push(C - 60 * S, C - 70 * S, 120, 120, 620, 'clock')

  // houses out in the fields
  const houses = [
    [240, 300, 200, 160, 110], [1980, 330, 220, 170, 120], [300, 1980, 210, 160, 115],
    [2020, 2000, 200, 170, 125], [1250, 220, 180, 150, 105], [250, 1250, 170, 150, 100],
    [2080, 1240, 190, 160, 110], [1260, 2120, 200, 160, 118],
    [760, 640, 150, 130, 95], [1760, 700, 160, 140, 100],
    [700, 1800, 150, 140, 98], [1800, 1820, 160, 130, 104],
  ]
  for (const [x, y, w, d, h] of houses) push(x * S, y * S, w, d, h, 'house')

  return out
}

function makeTrees() {
  const out = []
  const C = WORLD / 2
  for (let i = 0; i < 70; i++) {
    const x = rand(60, WORLD - 60)
    const y = rand(60, WORLD - 60)
    // the city is paved
    if (Math.abs(x - C) < 650 * S && Math.abs(y - C) < 620 * S) continue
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

  function blocked(x, y, r) {
    for (const b of buildings) {
      if (x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h) return b
    }
    return null
  }

  // ── who is playing ────────────────────────────────────────────────

  const player = {
    id: 0, you: true, name: 'YOU', x: 0, y: 0, hp: PLAYER_HP, shield: 0,
    alive: true, aim: 0, gun: 'pistol', cool: 0, kills: 0, hurt: 0,
    speed: PLAYER_SPEED, skin: SKINS[SKINS.length - 1], step: 0,
  }
  fighters.push(player)

  const shuffled = SKINS.slice(0, SKINS.length - 1).sort(() => Math.random() - 0.5)
  for (let i = 0; i < BOT_COUNT; i++) {
    fighters.push({
      id: i + 1, you: false, name: NAMES[i % NAMES.length],
      x: 0, y: 0, hp: 100, shield: 0, alive: true, aim: rand(0, 6.28),
      gun: 'pistol', cool: rand(0, 1), kills: 0, hurt: 0,
      speed: BOT_SPEED * rand(0.86, 1.08), step: rand(0, 6),
      think: 0, wanderX: rand(200, WORLD - 200), wanderY: rand(200, WORLD - 200),
      skill: rand(0.5, 1), stuck: 0,
      skin: shuffled[i % shuffled.length],
    })
  }

  // Everyone picks their own landing spot, and you land clear of them.
  for (const f of fighters) {
    if (f.you) continue
    let tries = 0
    do {
      f.x = rand(140, WORLD - 140)
      f.y = rand(140, WORLD - 140)
      tries++
    } while (blocked(f.x, f.y, FIGHTER_R + 6) && tries < 40)
  }
  for (let tries = 0; tries < 400; tries++) {
    player.x = rand(220, WORLD - 220)
    player.y = rand(220, WORLD - 220)
    // room to turn round in, rather than nose against a wall
    if (blocked(player.x, player.y, FIGHTER_R + 46)) continue
    let nearest = Infinity
    for (const f of fighters) {
      if (f.you) continue
      nearest = Math.min(nearest, dist2(player.x, player.y, f.x, f.y))
    }
    if (nearest > 320 * 320) break
  }

  // ── what there is to find ─────────────────────────────────────────

  for (let i = 0; i < 34; i++) {
    let x
    let y
    let tries = 0
    do {
      x = rand(100, WORLD - 100)
      y = rand(100, WORLD - 100)
      tries++
    } while (blocked(x, y, 22) && tries < 30)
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

  function slide(f, nx, ny) {
    if (!blocked(nx, f.y, FIGHTER_R)) f.x = nx
    if (!blocked(f.x, ny, FIGHTER_R)) f.y = ny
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

    for (let p = 0; p < gun.pellets; p++) {
      const a = aim + rand(-spread, spread)
      const sx = f.x + Math.cos(a) * (FIGHTER_R + 6)
      const sy = f.y + Math.sin(a) * (FIGHTER_R + 6)
      bullets.push({
        x: sx, y: sy, px: sx, py: sy,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        dmg: gun.damage,
        owner: f.id, life: gun.beam ? 0.5 : 1.1,
        you: f.you, beam: Boolean(gun.beam),
      })
    }
    if (gun.beam) {
      beams.push({ x: f.x, y: f.y, a: angle, life: 0.12, you: f.you })
    }
    if (f.you) onEvent?.({ type: 'shot', beam: Boolean(gun.beam) })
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
      let fwd = 0
      let side = 0
      if (keys.has('w') || keys.has('arrowup')) fwd += 1
      if (keys.has('s') || keys.has('arrowdown')) fwd -= 1
      if (keys.has('d') || keys.has('arrowright')) side += 1
      if (keys.has('a') || keys.has('arrowleft')) side -= 1
      if (stick.active) { side += stick.dx; fwd -= stick.dy }

      const len = Math.hypot(fwd, side)
      if (len > 0) {
        fwd /= len
        side /= len
        const sin = Math.sin(yaw)
        const cos = Math.cos(yaw)
        // Right-hand side of the facing direction. Looking along
        // (sin, cos), the player's right is (-cos, sin) — getting
        // this backwards is what made A and D swap over.
        const dx = sin * fwd - cos * side
        const dy = cos * fwd + sin * side
        slide(player, player.x + dx * player.speed * dt, player.y + dy * player.speed * dt)
        player.step += dt * 9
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
            hurt(f, b.dmg, b.owner)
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

    for (const item of loot) {
      if (item.taken) continue
      item.bob += dt * 3
      for (const f of fighters) {
        if (!f.alive) continue
        if (dist2(f.x, f.y, item.x, item.y) < 34 * 34) {
          item.taken = true
          if (item.shield) {
            f.shield = Math.min(100, f.shield + 50)
            if (f.you) onEvent?.({ type: 'pickup', what: 'SHIELD' })
          } else {
            f.gun = item.gun
            if (f.you) onEvent?.({ type: 'pickup', what: GUNS[item.gun].name, mega: item.mega })
            else if (item.mega) onEvent?.({ type: 'megagone', who: f.name })
          }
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
    stick,
    setFiring(v) { firing = v },
    setYaw(v) { yaw = v },
    get yaw() { return yaw },
    world() { return { buildings, trees, loot, fighters, bullets, beams, storm } },
    get player() { return player },
  }
}
