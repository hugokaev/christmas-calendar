// The 3D view of day 7, drawn as a biro sketch on a sheet of paper.
//
// The simulation in day07-game.js is flat — x and y on the ground —
// so the only mapping needed is: game x -> three x, game y -> three z,
// and three's y is height.
//
// Nothing here decides anything about the game; it only draws what is
// already true. The whole look comes from three rules:
//
//   1. Everything is filled in paper white, so shapes block the things
//      behind them. Without that it reads as a wireframe, not a sketch.
//   2. Every edge is drawn twice in ink, with the line wobbled a little
//      each time, which is what a pen does when you go over a line.
//   3. Nobody is modelled. People are stick men.
import * as THREE from 'three'

const PAPER = 0xf4efe1
const INK = 0x1b1a18
const FOG_NEAR = 420
const FOG_FAR = 2100

// How far a drawn line wanders off true, in world units.
const WOBBLE = 2.2

/** The fill that sits under the ink, so shapes are solid. */
function paperFill(shade = 1) {
  const c = new THREE.Color(PAPER)
  if (shade !== 1) c.multiplyScalar(shade)
  return new THREE.MeshBasicMaterial({
    color: c,
    // keeps the fill from fighting with its own outline
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  })
}

const inkLine = new THREE.LineBasicMaterial({ color: INK })
const inkLineSoft = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.45 })
const inkSolid = new THREE.MeshBasicMaterial({ color: INK })

/**
 * The outline of a shape, drawn by hand.
 *
 * Each pass jitters every point a little, and the passes are drawn on
 * top of each other, so corners end up slightly double-struck the way
 * they do on paper.
 */
function sketchEdges(geometry, passes = 2, amount = WOBBLE) {
  const edges = new THREE.EdgesGeometry(geometry, 28)
  const src = edges.getAttribute('position').array
  const group = new THREE.Group()

  for (let p = 0; p < passes; p++) {
    const out = new Float32Array(src.length)
    for (let i = 0; i < src.length; i += 3) {
      out[i] = src[i] + (Math.random() - 0.5) * amount
      out[i + 1] = src[i + 1] + (Math.random() - 0.5) * amount
      out[i + 2] = src[i + 2] + (Math.random() - 0.5) * amount
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(out, 3))
    group.add(new THREE.LineSegments(geo, p === 0 ? inkLine : inkLineSoft))
  }

  edges.dispose()
  return group
}

/** A shape: filled in paper, outlined in ink. */
function inked(geometry, shade = 1, amount = WOBBLE) {
  const group = new THREE.Group()
  group.add(new THREE.Mesh(geometry, paperFill(shade)))
  group.add(sketchEdges(geometry, 2, amount))
  return group
}

/** One pen stroke between two points, as a thin solid rod. */
function stroke(ax, ay, az, bx, by, bz, r = 1.6, mat = inkSolid) {
  const dx = bx - ax
  const dy = by - ay
  const dz = bz - az
  const len = Math.hypot(dx, dy, dz) || 0.001
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 5), mat)
  mesh.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2)
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(dx / len, dy / len, dz / len),
  )
  return mesh
}

// ── textures, drawn with a pen rather than painted ───────────────────

/** A line of ink that does not run quite straight. */
function penLine(ctx, x1, y1, x2, y2, wobble = 1.2) {
  ctx.beginPath()
  ctx.moveTo(x1 + (Math.random() - 0.5) * wobble, y1 + (Math.random() - 0.5) * wobble)
  ctx.lineTo(x2 + (Math.random() - 0.5) * wobble, y2 + (Math.random() - 0.5) * wobble)
  ctx.stroke()
}

/** Windows: little boxes, some scribbled in. */
function windowTexture(lit) {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#f4efe1'
  ctx.fillRect(0, 0, 64, 64)
  ctx.strokeStyle = '#1b1a18'
  ctx.lineWidth = 1.4
  ctx.lineCap = 'round'

  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 3; x++) {
      const px = 7 + x * 19
      const py = 6 + y * 15
      const w = 12
      const h = 9
      penLine(ctx, px, py, px + w, py, 1.6)
      penLine(ctx, px + w, py, px + w, py + h, 1.6)
      penLine(ctx, px + w, py + h, px, py + h, 1.6)
      penLine(ctx, px, py + h, px, py, 1.6)
      // a scribbled-in window is a lit one
      if (Math.random() < lit) {
        for (let k = 1; k < 6; k++) penLine(ctx, px + 1, py + k * 1.5, px + w - 1, py + k * 1.5 - 2, 0.9)
      }
    }
  }

  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

/** Pencil hatching, for shading in a big flat area. */
function hatchTexture(step = 9, alpha = 0.5) {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, 64, 64)
  ctx.strokeStyle = `rgba(27, 26, 24, ${alpha})`
  ctx.lineWidth = 1
  for (let i = -64; i < 64; i += step) penLine(ctx, i, 0, i + 64, 64, 1.6)
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

/** The grass: a field of little pen ticks on bare paper. */
function grassTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#f4efe1'
  ctx.fillRect(0, 0, 128, 128)
  ctx.strokeStyle = 'rgba(27, 26, 24, 0.33)'
  ctx.lineWidth = 1
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 128
    const y = Math.random() * 128
    penLine(ctx, x, y, x + 2.5, y - 5, 1)
    penLine(ctx, x + 2, y, x + 4.5, y - 4, 1)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

// ── the hats, as outlines ────────────────────────────────────────────

// ── the lobby ────────────────────────────────────────────────────
//
// Everyone on the island is a stick man with somebody's favourite
// picture from the internet for a head. The heads are drawn flat, in
// the XY plane, and turned to face the camera every frame — so they
// read as a cut-out stuck on top of the body, which is the joke.

