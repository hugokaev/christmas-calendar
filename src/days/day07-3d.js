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
import { WORLD, TOWN } from './day07-game.js'

const PAPER = 0xf4efe1
const INK = 0x1b1a18
const FOG_NEAR = 420
const FOG_FAR = 2100

// How far a drawn line wanders off true, in world units.
const WOBBLE = 2.2

/**
 * Crush a drawn canvas down onto a chunky grid.
 *
 * Everything here is painted at a comfortable size and then thrown
 * away again at a quarter of it, with smoothing off, so what reaches
 * the screen is big visible texels — the look a 1993 shooter had
 * because that was all the memory there was.
 */
function crunch(c, factor = 4) {
  const small = document.createElement('canvas')
  small.width = Math.max(4, Math.round(c.width / factor))
  small.height = Math.max(4, Math.round(c.height / factor))
  const g = small.getContext('2d')
  g.imageSmoothingEnabled = false
  g.drawImage(c, 0, 0, small.width, small.height)
  return small
}

/** No smoothing: every texel keeps its edges instead of blurring. */
function pixelate(tex) {
  tex.magFilter = THREE.NearestFilter
  tex.minFilter = THREE.NearestMipmapNearestFilter
  tex.generateMipmaps = true
  return tex
}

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

  const tex = pixelate(new THREE.CanvasTexture(crunch(c, 3)))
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
  const tex = pixelate(new THREE.CanvasTexture(crunch(c, 2)))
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
  const tex = pixelate(new THREE.CanvasTexture(crunch(c, 4)))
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

/* ── the lobby ───────────────────────────────────────────────────── */
// Everybody in the match is a cardboard standee: a real picture of
// the meme, sawn out with a white edge, stood up on the grass and
// always turned to face you. It is the trick a theme park uses, and
// it reads far better at a distance than drawing them ever did.
//
// The pictures come from Wikipedia and Wikimedia Commons and were cut
// out and printed onto one board size before they got here.

const CUT = { w: 80, h: 106 }

const CUTOUTS = import.meta.glob('../assets/day07/*.png', { eager: true, import: 'default' })

const cutoutUrl = (kind) => CUTOUTS[`../assets/day07/${kind}.png`]

const loader = new THREE.TextureLoader()
const cutoutCache = new Map()

function cutoutTexture(kind) {
  if (!cutoutCache.has(kind)) {
    const url = cutoutUrl(kind) || cutoutUrl('troll')
    const tex = loader.load(url)
    tex.colorSpace = THREE.SRGBColorSpace
    pixelate(tex)
    cutoutCache.set(kind, tex)
  }
  return cutoutCache.get(kind)
}

// ── the guns, as solid blocks ───────────────────────────────────
//
// These used to be pen strokes, like everything else. Up close that
// read as a tangle of wire. They are models now, built the way a
// 1993 shooter built them: a handful of untapered boxes, flat colour,
// no curves anywhere, and the only shading is that each of a box's
// six faces is a slightly different brightness. Nothing is smoothed.
//
// A part is [width, height, depth, x, y, z, colour].
// Forward is -z, up is +y, and the muzzle is where the shot leaves.

const STEEL = 0x7b828c
const IRON = 0x3c3f46
const BLACK = 0x23242a
const WOOD = 0x6b4526
const BRASS = 0xc2963f
const GLOW = 0xd04cd9

