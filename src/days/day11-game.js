// The dodging on day 11.
//
// You are a small light on a dark field and the whole of Christmas is
// being thrown at you. Sixty seconds. Everything that touches you is
// written down.
//
// The simulation and the drawing are both in here; Day11.jsx only
// mounts it, feeds it the pointer, and shows the numbers.
//
// The filename deliberately does not look like Day11.jsx, so the
// day-finder in index.js ignores it.

export const RUN = 60            // seconds on the clock
const INVULN = 0.7               // seconds of grace after a hit
const PLAYER_R = 9

/** A hazard, mid-flight. */
function hazard(x, y, vx, vy, r, kind, hue) {
  return { x, y, vx, vy, r, kind, hue, spin: Math.random() * 6.28, dead: false }
}

export function createGame(canvas, { onHit, onEnd }) {
  const ctx = canvas.getContext('2d')

  let width = 0
  let height = 0
  let ratio = 1

  const player = { x: 0, y: 0, tx: 0, ty: 0 }
  let hazards = []
  let flakes = []
  let time = 0
  let hits = 0
  let invuln = 0
  let shake = 0
  let spawnIn = 0.8
  let running = false
  let raf = 0
  let last = 0

  function resize() {
    const rect = canvas.getBoundingClientRect()
    ratio = Math.min(window.devicePixelRatio || 1, 2)
    width = rect.width
    height = rect.height
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    if (player.x === 0 && player.y === 0) {
      player.x = player.tx = width / 2
      player.y = player.ty = height * 0.7
    }
  }

  /** Where the pointer is, in canvas pixels. */
  function aim(x, y) {
    player.tx = x
    player.ty = y
  }

  // ── how nasty it is, as the clock runs down ──

  function speedNow() {
    return 300 + (time / RUN) * 620          // px a second
  }

  function gapNow() {
    return Math.max(0.1, 0.62 - (time / RUN) * 0.5)   // seconds between throws
  }

  /** Throw something in from off the edge, aimed at where you are. */
  function throwOne(spread = 0, aimAt = null) {
    const edge = Math.floor(Math.random() * 4)
    let x = 0
    let y = 0
    if (edge === 0) { x = Math.random() * width; y = -30 }
    else if (edge === 1) { x = width + 30; y = Math.random() * height }
    else if (edge === 2) { x = Math.random() * width; y = height + 30 }
    else { x = -30; y = Math.random() * height }

    const target = aimAt || { x: player.x, y: player.y }
    let angle = Math.atan2(target.y - y, target.x - x)
    angle += (Math.random() - 0.5) * spread

    const speed = speedNow() * (0.85 + Math.random() * 0.4)
    const roll = Math.random()
    const kind = roll > 0.82 ? 'icicle' : roll > 0.52 ? 'sprout' : 'bauble'
    const r = kind === 'icicle' ? 7 : kind === 'sprout' ? 8 : 11
    const hue = kind === 'bauble' ? [350, 45, 170, 200][Math.floor(Math.random() * 4)] : 0

    hazards.push(hazard(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, r, kind, hue))
  }

  /** A line of them, all at once, which is harder to read. */
  function volley() {
    const edge = Math.random() > 0.5
    const n = 5 + Math.floor(Math.random() * 3)
    for (let i = 0; i < n; i++) {
      const along = ((i + 0.5) / n) * (edge ? width : height)
      const x = edge ? along : -30
      const y = edge ? -30 : along
      const speed = speedNow() * 0.95
      const angle = edge ? Math.PI / 2 + (Math.random() - 0.5) * 0.3 : (Math.random() - 0.5) * 0.3
      hazards.push(hazard(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, 10, 'bauble', [350, 45, 170][i % 3]))
    }
  }

  function start() {
    hazards = []
    flakes = Array.from({ length: 40 }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      v: 20 + Math.random() * 40, r: Math.random() * 1.6 + 0.4,
    }))
    time = 0
    hits = 0
    invuln = 0
    shake = 0
    spawnIn = 0.7
    running = true
    last = performance.now()
    raf = requestAnimationFrame(step)
  }

  function step(now) {
    if (!running) return
    raf = requestAnimationFrame(step)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    time += dt

    if (time >= RUN) {
      running = false
      cancelAnimationFrame(raf)
      draw(dt)
      onEnd(hits)
      return
    }

    // you lag behind the pointer a little, which is most of the game
    player.x += (player.tx - player.x) * Math.min(1, dt * 17)
    player.y += (player.ty - player.y) * Math.min(1, dt * 17)
    player.x = Math.max(PLAYER_R, Math.min(width - PLAYER_R, player.x))
    player.y = Math.max(PLAYER_R, Math.min(height - PLAYER_R, player.y))

    spawnIn -= dt
    if (spawnIn <= 0) {
      spawnIn = gapNow()
      throwOne(0.25)
      if (time > 14) throwOne(0.5)
      if (time > 30) throwOne(0.7)
      if (time > 24 && Math.random() > 0.82) volley()
    }

    if (invuln > 0) invuln -= dt
    if (shake > 0) shake = Math.max(0, shake - dt * 3)

    for (const h of hazards) {
      h.x += h.vx * dt
      h.y += h.vy * dt
      h.spin += dt * 4
      if (h.x < -60 || h.x > width + 60 || h.y < -60 || h.y > height + 60) h.dead = true

      if (!h.dead && invuln <= 0) {
        const dx = h.x - player.x
        const dy = h.y - player.y
        if (dx * dx + dy * dy < (h.r + PLAYER_R) * (h.r + PLAYER_R)) {
          h.dead = true
          hits += 1
          invuln = INVULN
          shake = 1
          onHit(hits)
        }
      }
    }
    hazards = hazards.filter((h) => !h.dead)

    for (const f of flakes) {
      f.y += f.v * dt
      if (f.y > height) { f.y = -4; f.x = Math.random() * width }
    }

    draw(dt)
  }

  // ── drawing ──

  function draw() {
    ctx.save()
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake * 12, (Math.random() - 0.5) * shake * 12)
    }

    ctx.fillStyle = '#080c1c'
    ctx.fillRect(-20, -20, width + 40, height + 40)

    // snow, for depth
    ctx.fillStyle = 'rgba(200, 220, 255, 0.35)'
    for (const f of flakes) {
      ctx.beginPath()
      ctx.arc(f.x, f.y, f.r, 0, 6.3)
      ctx.fill()
    }

    for (const h of hazards) {
      if (h.kind === 'icicle') {
        ctx.save()
        ctx.translate(h.x, h.y)
        ctx.rotate(Math.atan2(h.vy, h.vx) + Math.PI / 2)
        const g = ctx.createLinearGradient(0, -14, 0, 14)
        g.addColorStop(0, '#dff4ff')
        g.addColorStop(1, '#5fb8e8')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(0, 16)
        ctx.lineTo(-6, -10)
        ctx.lineTo(6, -10)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      } else if (h.kind === 'sprout') {
        ctx.fillStyle = '#4caf50'
        ctx.beginPath()
        ctx.arc(h.x, h.y, h.r, 0, 6.3)
        ctx.fill()
        ctx.strokeStyle = 'rgba(20, 70, 30, 0.9)'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(h.x - 5, h.y - 2)
        ctx.lineTo(h.x + 5, h.y + 3)
        ctx.moveTo(h.x + 4, h.y - 4)
        ctx.lineTo(h.x - 4, h.y + 4)
        ctx.stroke()
      } else {
        const g = ctx.createRadialGradient(h.x - 3, h.y - 4, 1, h.x, h.y, h.r)
        g.addColorStop(0, `hsl(${h.hue} 90% 75%)`)
        g.addColorStop(1, `hsl(${h.hue} 80% 42%)`)
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(h.x, h.y, h.r, 0, 6.3)
        ctx.fill()
        ctx.fillStyle = '#f3d27a'
        ctx.fillRect(h.x - 3, h.y - h.r - 3, 6, 4)
      }
    }

    // you
    const blink = invuln > 0 && Math.floor(invuln * 14) % 2 === 0
    if (!blink) {
      const g = ctx.createRadialGradient(player.x, player.y, 1, player.x, player.y, 22)
      g.addColorStop(0, 'rgba(255, 245, 200, 0.9)')
      g.addColorStop(1, 'rgba(255, 210, 90, 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(player.x, player.y, 22, 0, 6.3)
      ctx.fill()
      ctx.fillStyle = '#fff6cf'
      ctx.beginPath()
      ctx.arc(player.x, player.y, PLAYER_R, 0, 6.3)
      ctx.fill()
    }

    ctx.restore()

    if (shake > 0.2) {
      ctx.fillStyle = `rgba(255, 60, 60, ${shake * 0.22})`
      ctx.fillRect(0, 0, width, height)
    }
  }

  function stop() {
    running = false
    cancelAnimationFrame(raf)
  }

  return {
    resize,
    aim,
    start,
    stop,
    get time() { return time },
    get hits() { return hits },
  }
}

/**
 * What the hits cost you.
 *
 * Two pike press-ups each until there are twenty of those, then two
 * press-ups each until there are twenty of those, then two burpees
 * the same way, and after that a minute of doing absolutely nothing
 * per hit, up to twenty minutes.
 */
export function toll(hits) {
  const tiers = [
    { per: 2, cap: 20, from: 0, name: 'pike press-ups' },
    { per: 2, cap: 20, from: 10, name: 'press-ups' },
    { per: 2, cap: 20, from: 20, name: 'burpees' },
    { per: 1, cap: 20, from: 30, name: 'minutes of doing nothing' },
  ]
  return tiers
    .map(({ per, cap, from, name }) => ({
      name,
      amount: Math.min(cap, Math.max(0, hits - from) * per),
    }))
    .filter((row) => row.amount > 0)
}