/** A line of pen bent round a circle. */
function arc(cx, cy, r, from, to, steps, mat, w = 1.2) {
  const g = new THREE.Group()
  let px = cx + Math.cos(from) * r
  let py = cy + Math.sin(from) * r
  for (let i = 1; i <= steps; i++) {
    const a = from + (to - from) * (i / steps)
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r
    g.add(stroke(px, py, 0, x, y, 0, w, mat))
    px = x
    py = y
  }
  return g
}

/** A patch of colour behind the ink, like a pencil fill. */
function disc(r, colour, y = 0) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(r, 20),
    new THREE.MeshBasicMaterial({ color: colour }),
  )
  m.position.set(0, y, -0.6)
  return m
}

function memeHead(kind, mat) {
  const g = new THREE.Group()
  const ring = (r, w = 1.4) => g.add(arc(0, 0, r, 0, Math.PI * 2, 14, mat, w))
  const eyes = (dx, dy, r = 1.1) => {
    g.add(stroke(-dx, dy, 0, -dx, dy - 0.6, 0, r, mat))
    g.add(stroke(dx, dy, 0, dx, dy - 0.6, 0, r, mat))
  }

  if (kind === 'chungus') {
    // a very large rabbit
    ring(11)
    g.add(stroke(-4.5, 9, 0, -7, 26, 0, 1.6, mat))
    g.add(stroke(-1.5, 10, 0, -3.5, 26, 0, 1.6, mat))
    g.add(stroke(4.5, 9, 0, 7, 26, 0, 1.6, mat))
    g.add(stroke(1.5, 10, 0, 3.5, 26, 0, 1.6, mat))
    eyes(4, 3, 1.3)
    g.add(stroke(-2.5, -4, 0, -2.5, -8, 0, 1.4, mat))   // the teeth
    g.add(stroke(2.5, -4, 0, 2.5, -8, 0, 1.4, mat))
    g.add(arc(0, 0, 4, Math.PI * 1.15, Math.PI * 1.85, 5, mat, 1.1))
  } else if (kind === 'grimace') {
    g.add(disc(12, 0x7b5bc4))
    ring(12)
    eyes(4.5, 3.5, 1.6)
    g.add(arc(0, 1, 6, Math.PI * 1.1, Math.PI * 1.9, 6, mat, 1.3))
  } else if (kind === 'shrek') {
    g.add(disc(9.5, 0x8db54f))
    ring(9.5)
    for (const side of [-1, 1]) {
      g.add(stroke(side * 9, 2, 0, side * 17, 5, 0, 1.3, mat))
      g.add(stroke(side * 9, -1, 0, side * 17, 5, 0, 1.3, mat))
    }
    eyes(3.5, 3)
    g.add(stroke(-4, -4, 0, 4, -4, 0, 1.1, mat))
  } else if (kind === 'chad') {
    // all jaw
    g.add(stroke(-8, 10, 0, 8, 10, 0, 1.4, mat))
    g.add(stroke(-8, 10, 0, -9, -2, 0, 1.4, mat))
    g.add(stroke(9, 10, 0, 8, -2, 0, 1.4, mat))
    g.add(stroke(-9, -2, 0, 0, -11, 0, 1.6, mat))
    g.add(stroke(8, -2, 0, 0, -11, 0, 1.6, mat))
    g.add(stroke(-7, 4, 0, -3, 4, 0, 1.1, mat))
    g.add(stroke(3, 4, 0, 7, 4, 0, 1.1, mat))
    g.add(stroke(-5, -4, 0, 5, -4, 0, 1.1, mat))
  } else if (kind === 'doge') {
    g.add(disc(9, 0xe0b570))
    ring(9)
    g.add(stroke(-8, 5, 0, -10, 14, 0, 1.3, mat))     // ears
    g.add(stroke(-10, 14, 0, -3, 9, 0, 1.3, mat))
    g.add(stroke(8, 5, 0, 10, 14, 0, 1.3, mat))
    g.add(stroke(10, 14, 0, 3, 9, 0, 1.3, mat))
    eyes(3.5, 3)
    g.add(arc(0, -3, 4, Math.PI, Math.PI * 2, 6, mat, 1.1))
    g.add(stroke(0, -6, 0, 0, -3, 0, 1.1, mat))
  } else if (kind === 'amogus') {
    // the little bean
    g.add(stroke(-7, -10, 0, -7, 6, 0, 1.4, mat))
    g.add(stroke(7, -10, 0, 7, 6, 0, 1.4, mat))
    g.add(arc(0, 6, 7, 0, Math.PI, 8, mat, 1.4))
    g.add(stroke(-7, -10, 0, 7, -10, 0, 1.4, mat))
    g.add(stroke(7, 2, 0, 11, 2, 0, 1.3, mat))        // the backpack
    g.add(stroke(11, 2, 0, 11, -5, 0, 1.3, mat))
    g.add(stroke(7, -5, 0, 11, -5, 0, 1.3, mat))
    const visor = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 5),
      new THREE.MeshBasicMaterial({ color: 0x9fd8ea }),
    )
    visor.position.set(-1, 5, -0.4)
    g.add(visor)
    g.add(stroke(-5.5, 7.4, 0, 3.5, 7.4, 0, 1.1, mat))
    g.add(stroke(-5.5, 2.6, 0, 3.5, 2.6, 0, 1.1, mat))
  } else if (kind === 'troll') {
    ring(9.5)
    g.add(arc(0, 1, 6.5, Math.PI * 1.05, Math.PI * 1.95, 7, mat, 1.5))   // the grin
    g.add(stroke(-6, -4, 0, 6, -4, 0, 1.1, mat))
    g.add(stroke(-5, 4, 0, -2, 3, 0, 1.1, mat))
    g.add(stroke(5, 4, 0, 2, 3, 0, 1.1, mat))
    g.add(stroke(-6, 7, 0, -2, 6, 0, 1, mat))
    g.add(stroke(6, 7, 0, 2, 6, 0, 1, mat))
  } else if (kind === 'moai') {
    g.add(stroke(-7, 13, 0, 7, 13, 0, 1.5, mat))
    g.add(stroke(-8, 13, 0, -8, -11, 0, 1.5, mat))
    g.add(stroke(8, 13, 0, 8, -11, 0, 1.5, mat))
    g.add(stroke(-8, -11, 0, 8, -11, 0, 1.5, mat))
    g.add(stroke(-7, 5, 0, 7, 5, 0, 1.8, mat))        // the brow
    g.add(stroke(0, 5, 0, 0, -3, 0, 1.4, mat))        // the nose
    g.add(stroke(-3, -7, 0, 3, -7, 0, 1.3, mat))
  } else if (kind === 'skibidi') {
    // a head in a toilet, which is apparently a thing now
    g.add(stroke(-9, -2, 0, 9, -2, 0, 1.4, mat))
    g.add(stroke(-9, -2, 0, -6, -12, 0, 1.4, mat))
    g.add(stroke(9, -2, 0, 6, -12, 0, 1.4, mat))
    g.add(stroke(-6, -12, 0, 6, -12, 0, 1.4, mat))
    g.add(stroke(-9, -2, 0, -11, 6, 0, 1.3, mat))
    g.add(stroke(9, -2, 0, 11, 6, 0, 1.3, mat))
    g.add(arc(0, 6, 5.5, 0, Math.PI * 2, 10, mat, 1.3))
    eyes(2, 7, 1)
  } else if (kind === 'pepe') {
    g.add(disc(10, 0x8fc46a))
    ring(10)
    g.add(arc(-4, 5, 3.2, 0, Math.PI * 2, 8, mat, 1))
    g.add(arc(4, 5, 3.2, 0, Math.PI * 2, 8, mat, 1))
    g.add(stroke(-4, 5, 0, -4, 4.4, 0, 1.2, mat))
    g.add(stroke(4, 5, 0, 4, 4.4, 0, 1.2, mat))
    g.add(stroke(-7, -4, 0, 7, -4, 0, 1.3, mat))      // the wide flat mouth
    g.add(stroke(-7, -4, 0, -6, -2, 0, 1.1, mat))
    g.add(stroke(7, -4, 0, 6, -2, 0, 1.1, mat))
  } else if (kind === 'stonks') {
    ring(9)
    eyes(3.5, 3)
    g.add(stroke(-4, -4, 0, 4, -4, 0, 1.1, mat))
    g.add(stroke(-9, -8, 0, -4, -13, 0, 1.2, mat))    // a suit
    g.add(stroke(9, -8, 0, 4, -13, 0, 1.2, mat))
    g.add(stroke(12, -6, 0, 20, 6, 0, 1.3, mat))      // the line goes up
    g.add(stroke(20, 6, 0, 15, 5, 0, 1.1, mat))
    g.add(stroke(20, 6, 0, 19, 1, 0, 1.1, mat))
  } else if (kind === 'wojak') {
    ring(9)
    eyes(3.5, 3)
    g.add(arc(0, -1, 4.5, Math.PI * 0.15, Math.PI * 0.85, 5, mat, 1.1))  // the sad mouth
    g.add(arc(0, 2, 9, Math.PI * 0.15, Math.PI * 0.85, 7, mat, 1.1))     // the hair
  } else {
    // DJ Khaled: sunglasses, beard, and nothing to prove
    ring(9)
    const shades = new THREE.Mesh(
      new THREE.PlaneGeometry(15, 4.4),
      new THREE.MeshBasicMaterial({ color: INK }),
    )
    shades.position.set(0, 3, 0)
    g.add(shades)
    for (let i = 0; i < 5; i++) {
      const x = -5 + i * 2.5
      g.add(stroke(x, -2, 0, x * 1.25, -9, 0, 1, mat))
    }
    g.add(stroke(-7, -2, 0, 7, -2, 0, 1.1, mat))
    g.add(arc(0, 1, 8.6, Math.PI * 0.2, Math.PI * 0.8, 6, mat, 1.4))     // a cap
  }

  return g
}