const GUN_PLANS = {
  pistol: {
    muzzle: -19,
    grip: [0, -5, 5],
    parts: [
      [3.2, 2.6, 19, 0, 1.0, -8, STEEL],     // barrel
      [3.8, 1.6, 11, 0, 2.6, -3, IRON],      // slide
      [4.4, 4.8, 5, 0, -0.8, 2.6, IRON],     // breech
      [3.4, 7.5, 3.6, 0, -5.4, 4.8, WOOD],   // grip
      [1.0, 2.2, 1.0, 0, -2.8, 3.0, STEEL],  // trigger
    ],
  },
  smg: {
    muzzle: -18,
    grip: [0, -4.6, 7.4],
    parts: [
      [2.6, 2.4, 17, 0, 1.0, -8, STEEL],
      [4.6, 5.2, 11, 0, 0, 2, IRON],         // body
      [3.0, 9.0, 2.8, 0, -6.2, 3.4, BLACK],  // magazine
      [3.2, 6.0, 3.0, 0, -4.4, 7.6, BLACK],  // grip
      [2.2, 2.2, 6, 0, 0.8, 10, STEEL],      // stub of a stock
      [1.0, 2.0, 1.0, 0, -2.6, 5.4, STEEL],
    ],
  },
  ar: {
    muzzle: -28,
    grip: [0, -4.6, 10],
    parts: [
      [2.6, 2.4, 25, 0, 1.2, -13, STEEL],
      [4.2, 4.2, 13, 0, 0.6, -9, IRON],      // handguard
      [4.8, 5.8, 9, 0, 0, 5, IRON],          // receiver
      [3.2, 10, 3.0, 0, -6.6, 5, BLACK],     // magazine
      [3.2, 6.0, 3.0, 0, -4.6, 10, BLACK],   // grip
      [3.2, 4.2, 8, 0, 0.2, 15, IRON],       // stock
      [1.6, 2.6, 2.0, 0, 3.8, -18, STEEL],   // sight
      [1.0, 2.0, 1.0, 0, -2.8, 7.4, STEEL],
    ],
  },
  shotgun: {
    muzzle: -31,
    grip: [0, -3.4, 10],
    parts: [
      [3.6, 3.4, 29, 0, 1.4, -14, STEEL],
      [4.6, 3.0, 11, 0, -2.8, -13, WOOD],    // the pump
      [4.8, 5.6, 9, 0, 0, 5, IRON],
      [3.8, 5.0, 13, 0, -2.2, 14, WOOD],     // grip and stock in one
      [1.0, 2.0, 1.0, 0, -3.0, 6.4, BRASS],
    ],
  },
  laser: {
    muzzle: -27,
    grip: [0, -5, 8],
    parts: [
      [4.6, 4.6, 25, 0, 1.0, -12, 0x8d7fd6], // the big square barrel
      [6.4, 6.4, 1.8, 0, 1.0, -21, BRASS],   // cooling fins
      [6.4, 6.4, 1.8, 0, 1.0, -15, BRASS],
      [6.4, 6.4, 1.8, 0, 1.0, -9, BRASS],
      [6.2, 7.2, 9, 0, 0, 6, IRON],          // the block it sits on
      [3.4, 6.0, 3.2, 0, -5.0, 8, BLACK],
      [1.8, 4.2, 5, 0, 5.2, 6, GLOW],        // a fin on top
      [3.2, 3.2, 2.2, 0, 1.0, -26, GLOW],    // the bit that glows
    ],
  },
}

// A box face is lit by which way it points, and by nothing else:
// no lights in this scene, no gradients, no falloff. +y catches the
// sky, -y is in its own shadow, and the sides fall between.
const FACE_SHADE = [0.88, 0.68, 1.12, 0.46, 1.0, 0.6]

const blockCache = new Map()

/** The six flat materials one block is painted with. */
function blockMats(colour) {
  if (!blockCache.has(colour)) {
    blockCache.set(colour, FACE_SHADE.map((k) => {
      const c = new THREE.Color(colour)
      c.multiplyScalar(k)
      return new THREE.MeshBasicMaterial({ color: c })
    }))
  }
  return blockCache.get(colour)
}

/** Build one of them out of blocks. */
function makeGun(kind) {
  const plan = GUN_PLANS[kind] || GUN_PLANS.pistol
  const group = new THREE.Group()

  for (const [w, h, d, x, y, z, colour] of plan.parts) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), blockMats(colour))
    box.position.set(x, y, z)
    group.add(box)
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

  // Their own material, so tinting one of them red for a hit does not
  // turn every standee in the world red along with it.
  const mat = new THREE.MeshBasicMaterial({
    map: cutoutTexture(f.skin.kind),
    transparent: true,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
  })

  const H = 118
  const board = new THREE.Mesh(new THREE.PlaneGeometry(H * (CUT.w / CUT.h), H), mat)
  board.position.y = H / 2

  const inkMat = new THREE.MeshBasicMaterial({ color: INK })
  const gun = makeGun(f.gun || 'pistol')
  gun.scale.setScalar(0.85)
  gun.position.set(26, 56, 10)
  gun.rotation.y = -0.25

  group.add(board, gun)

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
  bar.position.y = H + 16
  group.add(bar)

  group.userData = { board, gun, bar, fill, ink: inkMat, tint: mat, gunKind: f.gun || 'pistol', h: H }
  return group
}