/**
 * Every gun in the game, drawn in strokes.
 *
 * One set of plans, used twice: held in your hands, and lying on the
 * ground as loot. Each is drawn down the -z axis with the grip at the
 * origin, and reports where its muzzle is so the flash lands on the
 * end of the barrel rather than in the middle of it.
 */
const GUN_PLANS = {
  pistol: {
    muzzle: -18,
    strokes: [
      [0, 1.4, -18, 0, 1.4, 1, 0.3],       // along the top
      [0, -0.4, -16, 0, -0.4, 1, 0.3],     // and underneath
      [0, 1.4, -18, 0, -0.4, -16, 0.3],    // the muzzle
      [0, 1.6, 1, 0, -3.2, 1, 0.34],       // the breech
      [0, -3.2, 1, 0, -3.2, 4.4, 0.34],
      [0, 1.6, 1, 0, 1.2, 4.4, 0.34],
      [0, 1.2, 4.4, 0, -3.2, 4.4, 0.34],
      [0, -3, 3.4, 0, -9.5, 6, 0.42],      // the grip
      [0, -3, 5.4, 0, -9.5, 7.6, 0.42],
      [0, -9.5, 6, 0, -9.5, 7.6, 0.4],
      [0, 1.6, -14, 0, 3.4, -14, 0.45],    // the sight
    ],
    guard: [0, -3.4, 3.2],
  },
  smg: {
    muzzle: -17,
    strokes: [
      [0, 1.3, -17, 0, 1.3, 2, 0.32],
      [0, -0.7, -15, 0, -0.7, 2, 0.32],
      [0, 1.3, -17, 0, -0.7, -15, 0.32],
      [0, 2, 2, 0, -3.4, 2, 0.4],          // the body
      [0, 2, 2, 0, 2, 7, 0.4],
      [0, -3.4, 2, 0, -3.4, 7, 0.4],
      [0, 2, 7, 0, -3.4, 7, 0.4],
      [0, -3.4, 3, 0, -11, 4.4, 0.5],      // the magazine, long and straight
      [0, -3.4, 5.2, 0, -11, 6.6, 0.5],
      [0, -11, 4.4, 0, -11, 6.6, 0.45],
      [0, -3.2, 7, 0, -8.5, 9.5, 0.42],    // the grip
      [0, 0.6, 7, 0, 0.6, 11, 0.34],       // a stub of a stock
    ],
    guard: [0, -3.6, 6.4],
  },
  ar: {
    muzzle: -27,
    strokes: [
      [0, 1.5, -27, 0, 1.5, 2, 0.34],
      [0, -0.6, -24, 0, -0.6, 2, 0.34],
      [0, 1.5, -27, 0, -0.6, -24, 0.34],
      [0, 2.4, 2, 0, -3.6, 2, 0.42],       // the receiver
      [0, 2.4, 2, 0, 2.4, 9, 0.42],
      [0, -3.6, 2, 0, -3.6, 9, 0.42],
      [0, 2.4, 9, 0, -3.6, 9, 0.42],
      [0, -3.6, 3.4, 0, -12, 6.5, 0.5],    // the magazine, curved
      [0, -3.6, 5.6, 0, -12, 8.6, 0.5],
      [0, -12, 6.5, 0, -12, 8.6, 0.45],
      [0, -3.4, 9, 0, -8.6, 12, 0.44],     // the grip
      [0, 1.2, 9, 0, -1.6, 16, 0.42],      // the stock
      [0, -3, 10.5, 0, -4, 16, 0.42],
      [0, -1.6, 16, 0, -4, 16, 0.42],
      [0, 2.4, -20, 0, 4.2, -20, 0.4],     // the sight
      [0, 4.2, -20, 0, 4.2, -16, 0.4],
    ],
    guard: [0, -3.8, 8.4],
  },
  shotgun: {
    muzzle: -30,
    strokes: [
      [0, 1.8, -30, 0, 1.8, 2, 0.42],      // a fat barrel
      [0, -1, -28, 0, -1, 2, 0.42],
      [0, 1.8, -30, 0, -1, -28, 0.42],
      [0, -2.4, -20, 0, -2.4, -8, 0.5],    // the pump, under it
      [0, -4.4, -19, 0, -4.4, -9, 0.5],
      [0, -2.4, -20, 0, -4.4, -19, 0.45],
      [0, -2.4, -8, 0, -4.4, -9, 0.45],
      [0, 2.2, 2, 0, -3.4, 2, 0.44],       // the body
      [0, 2.2, 2, 0, 2.2, 8, 0.44],
      [0, -3.4, 2, 0, -3.4, 8, 0.44],
      [0, -3.2, 8, 0, -7.5, 11, 0.44],     // the grip
      [0, 1.6, 8, 0, -2, 18, 0.44],        // a long stock
      [0, -3, 9.5, 0, -5.4, 18, 0.44],
      [0, -2, 18, 0, -5.4, 18, 0.44],
    ],
    guard: [0, -3.6, 7.4],
  },
  laser: {
    muzzle: -26,
    strokes: [
      [0, 2.2, -26, 0, 2.2, 3, 0.45],      // a big square barrel
      [0, -1.4, -24, 0, -1.4, 3, 0.45],
      [0, 2.2, -26, 0, -1.4, -24, 0.45],
      [0, 3, 3, 0, -4.4, 3, 0.5],          // the block it sits on
      [0, 3, 3, 0, 3, 11, 0.5],
      [0, -4.4, 3, 0, -4.4, 11, 0.5],
      [0, 3, 11, 0, -4.4, 11, 0.5],
      [0, -4.2, 4.5, 0, -9.5, 8, 0.46],    // the grip
      [0, 4.6, 5, 0, 4.6, 9, 0.44],        // a fin on top
      [0, 4.6, 5, 0, 3, 3.4, 0.44],
    ],
    guard: [0, -4.6, 8.4],
    rings: [-22, -15, -8],
    tip: -27,
  },
}

/** Build one of them. */
function makeGun(kind, mat) {
  const plan = GUN_PLANS[kind] || GUN_PLANS.pistol
  const group = new THREE.Group()

  for (const [ax, ay, az, bx, by, bz, r] of plan.strokes) {
    group.add(stroke(ax, ay, az, bx, by, bz, r, mat))
  }

  if (plan.guard) {
    const guard = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.26, 5, 10), mat)
    guard.position.set(plan.guard[0], plan.guard[1], plan.guard[2])
    guard.rotation.y = Math.PI / 2
    group.add(guard)
  }

  // the laser's cooling rings, and the bit that glows
  for (const z of plan.rings || []) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 5, 12), mat)
    ring.position.set(0, 0.4, z)
    group.add(ring)
  }
  if (plan.tip !== undefined) {
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xc044c9 }),
    )
    tip.position.set(0, 0.4, plan.tip)
    group.add(tip)
  }

  group.userData.muzzle = plan.muzzle
  return group
}

/** A shield potion: a little bottle, since it is not a gun. */
function makeShield(mat) {
  const group = new THREE.Group()
  group.add(stroke(-5, -7, 0, 5, -7, 0, 0.45, mat))    // the base
  group.add(stroke(-5, -7, 0, -5, 3, 0, 0.45, mat))
  group.add(stroke(5, -7, 0, 5, 3, 0, 0.45, mat))
  group.add(stroke(-5, 3, 0, -2, 6, 0, 0.45, mat))     // the shoulders
  group.add(stroke(5, 3, 0, 2, 6, 0, 0.45, mat))
  group.add(stroke(-2, 6, 0, -2, 9, 0, 0.45, mat))     // the neck
  group.add(stroke(2, 6, 0, 2, 9, 0, 0.45, mat))
  group.add(stroke(-3, 9, 0, 3, 9, 0, 0.5, mat))       // the cork
  return group
}

/** The soft blot of colour under a piece of loot. */
function glowTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31)
  g.addColorStop(0, 'rgba(255,255,255,0.95)')
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