export function createRenderer(canvas, game) {
  // preserveDrawingBuffer so the canvas can actually be screenshotted
  // — without it a WebGL canvas comes out blank in a capture.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))

  const scene = new THREE.Scene()
  // A proper sky, and haze the same colour so distance melts into it.
  const SKY = 0x9ad7ef
  scene.background = new THREE.Color(SKY)
  scene.fog = new THREE.Fog(SKY, FOG_NEAR, FOG_FAR)

  const camera = new THREE.PerspectiveCamera(72, 1, 1, 4200)

  const { buildings, trees, loot, fighters, storm } = game.world()

  // ── the ground, and the roads ruled across it ─────────────────────

  const grass = grassTexture()
  grass.repeat.set(90, 90)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD * 2.2, WORLD * 2.2),
    new THREE.MeshBasicMaterial({ map: grass, color: 0x86c45c }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.set(WORLD / 2, 0, WORLD / 2)
  scene.add(ground)

  // the paved middle, in a warm concrete so the town reads as a patch
  const paving = new THREE.Mesh(
    new THREE.PlaneGeometry(TOWN * 2, TOWN * 2),
    new THREE.MeshBasicMaterial({ color: 0xd9cfbb }),
  )
  paving.rotation.x = -Math.PI / 2
  paving.position.set(WORLD / 2, 0.6, WORLD / 2)
  scene.add(paving)

  const roadHatch = hatchTexture(12, 0.32)
  roadHatch.repeat.set(60, 4)
  for (const [w, d] of [[WORLD * 2, 120], [120, WORLD * 2]]) {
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

  // a paint job each, so the skyline is not twelve grey boxes
  const TOWER_PAINT = [0xef8f6a, 0x6fb7d8, 0xf2c45c, 0x9d8ed6, 0x71c295, 0xe98fae]
  const HOUSE_PAINT = [0xf4d7a8, 0xe9a57c, 0xcfe0a2, 0xb6d4ea, 0xf0b9bd]
  let paintN = 0

  for (const b of buildings) {
    const cx = b.x + b.w / 2
    const cz = b.y + b.h / 2
    const isHouse = b.kind === 'house'
    const tex = (isHouse ? houseTex : towerTex).clone()
    tex.needsUpdate = true
    tex.repeat.set(Math.max(1, Math.round(b.w / 120)), Math.max(1, Math.round(b.height / 120)))
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy()

    const geo = new THREE.BoxGeometry(b.w, b.height, b.h)
    const paint = b.kind === 'clock'
      ? 0xf0e4cd
      : (isHouse ? HOUSE_PAINT : TOWER_PAINT)[paintN++ % (isHouse ? HOUSE_PAINT.length : TOWER_PAINT.length)]
    const box = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: paint }))
    box.position.set(cx, b.height / 2, cz)
    scene.add(box)

    const outline = sketchEdges(geo, 2, 3)
    outline.position.copy(box.position)
    scene.add(outline)

    // a roof, hatched in so the tops read as solid
    const roofGeo = new THREE.BoxGeometry(b.w + 8, 10, b.h + 8)
    const roof = new THREE.Mesh(roofGeo, new THREE.MeshBasicMaterial({ color: isHouse ? 0xb4503f : 0x5b6472 }))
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
    const foliage = new THREE.InstancedMesh(
      coneGeo, new THREE.MeshBasicMaterial({ color: 0x3f8f52 }), trees.length,
    )
    const trunks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(1, 1, 1, 6),
      new THREE.MeshBasicMaterial({ color: 0x7a5230 }),
      trees.length,
    )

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
    const model = item.shield ? makeShield(inkSolid) : makeGun(item.gun)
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
      new THREE.CylinderGeometry(3, 3, 1400, 8),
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
    const model = makeGun(kind)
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
    hand.position.set(0, plan.grip[1] - 1.4, plan.grip[2] + 1.6)
    flash.position.set(0, 0.6, plan.muzzle - 3)
  }
  hold('pistol')

  viewGun.add(hand, flash)
  // Blocks take up far more room than the old strokes did, so the
  // gun sits lower and further in than it used to, or it runs off
  // the right of a tall window.
  viewGun.position.set(6.5, -9, -26)
  viewGun.rotation.set(0.04, -0.13, 0.02)
  viewGun.scale.setScalar(0.5)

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
  const hurtTint = new THREE.Color(0xff6f62)
  const white = new THREE.Color(0xffffff)
  const scratchVec = new THREE.Vector3()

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
      const board = rig.userData.board
      board.position.y = rig.userData.h / 2 + bob
      // a standee is a flat board: turn the whole thing to the camera
      board.lookAt(camera.position.x, board.getWorldPosition(scratchVec).y, camera.position.z)
      rig.userData.gun.position.y = 56 + bob

      // and they carry whatever they picked up, same as you do
      if (f.gun !== rig.userData.gunKind) {
        const old = rig.userData.gun
        rig.remove(old)
        old.traverse((o) => { if (o.geometry) o.geometry.dispose() })
        const next = makeGun(f.gun)
        next.scale.setScalar(0.85)
        next.position.set(26, rig.userData.gun.position.y, 10)
        next.rotation.y = -0.25
        rig.add(next)
        rig.userData.gun = next
        rig.userData.gunKind = f.gun
      }

      // a hit goes through in red biro, on that person alone
      rig.userData.ink.color.copy(f.hurt > 0 ? hurtInk : plainInk)
      rig.userData.tint.color.copy(f.hurt > 0 ? hurtTint : white)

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

    // Tracers, but only the ones near you. With ninety-nine of them
    // alive and shooting all match, drawing every shot on the island
    // turns the sky into a cat's cradle; past about a screen's worth
    // of ground you would not see the round anyway.
    const me = game.player
    const NEAR = 1200 * 1200
    let n = 0
    for (const b of bullets) {
      if (n >= MAX_TRACERS) break
      if (me) {
        const dx = b.x - me.x
        const dy = b.y - me.y
        if (dx * dx + dy * dy > NEAR) continue
      }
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
      // the beam runs as far as it actually reached, and while the
      // trigger is held it is simply on rather than flashing
      const len = flash.len ?? 1400
      const child = holder.children[0]
      child.position.set(0, 0, len / 2)
      child.rotation.set(Math.PI / 2, 0, 0)
      child.scale.set(1, len / 1400, 1)
      child.material.opacity = 0.55 + Math.max(0, flash.life / 0.1) * 0.4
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