/**
 * A stick man.
 *
 * Rods for the limbs rather than lines, so the strokes keep their
 * weight at a distance instead of thinning away to nothing. The head
 * is a ring that is turned to face the camera every frame, so it never
 * flattens into a dash when someone walks past side-on.
 */
function makeFighter(f) {
  const group = new THREE.Group()

  // Their own pot of ink. The materials are shared everywhere else,
  // so tinting a shared one to show a hit turned every stroke in the
  // world red — tree trunks included.
  const mat = new THREE.MeshBasicMaterial({ color: INK })

  const legs = new THREE.Group()
  legs.add(stroke(-9, 0, 0, 0, 30, 0, 1.4, mat), stroke(9, 0, 0, 0, 30, 0, 1.4, mat))

  const torso = new THREE.Group()
  // drawn from the hip, so the whole body can bob on one position
  torso.add(stroke(0, 0, 0, 0, 28, 0, 1.7, mat))
  // arms: one out to the side, one forward holding the gun
  torso.add(stroke(0, 22, 0, -15, 10, 0, 1.3, mat))
  torso.add(stroke(0, 22, 0, 13, 16, 10, 1.3, mat))
  torso.position.y = 30

  const head = memeHead(f.skin.kind, mat)
  head.position.y = 72

  const gun = makeGun(f.gun || 'pistol', mat)
  gun.scale.setScalar(0.85)
  gun.position.set(13, 46, 14)
  gun.rotation.y = -0.25

  group.add(legs, torso, head, gun)

  // the health bar that floats over them, ruled in pen
  const bar = new THREE.Group()
  const back = new THREE.Mesh(new THREE.PlaneGeometry(36, 5), paperFill())
  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(36, 5)), inkLine,
  )
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(32, 2.4), inkSolid)
  fill.position.z = 0.6
  edge.position.z = 0.3
  bar.add(back, edge, fill)
  bar.position.y = 104
  group.add(bar)

  group.userData = { legs, torso, head, gun, bar, fill, ink: mat, gunKind: f.gun || 'pistol' }
  return group
}

export function createRenderer(canvas, game) {
  // preserveDrawingBuffer so the canvas can actually be screenshotted
  // — without it a WebGL canvas comes out blank in a capture.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))

  const scene = new THREE.Scene()
  // The sky is the paper, so distance fades into the page.
  scene.background = new THREE.Color(PAPER)
  scene.fog = new THREE.Fog(PAPER, FOG_NEAR, FOG_FAR)

  const camera = new THREE.PerspectiveCamera(72, 1, 1, 4200)

  const { buildings, trees, loot, fighters, storm } = game.world()
  const WORLD = 2600

  // ── the ground, and the roads ruled across it ─────────────────────

  const grass = grassTexture()
  grass.repeat.set(90, 90)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD * 2.2, WORLD * 2.2),
    new THREE.MeshBasicMaterial({ map: grass, color: 0xffffff }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.set(WORLD / 2, 0, WORLD / 2)
  scene.add(ground)

  // the paved middle: blank paper, so the city reads as a clean patch
  const paving = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1420), paperFill())
  paving.rotation.x = -Math.PI / 2
  paving.position.set(WORLD / 2, 0.6, WORLD / 2)
  scene.add(paving)

  const roadHatch = hatchTexture(12, 0.32)
  roadHatch.repeat.set(60, 4)
  for (const [w, d] of [[WORLD * 2, 96], [96, WORLD * 2]]) {
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: roadHatch.clone(), transparent: true }),
    )
    road.material.map.repeat.set(w / 90, d / 90)
    road.material.map.needsUpdate = true
    road.rotation.x = -Math.PI / 2
    road.position.set(WORLD / 2, 1.2, WORLD / 2)
    scene.add(road)
    // the kerbs, ruled in
    const edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, d)), inkLine,
    )
    edge.rotation.x = -Math.PI / 2
    edge.position.set(WORLD / 2, 1.4, WORLD / 2)
    scene.add(edge)
  }

  // ── the towers ────────────────────────────────────────────────────

  const towerTex = windowTexture(0.45)
  const houseTex = windowTexture(0.3)

  for (const b of buildings) {
    const cx = b.x + b.w / 2
    const cz = b.y + b.h / 2
    const isHouse = b.kind === 'house'
    const tex = (isHouse ? houseTex : towerTex).clone()
    tex.needsUpdate = true
    tex.repeat.set(Math.max(1, Math.round(b.w / 120)), Math.max(1, Math.round(b.height / 120)))
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy()

    const geo = new THREE.BoxGeometry(b.w, b.height, b.h)
    const box = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff }))
    box.position.set(cx, b.height / 2, cz)
    scene.add(box)

    const outline = sketchEdges(geo, 2, 3)
    outline.position.copy(box.position)
    scene.add(outline)

    // a roof, hatched in so the tops read as solid
    const roofGeo = new THREE.BoxGeometry(b.w + 8, 10, b.h + 8)
    const roof = inked(roofGeo, 0.92)
    roof.position.set(cx, b.height + 5, cz)
    scene.add(roof)

    if (b.kind === 'clock') {
      const spireGeo = new THREE.ConeGeometry(70, 150, 4)
      const spire = inked(spireGeo, 0.96, 3)
      spire.position.set(cx, b.height + 85, cz)
      spire.rotation.y = Math.PI / 4
      scene.add(spire)

      for (const [ox, oz, ry] of [[0, b.h / 2 + 3, 0], [0, -b.h / 2 - 3, Math.PI], [b.w / 2 + 3, 0, Math.PI / 2], [-b.w / 2 - 3, 0, -Math.PI / 2]]) {
        const face = new THREE.Mesh(new THREE.CircleGeometry(38, 18), paperFill())
        face.position.set(cx + ox, b.height - 80, cz + oz)
        face.rotation.y = ry
        scene.add(face)

        const rim = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.CircleGeometry(38, 18)), inkLine,
        )
        rim.position.set(cx + ox * 1.01, b.height - 80, cz + oz * 1.01)
        rim.rotation.y = ry
        scene.add(rim)

        const hand = new THREE.Mesh(new THREE.BoxGeometry(3, 28, 2), inkSolid)
        hand.position.set(cx + ox * 1.02, b.height - 68, cz + oz * 1.02)
        hand.rotation.y = ry
        scene.add(hand)
      }
    }
  }

  // ── trees: a filled cone each, and every outline in one batch ─────

  if (trees.length > 0) {
    const coneGeo = new THREE.ConeGeometry(1, 1, 7)
    const foliage = new THREE.InstancedMesh(coneGeo, paperFill(0.97), trees.length)
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), inkSolid, trees.length)

    // One LineSegments for every tree on the map: drawing each outline
    // as its own object was hundreds of draw calls for no gain.
    const edgeSrc = new THREE.EdgesGeometry(coneGeo, 28).getAttribute('position').array
    const lines = new Float32Array(edgeSrc.length * trees.length)

    const m = new THREE.Matrix4()
    const pos = new THREE.Vector3()
    const scale = new THREE.Vector3()
    const v = new THREE.Vector3()

    trees.forEach((t, i) => {
      pos.set(t.x, t.h * 0.62 + 18, t.y)
      scale.set(t.r * 1.5, t.h, t.r * 1.5)
      m.compose(pos, new THREE.Quaternion(), scale)
      foliage.setMatrixAt(i, m)

      const off = i * edgeSrc.length
      for (let k = 0; k < edgeSrc.length; k += 3) {
        v.set(edgeSrc[k], edgeSrc[k + 1], edgeSrc[k + 2]).applyMatrix4(m)
        lines[off + k] = v.x + (Math.random() - 0.5) * 4
        lines[off + k + 1] = v.y + (Math.random() - 0.5) * 4
        lines[off + k + 2] = v.z + (Math.random() - 0.5) * 4
      }

      m.compose(new THREE.Vector3(t.x, 16, t.y), new THREE.Quaternion(), new THREE.Vector3(t.r * 0.26, 34, t.r * 0.26))
      trunks.setMatrixAt(i, m)
    })

    foliage.instanceMatrix.needsUpdate = true
    trunks.instanceMatrix.needsUpdate = true

    const lineGeo = new THREE.BufferGeometry()
    lineGeo.setAttribute('position', new THREE.BufferAttribute(lines, 3))
    scene.add(foliage, trunks, new THREE.LineSegments(lineGeo, inkLine))
  }

  // ── loot ──────────────────────────────────────────────────────────
  //
  // The one place colour is allowed in, because the tier of a gun has
  // to be readable at a glance. Coloured pencil over the ink.

  const TIER = { grey: 0x8d8d8d, green: 0x3f9a55, blue: 0x3a74c4, gold: 0xd9a21f, mythic: 0xc044c9 }
  const TIER_OF = { pistol: 'grey', smg: 'green', ar: 'blue', shotgun: 'gold', laser: 'mythic' }
  // how big the blot of colour under a thing is, by how good it is
  const HALO = { grey: 46, green: 56, blue: 66, gold: 78, mythic: 150, shield: 56 }

  const glowMap = glowTexture()
  const lootMeshes = []

  for (const item of loot) {
    const tier = item.shield ? 'shield' : TIER_OF[item.gun]
    const colour = item.shield ? 0x2f93b8 : TIER[tier]

    // the thing itself: the gun you are about to pick up, not a crystal
    const mesh = new THREE.Group()
    const model = item.shield ? makeShield(inkSolid) : makeGun(item.gun, inkSolid)
    model.scale.setScalar(item.mega ? 1.5 : item.shield ? 1.3 : 1.1)
    model.rotation.x = 0.12
    mesh.add(model)
    mesh.position.set(item.x, 26, item.y)
    scene.add(mesh)

    // the glow: a soft blot of the rarity's colour, facing you
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowMap, color: colour, transparent: true,
      opacity: item.mega ? 0.75 : 0.5, depthWrite: false,
    }))
    const size = HALO[tier] || 50
    halo.scale.set(size, size, 1)
    halo.position.set(item.x, item.mega ? 34 : 26, item.y)
    scene.add(halo)

    // and the column of hatching standing over it, so it is findable
    const hatch = hatchTexture(7, 0.5)
    hatch.repeat.set(6, item.mega ? 8 : 3)
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(item.mega ? 26 : 15, item.mega ? 26 : 15, item.mega ? 260 : 70, 10, 1, true),
      new THREE.MeshBasicMaterial({
        map: hatch, color: colour, transparent: true,
        opacity: item.mega ? 0.4 : 0.28, side: THREE.DoubleSide, depthWrite: false,
      }),
    )
    beam.position.set(item.x, item.mega ? 130 : 35, item.y)
    scene.add(beam)

    lootMeshes.push({ item, mesh, beam, halo })
  }

  // ── everyone ──────────────────────────────────────────────────────

  const rigs = fighters.map((f) => {
    const rig = makeFighter(f)
    rig.position.set(f.x, 0, f.y)
    scene.add(rig)
    return rig
  })

  // ── bullets, as pen strokes left behind ───────────────────────────

  const MAX_TRACERS = 240
  const tracerGeo = new THREE.BufferGeometry()
  const tracerPos = new Float32Array(MAX_TRACERS * 6)
  const tracerCol = new Float32Array(MAX_TRACERS * 6)
  tracerGeo.setAttribute('position', new THREE.BufferAttribute(tracerPos, 3))
  tracerGeo.setAttribute('color', new THREE.BufferAttribute(tracerCol, 3))
  const tracers = new THREE.LineSegments(
    tracerGeo,
    new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95 }),
  )
  tracers.frustumCulled = false
  scene.add(tracers)

  // ── the laser's beam ──────────────────────────────────────────────

  const beamPool = []
  for (let i = 0; i < 6; i++) {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(5, 5, 1400, 8),
      new THREE.MeshBasicMaterial({ color: 0xc044c9, transparent: true, opacity: 0.85 }),
    )
    beam.rotation.z = Math.PI / 2
    beam.visible = false
    const holder = new THREE.Group()
    holder.add(beam)
    scene.add(holder)
    beamPool.push(holder)
  }

  // ── the storm: a circle scribbled round the safe ground ───────────

  const stormHatch = hatchTexture(8, 0.4)
  stormHatch.repeat.set(40, 6)
  const stormWall = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 900, 48, 1, true),
    new THREE.MeshBasicMaterial({
      map: stormHatch, color: 0x6a3fb0, transparent: true, opacity: 0.3,
      side: THREE.DoubleSide, depthWrite: false,
    }),
  )
  stormWall.position.y = 450
  scene.add(stormWall)

  // Three rings at slightly different sizes: a circle drawn by hand
  // never closes on itself cleanly.
  const stormRing = new THREE.Group()
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.985 - i * 0.004, 0.999 + i * 0.003, 72),
      new THREE.MeshBasicMaterial({
        color: 0x4a2b86, side: THREE.DoubleSide, transparent: true, opacity: 0.75,
      }),
    )
    ring.rotation.x = -Math.PI / 2
    ring.rotation.z = i * 0.02
    stormRing.add(ring)
  }
  stormRing.position.y = 3
  scene.add(stormRing)

  // ── camera ────────────────────────────────────────────────────────

  let pitch = 0.12
  const EYE = 60

  // Your own hand and gun, hung off the camera.
  const viewGun = new THREE.Group()

  // Drawn the same way as everybody else: strokes, not a model. An
  // outlined box this close to the lens just read as a white slab.
  //
  // All five are built up front and hidden; picking something up just
  // shows a different one, so the gun in your hands is always the gun
  // you are actually holding.
  const gunInk = new THREE.MeshBasicMaterial({ color: INK })

  const held = {}
  for (const kind of Object.keys(GUN_PLANS)) {
    const model = makeGun(kind, gunInk)
    model.visible = false
    viewGun.add(model)
    held[kind] = model
  }

  // a stick hand: a ring for the fist, three strokes for the fingers
  const hand = new THREE.Group()
  const fist = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.3, 5, 12), gunInk)
  fist.position.set(0, -2, 2)
  fist.rotation.y = Math.PI / 2
  hand.add(fist)
  for (let i = 0; i < 3; i++) {
    hand.add(stroke(0, -0.2 - i * 1.5, 0.2, 0, -1 - i * 1.5, -1, 0.22, gunInk))
  }
  hand.add(stroke(0, -4, 2.4, 0, -5.2, 4.2, 0.24, gunInk))   // the thumb

  const flash = new THREE.Mesh(
    new THREE.ConeGeometry(3.2, 7, 6),
    new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0 }),
  )
  flash.rotation.x = -Math.PI / 2

  /** Hold a different gun: show it, and move the hand and the flash. */
  let holding = null
  function hold(kind) {
    const next = held[kind] ? kind : 'pistol'
    if (next === holding) return
    if (holding) held[holding].visible = false
    holding = next
    const model = held[next]
    model.visible = true

    const plan = GUN_PLANS[next]
    hand.position.set(0, plan.guard[1] - 1.4, plan.guard[2] + 1.6)
    flash.position.set(0, 0.6, plan.muzzle - 3)
  }
  hold('pistol')

  viewGun.add(hand, flash)
  viewGun.position.set(9, -7, -27)
  viewGun.rotation.set(0.03, -0.1, 0.02)
  viewGun.scale.setScalar(0.62)

  // The gun lives in its own little scene, drawn on top of the world
  // with the depth buffer wiped first. Keeping it in the main scene
  // meant any wall closer than the gun drew over it, so standing in
  // an alley made it vanish.
  const gunScene = new THREE.Scene()
  const gunCam = new THREE.PerspectiveCamera(50, 1, 0.1, 200)
  gunScene.add(viewGun)

  function placeCamera(dt) {
    const p = game.player
    const yaw = game.yaw

    hold(p.gun)

    // A little sway while walking, so it is not a floating tripod.
    const bob = Math.sin(p.step * 2) * 1.1
    const sway = Math.cos(p.step) * 0.9

    camera.position.set(
      p.x + Math.sin(yaw) * 4,
      EYE + bob,
      p.y + Math.cos(yaw) * 4,
    )
    camera.lookAt(
      p.x + Math.sin(yaw) * 600,
      EYE - Math.sin(pitch) * 440,
      p.y + Math.cos(yaw) * 600,
    )

    viewGun.position.x = 9 + sway * 0.3
    viewGun.position.y = -7 + bob * 0.25

    // The muzzle flash: the cooldown jumping back up means a shot
    // just went off, which saves plumbing an event through to here.
    if (p.cool > lastCool + 0.001) flashFor = 0.06
    lastCool = p.cool
    if (flashFor > 0) {
      flashFor -= dt
      flash.material.opacity = Math.max(0, flashFor / 0.06)
      flash.scale.setScalar(1 + Math.random() * 0.5)
    } else {
      flash.material.opacity = 0
    }
  }

  let lastCool = 0
  let flashFor = 0

  // ── per frame ─────────────────────────────────────────────────────

  let time = 0
  const hurtInk = new THREE.Color(0xc0241c)
  const plainInk = new THREE.Color(INK)

  function render(dt) {
    time += dt
    const { bullets, beams } = game.world()

    fighters.forEach((f, i) => {
      const rig = rigs[i]
      if (!f.alive || f.you) { rig.visible = false; return }
      rig.visible = true
      rig.position.set(f.x, 0, f.y)
      rig.rotation.y = Math.atan2(Math.cos(f.aim), Math.sin(f.aim))

      // a bob while they are moving, so nobody glides
      const bob = Math.sin(f.step * 2) * 2.2
      rig.userData.torso.position.y = 30 + bob
      rig.userData.head.position.y = 72 + bob
      rig.userData.gun.position.y = 46 + bob

      // the face is drawn flat, so it is turned to face the reader
      rig.userData.head.lookAt(camera.position)

      // and they carry whatever they picked up, same as you do
      if (f.gun !== rig.userData.gunKind) {
        const old = rig.userData.gun
        rig.remove(old)
        old.traverse((o) => { if (o.geometry) o.geometry.dispose() })
        const next = makeGun(f.gun, rig.userData.ink)
        next.scale.setScalar(0.85)
        next.position.set(13, rig.userData.gun.position.y, 14)
        next.rotation.y = -0.25
        rig.add(next)
        rig.userData.gun = next
        rig.userData.gunKind = f.gun
      }

      // a hit goes through in red biro, on that person alone
      rig.userData.ink.color.copy(f.hurt > 0 ? hurtInk : plainInk)

      const bar = rig.userData.bar
      bar.lookAt(camera.position)
      const k = Math.max(0, f.hp / 100)
      rig.userData.fill.scale.x = k || 0.001
      rig.userData.fill.position.x = -16 * (1 - k)
      rig.userData.fill.material.color.set(k > 0.5 ? 0x1b1a18 : k > 0.25 ? 0xb07d17 : 0xc0241c)
    })

    for (const { item, mesh, beam, halo } of lootMeshes) {
      const on = !item.taken
      mesh.visible = on
      beam.visible = on
      halo.visible = on
      if (on) {
        mesh.rotation.y += dt * (item.mega ? 1.4 : 0.8)
        mesh.position.y = (item.mega ? 40 : 26) + Math.sin(time * 2.4 + item.bob) * 4
        halo.position.y = mesh.position.y
        // the glow breathes, a little faster on the good stuff
        const pulse = 1 + Math.sin(time * (item.mega ? 3.4 : 2) + item.bob) * 0.08
        const size = (HALO[item.shield ? 'shield' : TIER_OF[item.gun]] || 50) * pulse
        halo.scale.set(size, size, 1)
      }
    }

    // tracers
    let n = 0
    for (const b of bullets) {
      if (n >= MAX_TRACERS) break
      const i6 = n * 6
      const back = b.beam ? 90 : 26
      tracerPos[i6] = b.x
      tracerPos[i6 + 1] = 52
      tracerPos[i6 + 2] = b.y
      tracerPos[i6 + 3] = b.x - b.vx * (back / 900)
      tracerPos[i6 + 4] = 52
      tracerPos[i6 + 5] = b.y - b.vy * (back / 900)
      // ink for the ordinary ones; the laser keeps its colour
      const c = b.beam ? [0.75, 0.27, 0.79] : b.you ? [0.11, 0.1, 0.09] : [0.75, 0.14, 0.11]
      for (const o of [0, 3]) {
        tracerCol[i6 + o] = c[0]
        tracerCol[i6 + o + 1] = c[1]
        tracerCol[i6 + o + 2] = c[2]
      }
      n++
    }
    for (let i = n; i < MAX_TRACERS; i++) {
      const i6 = i * 6
      for (let k = 0; k < 6; k++) tracerPos[i6 + k] = 0
    }
    tracerGeo.attributes.position.needsUpdate = true
    tracerGeo.attributes.color.needsUpdate = true

    // laser flashes
    beamPool.forEach((holder, i) => {
      const flash = beams[i]
      if (!flash) { holder.visible = false; return }
      holder.visible = true
      holder.position.set(flash.x, 52, flash.y)
      holder.rotation.y = Math.atan2(Math.cos(flash.a), Math.sin(flash.a))
      const child = holder.children[0]
      child.position.set(0, 0, 700)
      child.rotation.set(Math.PI / 2, 0, 0)
      child.material.opacity = Math.max(0, flash.life / 0.12) * 0.85
      child.visible = true
    })

    stormWall.position.set(storm.cx, 450, storm.cy)
    stormWall.scale.set(storm.r, 1, storm.r)
    stormRing.position.set(storm.cx, 3, storm.cy)
    stormRing.scale.set(storm.r, storm.r, 1)

    placeCamera(dt)

    renderer.autoClear = true
    renderer.render(scene, camera)
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(gunScene, gunCam)
    renderer.autoClear = true
  }

  function resize(w, h) {
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    gunCam.aspect = w / h
    gunCam.updateProjectionMatrix()
  }

  /** Dragging a finger: straight deltas. */
  function look(dx, dy) {
    game.setYaw(game.yaw - dx * 0.0027)
    pitch = Math.max(-0.45, Math.min(0.85, pitch + dy * 0.0022))
  }

  /**
   * Turning when the browser will not hand over the mouse.
   *
   * The movement itself is handled by look(), exactly as it is when
   * the mouse is captured: you move the mouse an inch, the view turns
   * by an inch's worth, and it stops when you stop. The only thing
   * missing is that the pointer eventually hits the side of the
   * window and runs out of room.
   *
   * So this: while it is pinned against either side, keep turning. It
   * is the one part that cannot feel like the real thing, and it is
   * what lets you come all the way round.
   */
  const EDGE = 0.82       // how far out the push starts
  const TURN = 3.2        // radians a second at the very edge

  function edge(nx, dt) {
    const mag = Math.abs(nx)
    if (mag < EDGE) return
    const push = (mag - EDGE) / (1 - EDGE)
    game.setYaw(game.yaw - Math.sign(nx) * push * push * TURN * dt)
  }

  function dispose() {
    for (const root of [scene, gunScene]) {
      root.traverse((o) => {
        if (o.geometry) o.geometry.dispose()
        if (o.material) {
          const list = Array.isArray(o.material) ? o.material : [o.material]
          for (const m of list) { if (m.map) m.map.dispose(); m.dispose() }
        }
      })
    }
    renderer.dispose()
  }

  return { render, resize, look, edge, dispose }
}
