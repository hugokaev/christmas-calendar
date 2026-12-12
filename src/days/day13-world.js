// 13 December — the 3D world of ORB RNG, and every cutscene in it.
//
// A snowy stone plaza at night with three pedestals on it. You roll an
// orb onto a pedestal; how big the show is depends on how rare the
// pull was:
//
//   level 0  the orb pops up, wobbles, cracks. A tiny shake.
//   level 1  it rises and spins, the camera leans round it, a flash.
//   level 2  the sky turns its colour, the camera circles it, it slams.
//   level 3  it comes down out of the sky as a falling star, lightning,
//            the camera swirls round it, a huge impact.
//   level 4  the world goes black, the camera falls WITH the orb.
//   level 5  silence, a light high in the sky, a fall from the edge of
//            space with the camera spinning round it, the counter runs
//            past 99,999,999,999,999,999 into ???, and it smashes down.
//
// Nothing here decides what you rolled; Day13.jsx does that and tells
// this file which rarity to play. This file only draws.
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { RGBShiftShader } from 'three/addons/shaders/RGBShiftShader.js'
import { TIERS, shownValue } from './day13-table.js'
import { sfx, music } from './day13-sound.js'

const V3 = THREE.Vector3
const SLOT_X = [-3.4, 0, 3.4]
const PLAZA_TOP = 0.5
const PED_TOP = 2.1
const ORB_REST = PED_TOP + 0.62

// ── little maths ────────────────────────────────────────────────────

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const seg = (t, a, b) => clamp((t - a) / (b - a))
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOut = (t) => 1 - Math.pow(1 - t, 3)
const easeIn = (t) => t * t * t
const backOut = (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2)
const rand = (a, b) => a + Math.random() * (b - a)
const pick = (list) => list[Math.floor(Math.random() * list.length)]

/** A soft round glow, used for halos and lamps. */
function glowTexture() {
  const size = 128
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.22, 'rgba(255,255,255,0.6)')
  grd.addColorStop(0.55, 'rgba(255,255,255,0.14)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, size, size)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** "1 in N" for any N, even ones too big for a number to hold exactly. */
function formatBig(v) {
  if (v < 1e15) return Math.max(1, Math.floor(v)).toLocaleString('en-US')
  const digits = Math.floor(Math.log10(v)) + 1
  const lead = String(Math.floor(v / Math.pow(10, digits - 4)))
  let s = lead
  for (let i = 4; i < digits; i++) s += Math.floor(Math.random() * 10)
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

// ── shaders ─────────────────────────────────────────────────────────

const pointScale = { value: 400 }

const SPARK_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  uniform float uScale;
  varying float vA;
  varying vec3 vC;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(aSize * uScale / max(0.2, -mv.z), 72.0);
    vA = aAlpha;
    vC = aColor;
  }
`
const SPARK_FRAG = /* glsl */ `
  varying float vA;
  varying vec3 vC;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    float a = smoothstep(0.5, 0.0, d);
    float core = smoothstep(0.16, 0.0, d);
    a = a * a * vA;
    gl_FragColor = vec4(vC * a + vec3(core * vA * 0.3), a);
  }
`

function sparkMaterial(blending = THREE.AdditiveBlending) {
  return new THREE.ShaderMaterial({
    uniforms: { uScale: pointScale },
    vertexShader: SPARK_VERT,
    fragmentShader: SPARK_FRAG,
    transparent: true,
    depthWrite: false,
    blending,
  })
}

const FRESNEL_VERT = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vP;
  varying vec2 vUv;
  void main() {
    vP = position;
    vUv = uv;
    vN = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`

// ── particle systems ────────────────────────────────────────────────

/** Sparks that fly, fall and fade. Shared by every burst in the game. */
class Sparks {
  constructor(scene, max, gravity = -6, drag = 0.9) {
    this.max = max
    this.g = gravity
    this.drag = drag
    this.i = 0
    this.pos = new Float32Array(max * 3)
    this.vel = new Float32Array(max * 3)
    this.col = new Float32Array(max * 3)
    this.size = new Float32Array(max)
    this.size0 = new Float32Array(max)
    this.alpha = new Float32Array(max)
    this.life = new Float32Array(max)
    this.maxLife = new Float32Array(max)
    const geo = new THREE.BufferGeometry()
    this.aPos = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)
    this.aCol = new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage)
    this.aSize = new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage)
    this.aAlpha = new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute('position', this.aPos)
    geo.setAttribute('aColor', this.aCol)
    geo.setAttribute('aSize', this.aSize)
    geo.setAttribute('aAlpha', this.aAlpha)
    this.points = new THREE.Points(geo, sparkMaterial())
    this.points.frustumCulled = false
    scene.add(this.points)
  }

  emit(x, y, z, vx, vy, vz, color, size, life) {
    const i = this.i
    this.i = (i + 1) % this.max
    const j = i * 3
    this.pos[j] = x
    this.pos[j + 1] = y
    this.pos[j + 2] = z
    this.vel[j] = vx
    this.vel[j + 1] = vy
    this.vel[j + 2] = vz
    this.col[j] = color.r
    this.col[j + 1] = color.g
    this.col[j + 2] = color.b
    this.size0[i] = size
    this.life[i] = life
    this.maxLife[i] = life
  }

  update(dt) {
    const damp = Math.exp(-this.drag * dt)
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) {
        if (this.alpha[i] !== 0) {
          this.alpha[i] = 0
          this.size[i] = 0
        }
        continue
      }
      this.life[i] -= dt
      const j = i * 3
      this.vel[j] *= damp
      this.vel[j + 1] = this.vel[j + 1] * damp + this.g * dt
      this.vel[j + 2] *= damp
      this.pos[j] += this.vel[j] * dt
      this.pos[j + 1] += this.vel[j + 1] * dt
      this.pos[j + 2] += this.vel[j + 2] * dt
      if (this.pos[j + 1] < PLAZA_TOP + 0.05 && this.vel[j + 1] < 0) {
        this.pos[j + 1] = PLAZA_TOP + 0.05
        this.vel[j + 1] *= -0.35
      }
      const k = Math.max(0, this.life[i] / this.maxLife[i])
      this.alpha[i] = Math.pow(k, 0.6)
      this.size[i] = this.size0[i] * (0.35 + 0.65 * k)
    }
    this.aPos.needsUpdate = true
    this.aCol.needsUpdate = true
    this.aSize.needsUpdate = true
    this.aAlpha.needsUpdate = true
  }
}

/** The aura: motes spiralling up and round the orb. */
class Aura {
  constructor(scene, n = 520) {
    this.n = n
    this.seed = Array.from({ length: n }, () => ({
      a: rand(0, Math.PI * 2),
      r: rand(0.55, 1.6),
      h: Math.random(),
      s: rand(1.2, 3.2) * (Math.random() < 0.5 ? 1 : -1),
      v: rand(0.25, 0.7),
      z: rand(0.08, 0.26),
      m: Math.random(),
    }))
    this.pos = new Float32Array(n * 3)
    this.col = new Float32Array(n * 3)
    this.size = new Float32Array(n)
    this.alpha = new Float32Array(n)
    const geo = new THREE.BufferGeometry()
    this.aPos = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)
    this.aCol = new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage)
    this.aSize = new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage)
    this.aAlpha = new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute('position', this.aPos)
    geo.setAttribute('aColor', this.aCol)
    geo.setAttribute('aSize', this.aSize)
    geo.setAttribute('aAlpha', this.aAlpha)
    this.points = new THREE.Points(geo, sparkMaterial())
    this.points.frustumCulled = false
    scene.add(this.points)
  }

  update(t, c, scale, power, A, B) {
    const on = power > 0.001
    this.points.visible = on
    if (!on) return
    const live = Math.floor(this.n * clamp(power / 1.6, 0.15, 1))
    for (let i = 0; i < this.n; i++) {
      const s = this.seed[i]
      if (i >= live) {
        this.alpha[i] = 0
        continue
      }
      const h = (s.h + t * s.v * (0.6 + power)) % 1
      const a = s.a + t * s.s * (0.7 + power * 0.8)
      const r = s.r * scale * (1.15 - h * 0.55) * (1 + 0.15 * Math.sin(t * 3 + i))
      const j = i * 3
      this.pos[j] = c.x + Math.cos(a) * r
      this.pos[j + 1] = c.y - 1.1 * scale + h * 3.0 * scale
      this.pos[j + 2] = c.z + Math.sin(a) * r
      const col = s.m < 0.5 ? A : B
      this.col[j] = col.r
      this.col[j + 1] = col.g
      this.col[j + 2] = col.b
      this.size[i] = s.z * scale * (0.6 + power * 0.2)
      this.alpha[i] = Math.sin(Math.PI * h) * Math.min(0.85, power)
    }
    this.aPos.needsUpdate = true
    this.aCol.needsUpdate = true
    this.aSize.needsUpdate = true
    this.aAlpha.needsUpdate = true
  }
}

/**
 * A spiral of light: three arms of motes turning round a centre, faster
 * near the middle. In the sky it is the portal the big orbs fall out of;
 * on the ground it is the circle that summons them.
 */
class Vortex {
  constructor(scene, n = 900) {
    this.n = n
    this.seed = Array.from({ length: n }, () => ({
      r: Math.pow(Math.random(), 0.7),
      arm: Math.floor(Math.random() * 3),
      j: rand(-0.35, 0.35),
      y: rand(-1, 1),
      z: rand(0.5, 1.4),
      m: Math.random(),
    }))
    this.pos = new Float32Array(n * 3)
    this.col = new Float32Array(n * 3)
    this.size = new Float32Array(n)
    this.alpha = new Float32Array(n)
    const geo = new THREE.BufferGeometry()
    this.aPos = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)
    this.aCol = new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage)
    this.aSize = new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage)
    this.aAlpha = new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute('position', this.aPos)
    geo.setAttribute('aColor', this.aCol)
    geo.setAttribute('aSize', this.aSize)
    geo.setAttribute('aAlpha', this.aAlpha)
    this.points = new THREE.Points(geo, sparkMaterial())
    this.points.frustumCulled = false
    scene.add(this.points)
    this.power = 0
    this.want = 0
    this.c = new THREE.Vector3()
    this.radius = 10
    this.spin = 1
  }

  update(t, dt, A, B) {
    this.power += (this.want - this.power) * (1 - Math.exp(-dt * 3))
    const on = this.power > 0.01
    this.points.visible = on
    if (!on) return
    const R = this.radius
    for (let i = 0; i < this.n; i++) {
      const s = this.seed[i]
      const r = s.r * R
      const a = s.arm * 2.094 + s.r * 5.5 + s.j - t * this.spin * (2.4 - s.r * 1.6)
      const j = i * 3
      this.pos[j] = this.c.x + Math.cos(a) * r
      this.pos[j + 1] = this.c.y + s.y * R * 0.03
      this.pos[j + 2] = this.c.z + Math.sin(a) * r
      const col = s.m < 0.5 ? A : B
      const k = 1.4 - s.r * 0.6
      this.col[j] = col.r * k
      this.col[j + 1] = col.g * k
      this.col[j + 2] = col.b * k
      this.size[i] = s.z * R * 0.03 * (0.6 + this.power * 0.5)
      this.alpha[i] = Math.min(1, this.power) * (1 - s.r * 0.5)
    }
    this.aPos.needsUpdate = true
    this.aCol.needsUpdate = true
    this.aSize.needsUpdate = true
    this.aAlpha.needsUpdate = true
  }
}

// ── the world ───────────────────────────────────────────────────────

/**
 * Build the world inside `host` (a div). `hud` is a handful of
 * functions Day13.jsx gives us to drive the flat parts of the screen:
 *   counter({ label, text, color, power, final }) or counter(null)
 *   flash(cssColor, amount, ms)
 *   glitch(amount)       0..1, per frame
 *   speed(amount)        0..1, speed lines when falling
 *   cinema(on)           letterbox bars
 */
export function createWorld(host, hud) {
  const canvas = document.createElement('canvas')
  canvas.className = 'day13__canvas'
  host.appendChild(canvas)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  const scene = new THREE.Scene()
  const fog = new THREE.FogExp2(0x1b2450, 0.0065)
  scene.fog = fog
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 1200)

  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.7, 0.5, 0.82)
  composer.addPass(bloom)
  // the colours tear apart when the screen shakes or glitches
  const rgbSplit = new ShaderPass(RGBShiftShader)
  rgbSplit.uniforms.amount.value = 0
  composer.addPass(rgbSplit)
  composer.addPass(new OutputPass())

  const GLOW = glowTexture()
  const disposables = [GLOW]

  // ── sky, stars, aurora ──────────────────────────────────────────
  const BASE_SKY = {
    top: new THREE.Color('#02020c'),
    mid: new THREE.Color('#140a36'),
    bot: new THREE.Color('#080622'),
  }
  const skyU = {
    uTop: { value: BASE_SKY.top.clone() },
    uMid: { value: BASE_SKY.mid.clone() },
    uBot: { value: BASE_SKY.bot.clone() },
    uTime: { value: 0 },
    uNeb: { value: 1 },
  }
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(600, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: skyU,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop, uMid, uBot;
        uniform float uTime, uNeb;
        varying vec3 vDir;
        float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float vnoise(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }
        float fbm(vec3 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 5; i++) { v += a * vnoise(p); p *= 2.03; a *= 0.5; }
          return v;
        }
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 c = h > 0.0 ? mix(uMid, uTop, pow(h, 0.55)) : mix(uMid, uBot, pow(-h, 0.4));
          // the galaxy: a tilted band of dust and light across the sky
          vec3 axis = normalize(vec3(0.35, 0.25, 1.0));
          float band = exp(-pow(dot(d, normalize(vec3(0.2, 1.0, -0.3))) * 3.2, 2.0));
          vec3 q = d * 2.2 + vec3(uTime * 0.004, 0.0, uTime * 0.003);
          float n = fbm(q * 1.6);
          float n2 = fbm(q * 3.5 + n * 1.5);
          float lanes = smoothstep(0.35, 0.7, fbm(q * 6.0 + 3.0));
          vec3 neb = mix(vec3(0.35, 0.08, 0.55), vec3(0.05, 0.35, 0.7), n);
          neb = mix(neb, vec3(0.95, 0.3, 0.55), smoothstep(0.55, 0.8, n2));
          float glow = band * (0.35 + 0.9 * n2) * (1.0 - 0.6 * lanes);
          float core = exp(-pow(length(d - normalize(vec3(-0.5, 0.35, -0.8))) * 2.6, 2.0));
          // nebula clouds away from the band too
          float cloud = smoothstep(0.5, 0.85, fbm(q * 1.1 + 7.0)) * 0.35;
          vec3 add = neb * (glow * 0.55 + cloud * 0.5) + vec3(1.0, 0.75, 0.55) * core * band * 0.45;
          c += add * uNeb * smoothstep(-0.15, 0.15, h);
          gl_FragColor = vec4(c, 1.0);
        }
      `,
    }),
  )
  sky.renderOrder = -10
  scene.add(sky)

  const STAR_N = 3200
  const starGeo = new THREE.BufferGeometry()
  {
    const p = new Float32Array(STAR_N * 3)
    const s = new Float32Array(STAR_N)
    const ph = new Float32Array(STAR_N)
    for (let i = 0; i < STAR_N; i++) {
      const u = Math.random() * 2 - 1
      const th = Math.random() * Math.PI * 2
      const y = Math.abs(u) * 0.95 + 0.05
      const r = Math.sqrt(1 - y * y)
      p[i * 3] = Math.cos(th) * r * 520
      p[i * 3 + 1] = y * 520 - 40
      p[i * 3 + 2] = Math.sin(th) * r * 520
      s[i] = Math.random() < 0.06 ? rand(2.4, 4) : rand(0.8, 2.1)
      ph[i] = Math.random() * 10
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(p, 3))
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(s, 1))
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1))
  }
  const starU = { uTime: { value: 0 }, uBright: { value: 1 } }
  const stars = new THREE.Points(
    starGeo,
    new THREE.ShaderMaterial({
      uniforms: starU,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        varying float vT;
        varying float vH;
        void main() {
          vH = fract(aPhase * 0.37);
          vT = 0.55 + 0.45 * sin(uTime * (1.2 + aPhase * 0.3) + aPhase * 7.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * 1.6;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uBright;
        varying float vT;
        varying float vH;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          vec3 col = vH < 0.15 ? vec3(1.0, 0.6, 0.85) : vH < 0.3 ? vec3(0.6, 0.75, 1.0) : vH < 0.38 ? vec3(1.0, 0.85, 0.55) : vec3(0.85, 0.9, 1.0);
          float a = smoothstep(0.5, 0.0, d) * vT * uBright;
          gl_FragColor = vec4(col * a, a);
        }
      `,
    }),
  )
  stars.renderOrder = -9
  scene.add(stars)

  // the aurora: three slow ribbons far behind the plaza
  const auroraU = { uTime: { value: 0 }, uAlpha: { value: 1 } }
  const auroraMat = new THREE.ShaderMaterial({
    uniforms: auroraU,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += sin(p.x * 0.02 + uTime * 0.25) * 18.0;
        p.y += sin(p.x * 0.035 - uTime * 0.18) * 6.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uAlpha;
      varying vec2 vUv;
      void main() {
        float band = sin(vUv.x * 30.0 + uTime * 0.6) * 0.5 + 0.5;
        band *= sin(vUv.x * 11.0 - uTime * 0.35) * 0.5 + 0.5;
        float v = pow(vUv.y, 1.6) * (1.0 - vUv.y) * 4.0;
        vec3 c = mix(vec3(0.1, 1.0, 0.55), vec3(0.75, 0.3, 1.0), vUv.y);
        float a = band * v * 0.55 * uAlpha;
        gl_FragColor = vec4(c * a, a);
      }
    `,
  })
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(520, 70, 80, 1), auroraMat)
    m.position.set(rand(-60, 60), 95 + i * 22, -260 - i * 40)
    m.rotation.y = rand(-0.25, 0.25)
    m.renderOrder = -8
    scene.add(m)
  }

  // ── light ───────────────────────────────────────────────────────
  const hemi = new THREE.HemisphereLight(0x8aa0ff, 0x2a2450, 1.0)
  scene.add(hemi)
  const moon = new THREE.DirectionalLight(0xc8d4ff, 1.5)
  moon.position.set(-14, 26, 12)
  scene.add(moon)
  const warm = new THREE.PointLight(0xffb060, 40, 26, 1.6)
  warm.position.set(0, 7, -8)
  scene.add(warm)
  const orbLight = new THREE.PointLight(0xffffff, 0, 16, 1.6)
  scene.add(orbLight)

  // ── the ground, the hills and the mountains ─────────────────────
  {
    const geo = new THREE.PlaneGeometry(420, 420, 110, 110)
    geo.rotateX(-Math.PI / 2)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const z = p.getZ(i)
      const r = Math.hypot(x, z)
      const lift = clamp((r - 16) / 40)
      const h =
        (Math.sin(x * 0.07) * Math.cos(z * 0.06) * 3 +
          Math.sin(x * 0.021 + 1.3) * Math.sin(z * 0.025) * 7 +
          Math.sin(x * 0.17 + z * 0.13) * 0.6) *
        lift
      p.setY(i, h - 0.05 + lift * 2)
    }
    geo.computeVertexNormals()
    const ground = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0xe6eeff, roughness: 0.95, flatShading: true }),
    )
    scene.add(ground)

    const rock = new THREE.MeshStandardMaterial({ color: 0x2c3660, roughness: 1, flatShading: true })
    const snowCap = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9, flatShading: true })
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + rand(-0.1, 0.1)
      const r = rand(150, 200)
      const h = rand(40, 95)
      const w = h * rand(0.6, 0.9)
      const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 6), rock)
      m.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r)
      m.rotation.y = rand(0, 3)
      scene.add(m)
      const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.36, h * 0.36, 6), snowCap)
      cap.position.set(m.position.x, h - 2 - h * 0.18 + 0.3, m.position.z)
      cap.rotation.y = m.rotation.y
      scene.add(cap)
    }
  }

  // ── the plaza ───────────────────────────────────────────────────
  const stone = new THREE.MeshStandardMaterial({ color: 0x5d6684, roughness: 0.85, flatShading: true })
  const stoneDark = new THREE.MeshStandardMaterial({ color: 0x3b4262, roughness: 0.9, flatShading: true })
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf6f9ff, roughness: 0.9, flatShading: true })
  {
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.6, 0.5, 40), stone)
    plaza.position.y = 0.25
    scene.add(plaza)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(9.3, 0.18, 6, 40), stoneDark)
    rim.rotation.x = Math.PI / 2
    rim.position.y = 0.5
    scene.add(rim)
    // drifts of snow round the edge
    for (let i = 0; i < 26; i++) {
      const a = rand(0, Math.PI * 2)
      const d = new THREE.Mesh(new THREE.SphereGeometry(rand(0.5, 1.2), 7, 5), snowMat)
      d.scale.y = 0.35
      d.position.set(Math.cos(a) * rand(8.6, 9.6), 0.45, Math.sin(a) * rand(8.6, 9.6))
      scene.add(d)
    }
  }
  const runeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#5fd8ff').multiplyScalar(1.6),
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const runeOuter = new THREE.Mesh(new THREE.RingGeometry(8.1, 8.25, 96), runeMat)
  runeOuter.rotation.x = -Math.PI / 2
  runeOuter.position.y = PLAZA_TOP + 0.01
  scene.add(runeOuter)
  const runeInner = new THREE.Group()
  {
    const ring = new THREE.Mesh(new THREE.RingGeometry(6.2, 6.28, 96), runeMat)
    ring.rotation.x = -Math.PI / 2
    runeInner.add(ring)
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2
      const b = new THREE.Mesh(new THREE.PlaneGeometry(i % 3 === 0 ? 0.5 : 0.22, 0.08), runeMat)
      b.rotation.x = -Math.PI / 2
      b.rotation.z = -a
      b.position.set(Math.cos(a) * 7.15, 0, Math.sin(a) * 7.15)
      runeInner.add(b)
    }
    runeInner.position.y = PLAZA_TOP + 0.012
    scene.add(runeInner)
  }

  // ── decorations: trees, lanterns, presents, a snowman ───────────
  const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1f, roughness: 1, flatShading: true })

  /** A cone that is green at the bottom and snowy at the tip. */
  function snowyCone(r, h, seg = 7) {
    const g = new THREE.ConeGeometry(r, h, seg, 2)
    const p = g.attributes.position
    const cols = new Float32Array(p.count * 3)
    const green = new THREE.Color('#1f5c40')
    const dark = new THREE.Color('#143d2c')
    const white = new THREE.Color('#eef4ff')
    for (let i = 0; i < p.count; i++) {
      const y = (p.getY(i) + h / 2) / h
      const c = y > 0.7 ? white : y > 0.3 ? green : dark
      cols[i * 3] = c.r
      cols[i * 3 + 1] = c.g
      cols[i * 3 + 2] = c.b
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3))
    return g
  }

  function makeTree(h) {
    const g = new THREE.Group()
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.05, h * 0.07, h * 0.2, 6), trunkMat)
    trunk.position.y = h * 0.1
    g.add(trunk)
    const layers = 4
    for (let i = 0; i < layers; i++) {
      const k = i / layers
      const r = h * (0.36 - k * 0.07)
      const lh = h * 0.36
      const m = new THREE.Mesh(snowyCone(r, lh), treeMat)
      m.position.y = h * 0.2 + i * h * 0.19 + lh / 2
      m.rotation.y = i * 0.6
      g.add(m)
    }
    return g
  }

  // the big tree behind the plaza, with lights that twinkle
  const bigTree = makeTree(11)
  bigTree.position.set(0, PLAZA_TOP - 0.3, -12.5)
  scene.add(bigTree)
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd23f').multiplyScalar(3) }),
  )
  star.position.set(0, bigTree.position.y + 11 * 1.0 + 0.4, -12.5)
  scene.add(star)
  const starHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: GLOW, color: 0xffc860, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
  )
  starHalo.scale.setScalar(5)
  starHalo.position.copy(star.position)
  scene.add(starHalo)

  const BULB_N = 120
  const bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.11, 6, 4),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    BULB_N,
  )
  const bulbBase = []
  {
    const pal = ['#ff4040', '#ffd23f', '#4fa8ff', '#5fff8a', '#ff7ad9', '#ffffff'].map((c) => new THREE.Color(c))
    const m = new THREE.Matrix4()
    for (let i = 0; i < BULB_N; i++) {
      const k = i / BULB_N
      const y = 11 * (0.22 + k * 0.72)
      const r = 11 * 0.38 * (1 - k * 0.9) + 0.05
      const a = k * Math.PI * 2 * 7
      m.makeTranslation(Math.cos(a) * r, bigTree.position.y + y, -12.5 + Math.sin(a) * r)
      bulbs.setMatrixAt(i, m)
      const c = pal[i % pal.length].clone().multiplyScalar(2.2)
      bulbBase.push(c)
      bulbs.setColorAt(i, c)
    }
    scene.add(bulbs)
  }

  // a ring of smaller trees round the plaza, leaving a gap at the front
  for (let i = 0; i < 26; i++) {
    const a = rand(0, Math.PI * 2)
    if (Math.sin(a) > 0.55) continue // keep the camera's side clear
    const r = rand(12, 26)
    const t = makeTree(rand(3.5, 7.5))
    t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r)
    t.rotation.y = rand(0, 3)
    scene.add(t)
  }

  // lanterns on posts round the edge
  const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf7a').multiplyScalar(2.6) })
  const postMat = new THREE.MeshStandardMaterial({ color: 0x23202e, roughness: 0.7 })
  const lamps = []
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8
    const x = Math.cos(a) * 8.9
    const z = Math.sin(a) * 8.9
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.4, 6), postMat)
    post.position.set(x, PLAZA_TOP + 1.2, z)
    scene.add(post)
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.34), lampMat)
    lamp.position.set(x, PLAZA_TOP + 2.55, z)
    scene.add(lamp)
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.25, 4), postMat)
    cap.position.set(x, PLAZA_TOP + 2.88, z)
    cap.rotation.y = Math.PI / 4
    scene.add(cap)
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: GLOW, color: 0xffb456, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7 }),
    )
    halo.scale.setScalar(2.2)
    halo.position.copy(lamp.position)
    scene.add(halo)
    lamps.push(halo)
  }

  // presents under the big tree
  {
    const cols = ['#d83a3a', '#2f8f5a', '#3a62d8', '#e8b52a', '#b04ad8', '#f0f0f0']
    for (let i = 0; i < 9; i++) {
      const s = rand(0.6, 1.2)
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(s, s * rand(0.6, 1), s),
        new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.6 }),
      )
      const a = rand(-1.3, 1.3) - Math.PI / 2
      box.position.set(Math.cos(a) * rand(3.2, 5.2), PLAZA_TOP - 0.3 + box.geometry.parameters.height / 2, -12.5 + Math.sin(a) * -rand(3, 4.5) + 3)
      box.rotation.y = rand(0, 3)
      scene.add(box)
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(s * 1.02, box.geometry.parameters.height * 1.02, s * 0.16),
        new THREE.MeshStandardMaterial({ color: '#ffe9a0', roughness: 0.4 }),
      )
      ribbon.position.copy(box.position)
      ribbon.rotation.y = box.rotation.y
      scene.add(ribbon)
    }
  }

  // a snowman watching from the left
  {
    const g = new THREE.Group()
    const ball = (r, y) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), snowMat)
      m.position.y = y
      g.add(m)
    }
    ball(0.9, 0.8)
    ball(0.65, 2.0)
    ball(0.45, 2.95)
    const coal = new THREE.MeshStandardMaterial({ color: 0x111111 })
    for (const dx of [-0.15, 0.15]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), coal)
      e.position.set(dx, 3.05, 0.4)
      g.add(e)
    }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.45, 6), new THREE.MeshStandardMaterial({ color: 0xff8a2a }))
    nose.rotation.x = Math.PI / 2
    nose.position.set(0, 2.95, 0.6)
    g.add(nose)
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 10), coal)
    hat.position.y = 3.5
    g.add(hat)
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 12), coal)
    brim.position.y = 3.27
    g.add(brim)
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.1, 6, 14), new THREE.MeshStandardMaterial({ color: 0xd83a3a }))
    scarf.rotation.x = Math.PI / 2
    scarf.position.y = 2.5
    g.add(scarf)
    g.position.set(-11, 0, -3.5)
    g.rotation.y = 0.8
    scene.add(g)
  }

  // two candy canes framing the pedestals
  {
    const c = document.createElement('canvas')
    c.width = 64
    c.height = 64
    const g = c.getContext('2d')
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, 64, 64)
    g.fillStyle = '#e02828'
    for (let i = -64; i < 128; i += 22) {
      g.beginPath()
      g.moveTo(i, 0)
      g.lineTo(i + 11, 0)
      g.lineTo(i + 11 + 64, 64)
      g.lineTo(i + 64, 64)
      g.fill()
    }
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(16, 1)
    disposables.push(tex)
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 })
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new V3(0, 0, 0),
        new V3(0, 3.2, 0),
        new V3(0, 4.3, 0),
        new V3(side * 0.45, 4.85, 0),
        new V3(side * 1.0, 4.4, 0),
        new V3(side * 1.05, 3.9, 0),
      ])
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.16, 8, false), mat)
      m.position.set(side * 7.2, PLAZA_TOP, -1.6)
      m.rotation.y = side * 0.4
      scene.add(m)
    }
  }

  // ── the three pedestals ─────────────────────────────────────────
  const slots = SLOT_X.map((x, i) => {
    const g = new THREE.Group()
    g.position.set(x, PLAZA_TOP, 0)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 0.35, 10), stoneDark)
    base.position.y = 0.175
    g.add(base)
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.66, 1.0, 10), stone)
    col.position.y = 0.85
    g.add(col)
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 0.25, 10), stoneDark)
    cap.position.y = 1.475
    g.add(cap)
    const capSnow = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.95, 0.06, 10), snowMat)
    capSnow.position.y = 1.62
    g.add(capSnow)
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#5fd8ff').multiplyScalar(2),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.035, 6, 40), ringMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = 1.66
    g.add(ring)
    const floorMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffd23f').multiplyScalar(2),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const floor = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.62, 48), floorMat)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = 0.012
    g.add(floor)
    scene.add(g)

    // the ghost orb that waits on an empty pedestal
    const ghost = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 24, 16),
      new THREE.ShaderMaterial({
        uniforms: { uAlpha: { value: 0.6 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: FRESNEL_VERT,
        fragmentShader: /* glsl */ `
          uniform float uAlpha;
          varying vec3 vN; varying vec3 vV;
          void main() {
            float f = pow(1.0 - max(dot(vN, vV), 0.0), 2.2);
            gl_FragColor = vec4(vec3(0.7, 0.9, 1.0) * f * uAlpha * 1.6, f * uAlpha);
          }
        `,
      }),
    )
    ghost.position.set(x, ORB_REST, 0)
    scene.add(ghost)

    // what you rolled, floating over the pedestal once it is opened
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }))
    gem.position.set(x, ORB_REST, 0)
    gem.visible = false
    scene.add(gem)
    const gemHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: GLOW, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }),
    )
    gemHalo.scale.setScalar(1.8)
    gemHalo.position.copy(gem.position)
    gemHalo.visible = false
    scene.add(gemHalo)

    // a floating name tag
    const tagCanvas = document.createElement('canvas')
    tagCanvas.width = 512
    tagCanvas.height = 128
    const tagTex = new THREE.CanvasTexture(tagCanvas)
    tagTex.colorSpace = THREE.SRGBColorSpace
    disposables.push(tagTex)
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthWrite: false, fog: false }))
    tag.scale.set(2.6, 0.65, 1)
    tag.position.set(x, PED_TOP + 1.75, 0)
    scene.add(tag)

    return { i, x, g, ring, ringMat, floorMat, ghost, gem, gemHalo, tag, tagCanvas, tagTex, tier: -1, busy: false, pulse: 0 }
  })

  function drawTag(slot) {
    const c = slot.tagCanvas
    const g = c.getContext('2d')
    g.clearRect(0, 0, c.width, c.height)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineJoin = 'round'
    if (slot.tier < 0) {
      g.font = '900 44px "Arial Black", "Helvetica Neue", Arial, sans-serif'
      g.lineWidth = 10
      g.strokeStyle = 'rgba(8,10,30,0.9)'
      g.strokeText(`SLOT ${slot.i + 1}`, 256, 64)
      g.fillStyle = '#e8f2ff'
      g.fillText(`SLOT ${slot.i + 1}`, 256, 64)
    } else {
      const tier = TIERS[slot.tier]
      g.font = `900 ${tier.name.length > 9 ? 46 : 56}px "Arial Black", "Helvetica Neue", Arial, sans-serif`
      g.lineWidth = 12
      g.strokeStyle = 'rgba(8,10,30,0.95)'
      g.strokeText(tier.name, 256, 64)
      const grd = g.createLinearGradient(0, 30, 0, 98)
      grd.addColorStop(0, tier.colors[0])
      grd.addColorStop(1, tier.colors[1] === '#0a0014' || tier.colors[1] === '#3a0000' ? tier.colors[0] : tier.colors[1])
      g.fillStyle = grd
      g.fillText(tier.name, 256, 64)
    }
    slot.tagTex.needsUpdate = true
  }
  slots.forEach(drawTag)

  function setGem(slot, ti) {
    slot.tier = ti
    const on = ti >= 0
    slot.gem.visible = on
    slot.gemHalo.visible = on
    slot.ghost.visible = !on
    if (on) {
      const t = TIERS[ti]
      const c = new THREE.Color(t.colors[0])
      slot.gem.material.color.copy(c).multiplyScalar(1.6 + t.level * 0.4)
      slot.gemHalo.material.color.copy(c)
      slot.gemHalo.scale.setScalar(1.4 + t.level * 0.5)
      slot.gem.scale.setScalar(1 + t.level * 0.12)
    }
    drawTag(slot)
  }

  // ── the orb ─────────────────────────────────────────────────────
  const orbU = {
    uTime: { value: 0 },
    uA: { value: new THREE.Color('#ffffff') },
    uB: { value: new THREE.Color('#88ccff') },
    uGlow: { value: 0.4 },
    uFlash: { value: 0 },
  }
  const orb = new THREE.Group()
  const orbCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: orbU,
      vertexShader: FRESNEL_VERT,
      fragmentShader: /* glsl */ `
        uniform vec3 uA, uB;
        uniform float uTime, uGlow, uFlash;
        varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main() {
          float f = pow(1.0 - max(dot(vN, vV), 0.0), 2.4);
          float s = sin(vP.x * 11.0 + uTime * 2.3) * sin(vP.y * 9.0 - uTime * 1.9) * sin(vP.z * 10.0 + uTime * 1.4);
          float swirl = sin(atan(vP.z, vP.x) * 3.0 + vP.y * 8.0 - uTime * 3.0) * 0.5 + 0.5;
          vec3 c = mix(uA, uB, clamp(0.5 + s * 0.8, 0.0, 1.0));
          // kept below white on purpose, so the orb stays its rarity's
          // colour even at full power; the bloom does the glowing
          float g = min(uGlow, 2.2);
          c = c * (0.3 + g * 0.32) + swirl * uA * 0.22 * g;
          c += f * mix(uA, vec3(1.0), 0.15) * (0.6 + g * 0.45);
          c += vec3(uFlash) * 0.9;
          gl_FragColor = vec4(c, 1.0);
        }
      `,
    }),
  )
  orb.add(orbCore)
  const shellU = { uCol: { value: new THREE.Color('#ffffff') }, uAlpha: { value: 0.8 } }
  const orbShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 32, 20),
    new THREE.ShaderMaterial({
      uniforms: shellU,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: FRESNEL_VERT,
      fragmentShader: /* glsl */ `
        uniform vec3 uCol; uniform float uAlpha;
        varying vec3 vN; varying vec3 vV;
        void main() {
          float f = pow(1.0 - max(dot(vN, vV), 0.0), 3.0);
          gl_FragColor = vec4(uCol * f * uAlpha * 2.0, f * uAlpha);
        }
      `,
    }),
  )
  orb.add(orbShell)
  const ringMatA = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  const ringMatB = ringMatA.clone()
  const orbRingA = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.018, 6, 64), ringMatA)
  const orbRingB = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.014, 6, 64), ringMatB)
  orb.add(orbRingA, orbRingB)
  const orbHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: GLOW, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
  )
  scene.add(orbHalo)
  orb.visible = false
  scene.add(orb)

  const O = {
    on: false,
    pos: new V3(0, ORB_REST, 0),
    scale: 1,
    glow: 0.4,
    flash: 0,
    spin: 1,
    rings: 0,
    aura: 0,
    halo: 1,
    rainbow: false,
    sats: 0,
    A: new THREE.Color('#ffffff'),
    B: new THREE.Color('#88ccff'),
    wantA: new THREE.Color('#ffffff'),
    wantB: new THREE.Color('#88ccff'),
  }

  // ── fx pools ────────────────────────────────────────────────────
  const sparks = new Sparks(scene, 2600, -6, 0.9)
  const floaters = new Sparks(scene, 900, 0.6, 0.4) // drift up, for afterglow and confetti of light
  const aura = new Aura(scene)
  const skyVortex = new Vortex(scene, 1100)
  const groundVortex = new Vortex(scene, 700)

  // little orbs that circle the big one on the rarer pulls
  const SAT_N = 6
  const sats = Array.from({ length: SAT_N }, (_, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }))
    const h = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: GLOW, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    )
    h.scale.setScalar(0.7)
    m.visible = h.visible = false
    scene.add(m, h)
    return { m, h, tilt: (i / SAT_N) * Math.PI + 0.3, speed: 2.4 + i * 0.35, phase: i * 1.05 }
  })

  // snow, kept in a box round the camera so it is everywhere you look
  const SNOW_N = 1500
  const snow = new Sparks(scene, SNOW_N, 0, 0)
  const snowSeed = []
  {
    const white = new THREE.Color(0.75, 0.82, 0.95)
    for (let i = 0; i < SNOW_N; i++) {
      snow.emit(rand(-30, 30), rand(-5, 30), rand(-30, 30), 0, 0, 0, white, rand(0.06, 0.16), 1e9)
      snowSeed.push({ v: rand(0.7, 1.4), w: rand(0, 6) })
    }
  }

  const shockMat = (c) =>
    new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  const shocks = Array.from({ length: 8 }, () => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 80), shockMat(0xffffff))
    m.rotation.x = -Math.PI / 2
    m.visible = false
    scene.add(m)
    return { m, t: 0, life: 1, r: 8, on: false }
  })
  let shockI = 0
  function shockwave(p, color, radius, life = 0.9, y = PLAZA_TOP + 0.05) {
    const s = shocks[shockI++ % shocks.length]
    s.on = true
    s.t = 0
    s.life = life
    s.r = radius
    s.m.position.set(p.x, y, p.z)
    s.m.material.color.copy(color).multiplyScalar(2)
    s.m.visible = true
  }

  const beamU = () => ({ uColor: { value: new THREE.Color() }, uAlpha: { value: 0 }, uTime: { value: 0 } })
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 32, 1, true)
  beamGeo.translate(0, 0.5, 0)
  const beams = Array.from({ length: 3 }, () => {
    const u = beamU()
    const m = new THREE.Mesh(
      beamGeo,
      new THREE.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: FRESNEL_VERT,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor; uniform float uAlpha; uniform float uTime;
          varying vec3 vN; varying vec3 vV; varying vec2 vUv;
          void main() {
            float facing = abs(dot(normalize(vN), normalize(vV)));
            float a = pow(facing, 1.6) * pow(1.0 - vUv.y, 1.3) * uAlpha;
            float streak = 0.7 + 0.3 * sin(vUv.y * 60.0 - uTime * 14.0);
            gl_FragColor = vec4(uColor * a * streak * 2.2, a);
          }
        `,
      }),
    )
    m.visible = false
    scene.add(m)
    return { m, u, t: 0, life: 1, on: false, r: 1 }
  })
  let beamI = 0
  function beam(p, color, height, radius, life) {
    const b = beams[beamI++ % beams.length]
    b.on = true
    b.t = 0
    b.life = life
    b.r = radius
    b.u.uColor.value.copy(color)
    b.m.position.set(p.x, PLAZA_TOP, p.z)
    b.m.scale.set(radius, height, radius)
    b.m.visible = true
  }

  // lightning: a flat jagged ribbon that faces the camera
  const BOLT_PTS = 16
  const bolts = Array.from({ length: 10 }, () => {
    const geo = new THREE.BufferGeometry()
    const pos = new Float32Array(BOLT_PTS * 2 * 3)
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
    const idx = []
    for (let i = 0; i < BOLT_PTS - 1; i++) {
      const a = i * 2
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
    geo.setIndex(idx)
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    )
    m.frustumCulled = false
    m.visible = false
    scene.add(m)
    return { m, pos, t: 0, life: 0.2, on: false }
  })
  let boltI = 0
  let strikeGlow = 0
  const _d = new V3()
  const _s = new V3()
  const _c = new V3()
  let lastZap = 0
  function lightning(from, to, color, width = 0.14, life = 0.24, jag = 0.9) {
    if (time - lastZap > 0.09) {
      lastZap = time
      sfx('zap')
    }
    const b = bolts[boltI++ % bolts.length]
    b.on = true
    b.t = 0
    b.life = life
    b.m.visible = true
    b.m.material.color.copy(color).multiplyScalar(2.5)
    _d.subVectors(to, from)
    const len = _d.length()
    _d.normalize()
    _c.subVectors(camera.position, from).normalize()
    _s.crossVectors(_d, _c).normalize()
    const off = new V3()
    for (let i = 0; i < BOLT_PTS; i++) {
      const k = i / (BOLT_PTS - 1)
      const p = new V3().copy(from).addScaledVector(_d, len * k)
      const amt = Math.sin(Math.PI * k) * jag * (len / 10 + 0.3)
      off.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(amt)
      p.add(off)
      const w = width * (1 - k * 0.6)
      b.pos[i * 6] = p.x - _s.x * w
      b.pos[i * 6 + 1] = p.y - _s.y * w
      b.pos[i * 6 + 2] = p.z - _s.z * w
      b.pos[i * 6 + 3] = p.x + _s.x * w
      b.pos[i * 6 + 4] = p.y + _s.y * w
      b.pos[i * 6 + 5] = p.z + _s.z * w
    }
    b.m.geometry.attributes.position.needsUpdate = true
    strikeGlow = Math.min(1.5, strikeGlow + 0.6)
  }

  // shards of the orb's shell, flung out when it opens
  const SHARD_N = 160
  const shardMesh = new THREE.InstancedMesh(
    new THREE.TetrahedronGeometry(0.13, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    SHARD_N,
  )
  shardMesh.frustumCulled = false
  const shards = Array.from({ length: SHARD_N }, () => ({ on: false, p: new V3(), v: new V3(), r: new V3(), w: new V3(), life: 0, max: 1 }))
  let shardI = 0
  {
    const zero = new THREE.Matrix4().makeScale(0, 0, 0)
    for (let i = 0; i < SHARD_N; i++) {
      shardMesh.setMatrixAt(i, zero)
      shardMesh.setColorAt(i, new THREE.Color(1, 1, 1))
    }
    scene.add(shardMesh)
  }
  function shatter(p, n, speed, A, B, up = 0) {
    for (let k = 0; k < n; k++) {
      const s = shards[shardI++ % SHARD_N]
      const i = shards.indexOf(s)
      s.on = true
      s.p.copy(p)
      s.v.set(rand(-1, 1), rand(-0.2, 1.2) + up, rand(-1, 1)).normalize().multiplyScalar(speed * rand(0.4, 1))
      s.w.set(rand(-9, 9), rand(-9, 9), rand(-9, 9))
      s.r.set(rand(0, 6), rand(0, 6), rand(0, 6))
      s.life = s.max = rand(0.9, 1.8)
      shardMesh.setColorAt(i, (k % 2 ? A : B).clone().multiplyScalar(1.8))
    }
    shardMesh.instanceColor.needsUpdate = true
  }

  // a sphere of light that blows outward on the biggest impacts
  const blastU = { uCol: { value: new THREE.Color() }, uAlpha: { value: 0 } }
  const blast = new THREE.Mesh(
    new THREE.SphereGeometry(1, 40, 24),
    new THREE.ShaderMaterial({
      uniforms: blastU,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: FRESNEL_VERT,
      fragmentShader: /* glsl */ `
        uniform vec3 uCol; uniform float uAlpha;
        varying vec3 vN; varying vec3 vV;
        void main() {
          float f = pow(1.0 - abs(dot(vN, vV)), 2.0);
          gl_FragColor = vec4(uCol * f * uAlpha * 2.0, f * uAlpha);
        }
      `,
    }),
  )
  blast.visible = false
  scene.add(blast)
  const B_ = { t: 0, life: 1, on: false, r: 10 }
  function blastAt(p, color, radius, life) {
    B_.on = true
    B_.t = 0
    B_.life = life
    B_.r = radius
    blast.position.copy(p)
    blastU.uCol.value.copy(color)
    blast.visible = true
  }

  function burst(p, n, speed, cols, size = 0.3, life = 1.2, up = 1) {
    for (let k = 0; k < n; k++) {
      _d.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize()
      const s = speed * rand(0.25, 1)
      sparks.emit(p.x, p.y, p.z, _d.x * s, _d.y * s + up, _d.z * s, pick(cols), size * rand(0.6, 1.4), life * rand(0.6, 1.2))
    }
  }
  function ringBurst(p, n, speed, col, size = 0.25) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2
      sparks.emit(p.x, p.y, p.z, Math.cos(a) * speed, rand(-0.3, 0.3), Math.sin(a) * speed, col, size, rand(0.5, 0.9))
    }
  }

  // ── camera rig ──────────────────────────────────────────────────
  const cam = { pos: new V3(0, 4.6, 12), look: new V3(0, 2, 0), fov: 46, roll: 0 }
  const want = { pos: new V3(0, 4.6, 12), look: new V3(0, 2, 0), fov: 46, roll: 0 }
  let follow = 2.5
  let cut = true
  let trauma = 0

  /** Keep the three pedestals in view on a tall, narrow phone screen. */
  function fitFov(f) {
    const aspect = camera.aspect || 1
    const minAspect = 1.25
    if (aspect >= minAspect) return f
    const h = 2 * Math.atan(Math.tan((f * Math.PI) / 360) * minAspect)
    const v = 2 * Math.atan(Math.tan(h / 2) / aspect)
    return Math.min(100, (v * 180) / Math.PI)
  }

  function orbit(center, radius, angle, height, out) {
    return out.set(center.x + Math.sin(angle) * radius, center.y + height, center.z + Math.cos(angle) * radius)
  }

  // ── mood: the whole world's lighting, eased ─────────────────────
  const mood = { dark: 0, tintAmt: 0, voidAmt: 0, bloom: 0, snow: 1, gold: 0, glitch: 0, speed: 0, aurora: 1, edge: 0 }
  let punch = 0 // a quick zoom-in each time the counter passes a rarity
  let timeScale = 1 // slow motion after the big impacts
  let lastEdge = -1
  const moodWant = { ...mood }
  const tint = new THREE.Color('#ffffff')
  const tintWant = new THREE.Color('#ffffff')
  const GOLD = new THREE.Color('#ffcf6a')
  const BLACK = new THREE.Color('#000000')
  const VOIDC = new THREE.Color('#12001f')
  function resetMood() {
    Object.assign(moodWant, { dark: 0, tintAmt: 0, voidAmt: 0, bloom: 0, snow: 1, glitch: 0, speed: 0, aurora: 1, edge: 0 })
    skyVortex.want = 0
    groundVortex.want = 0
    O.sats = 0
  }

  // ── selection ───────────────────────────────────────────────────
  let selected = 0
  let time = 0

  // ── the cutscenes ───────────────────────────────────────────────
  let cine = null

  function once(c, key, fn) {
    if (c.fired.has(key)) return
    c.fired.add(key)
    fn()
  }

  /**
   * The climbing counter. `p` runs 0..1 and the number climbs on a log
   * scale towards the rarity's "1 in N". Every time it passes another
   * rarity on the way up, the orb flashes, grows and changes colour.
   */
  function climb(c, p, { power = 0, overflow = false } = {}) {
    const tier = c.tier
    const target = c.ti === TIERS.length - 1 ? 1e17 : Math.max(2, shownValue(tier))
    // climbs from "1 in 2" (a coin flip) up to the target
    const v = Math.exp(Math.log(2) + (Math.log(target) - Math.log(2)) * clamp(p))
    // which rarity band is the number in right now
    let band = 0
    for (let i = 1; i < TIERS.length; i++) {
      if (i > c.ti) break
      if (shownValue(TIERS[i]) <= v + 0.5) band = i
    }
    if (p >= 1) band = c.ti === TIERS.length - 1 ? c.ti - 1 : c.ti
    if (band !== c.band) {
      const fresh = band > c.band
      c.band = band
      if (fresh && band > 0) c.bandsPassed++
      const bt = TIERS[band]
      O.wantA.set(bt.colors[0])
      O.wantB.set(bt.colors[1])
      if (fresh && c.level >= 1 && band > 0) {
        // a blink, not a glare: passes come quickly at the top end
        O.flash = Math.min(0.85, Math.max(O.flash, 0.45 + c.level * 0.06))
        if (c.level >= 2) {
          const bc = new THREE.Color(bt.colors[0])
          ringBurst(O.pos, 24 + c.level * 6, 3 + c.level, bc.clone().multiplyScalar(1.5), 0.22)
          shockwave(c.P, bc, 3 + c.level * 1.4, 0.55)
          trauma = Math.min(1.6, trauma + 0.07 + c.level * 0.04)
          punch = Math.min(1.6, punch + 0.6 + c.level * 0.12)
        }
        sfx(c.level >= 2 ? 'bandhit' : 'band', band)
      }
    }
    if (overflow) return
    const bt = TIERS[band]
    const landed = p >= 1
    const text = landed && c.ti !== TIERS.length - 1 ? tier.shown : formatBig(v)
    const name = landed && c.ti !== TIERS.length - 1 ? tier.name : bt.name
    // ticks, faster as it climbs
    if (!landed && time - c.lastTick > 0.075 - p * 0.04) {
      c.lastTick = time
      sfx('tick', p)
    }
    hud.counter({ label: name, text: `1 in ${text}`, color: bt.colors[0], power: power + p * 0.4, final: landed && c.ti !== TIERS.length - 1 })
  }

  /** The 9s that spill out before ???. */
  function overflow(c, k) {
    const n = 17 + Math.floor(k * 30)
    let s = ''
    for (let i = 0; i < n; i++) s += '9'
    s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    hud.counter({ label: '???', text: `1 in ${s}`, color: '#ffffff', power: 1 + k, final: false, overflow: true })
    if (time - c.lastTick > 0.03) {
      c.lastTick = time
      sfx('glitch')
    }
  }

  /** Crack the orb open, with as much fuss as the level calls for. */
  function impact(c, size) {
    const P = c.P
    const A = new THREE.Color(c.tier.colors[0])
    const Bc = new THREE.Color(c.tier.colors[1])
    const W = new THREE.Color(1, 1, 1)
    const at = O.pos.clone()
    O.on = false
    orb.visible = false
    orbHalo.visible = false
    const cols = c.ti === TIERS.length - 1
      ? ['#ff4f4f', '#ffd23f', '#5fff8a', '#4fa8ff', '#c27bff', '#ffffff'].map((h) => new THREE.Color(h).multiplyScalar(1.6))
      : [A.clone().multiplyScalar(1.5), Bc.clone().multiplyScalar(1.5), W]
    shatter(at, 10 + size * 12, 3 + size * 1.6, A, Bc)
    if (size >= 2) {
      // chunks of the plaza thrown up, and time itself slowing down
      const stoneA = new THREE.Color('#9aa3bd')
      const stoneB = new THREE.Color('#5d6684')
      shatter(new V3(P.x, PLAZA_TOP + 0.2, P.z), 8 + size * 7, 5 + size * 1.5, stoneA, stoneB, 2.5)
      timeScale = size >= 5 ? 0.1 : size >= 4 ? 0.16 : size >= 3 ? 0.24 : 0.4
      punch = 1.8
    }
    burst(at, 40 + size * 80, 3 + size * 2.8, cols, 0.24 + size * 0.02, 1 + size * 0.2, 1.2)
    for (let k = 0; k < 1 + Math.min(size, 3); k++) {
      setTimeout(() => shockwave(P, k % 2 ? Bc : A, 4 + size * 3.2 + k * 2, 0.8 + size * 0.15), k * 110)
    }
    if (size >= 1) beam(P, A.clone().lerp(W, 0.3), 8 + size * 14, 0.5 + size * 0.25, 1.4 + size * 0.7)
    if (size >= 3) blastAt(at, size >= 5 ? W : A, 10 + size * 4, 1.2)
    if (size >= 2) for (let k = 0; k < size; k++) lightning(new V3(P.x + rand(-6, 6), 30, P.z + rand(-6, 4)), new V3(P.x + rand(-4, 4), PLAZA_TOP, P.z + rand(-3, 3)), A)
    hud.flash(size >= 4 ? '#ffffff' : c.tier.colors[0], Math.min(1, 0.25 + size * 0.16), 400 + size * 200)
    trauma = Math.min(1.8, trauma + 0.12 + size * 0.24)
    sfx('crack')
    if (size >= 5) sfx('drop')
    else if (size >= 2) sfx('impact', size)
    else if (size >= 1) sfx('boom', size * 0.5)
    if (size >= 2) sfx('thunder')
    if (size === 0) sfx('pop')
    setGem(slots[c.slot], c.ti)
    // a lingering column of motes over the pedestal
    for (let k = 0; k < 30 + size * 40; k++) {
      floaters.emit(P.x + rand(-0.8, 0.8), PLAZA_TOP + rand(0.5, 2.5), P.z + rand(-0.8, 0.8), rand(-0.2, 0.2), rand(0.4, 1.6), rand(-0.2, 0.2), pick(cols), rand(0.1, 0.22), rand(1.5, 3.5))
    }
  }

  function trail(c, n = 6, spread = 0.4) {
    // the camera rides right behind the orb when it falls, so keep the
    // trail thin then, or it fills the lens
    const riding = camera.position.distanceTo(O.pos) < 7
    const count = riding ? Math.ceil(n / 3) : n
    const size = riding ? 0.5 : 1
    const A = O.A.clone().multiplyScalar(1.3)
    for (let k = 0; k < count; k++) {
      sparks.emit(O.pos.x + rand(-spread, spread), O.pos.y + rand(-spread, spread), O.pos.z + rand(-spread, spread), rand(-0.5, 0.5), rand(1, 3), rand(-0.5, 0.5), k % 2 ? A : O.B, rand(0.18, 0.4) * O.scale * size, rand(0.4, 0.9))
    }
  }

  // which side of the plaza the camera swings round to
  const side = (c) => (c.P.x > 0.5 ? -1 : c.P.x < -0.5 ? 1 : pick([-1, 1]))

  // camera framing a pedestal, used to start and end most cutscenes
  function slotView(x, out, look) {
    out.set(x * 0.55, 3.5, 7.4)
    look.set(x * 0.85, 2.4, 0)
  }

  const LEVELS = [
    // ── 0: a pop and a crack ───────────────────────────────────
    {
      dur: 1.6,
      reveal: 1.05,
      run(c, t) {
        const P = c.P
        O.on = t < 0.95
        const s = t < 0.3 ? backOut(seg(t, 0, 0.3)) : 1 + Math.max(0, t - 0.7) * 0.7
        O.pos.set(P.x + Math.sin(t * 40) * 0.03 * seg(t, 0.5, 0.95), P.y, P.z)
        O.scale = Math.max(0.01, s)
        O.glow = 0.4 + t * 0.6
        O.spin = 3
        O.aura = 0
        O.rings = 0
        once(c, 'pop', () => sfx('pop'))
        climb(c, ease(seg(t, 0.08, 0.8)))
        slotView(P.x, want.pos, want.look)
        want.pos.z -= t * 1.2
        want.pos.y -= t * 0.4
        want.look.copy(P)
        want.fov = 44
        follow = 4
        if (t >= 0.95) once(c, 'open', () => impact(c, 0))
      },
    },
    // ── 1: it rises and spins, the camera leans round ─────────
    {
      dur: 3.0,
      reveal: 2.35,
      run(c, t) {
        const P = c.P
        O.on = t < 2.25
        const appear = backOut(seg(t, 0, 0.35))
        const rise = ease(seg(t, 0.35, 1.85))
        const drop = easeIn(seg(t, 1.95, 2.25))
        O.pos.set(P.x, P.y + 1.4 * rise - 1.4 * drop, P.z)
        O.scale = Math.max(0.01, appear) * (1 + 0.25 * rise)
        O.glow = 0.5 + rise * 0.9
        O.spin = 2 + rise * 7
        O.aura = 0.45 * seg(t, 0.4, 1.1)
        O.rings = 0.5 * rise
        once(c, 'pop', () => sfx('pop'))
        once(c, 'wh', () => sfx('whoosh', 1.6))
        climb(c, ease(seg(t, 0.3, 2.1)))
        const sd = c.side
        orbit(O.pos, lerp(6.2, 4.2, ease(seg(t, 0, 2.1))), sd * 0.7 * ease(seg(t, 0.1, 2.2)), lerp(1.2, 0.5, rise), want.pos)
        want.look.copy(O.pos)
        want.fov = 44
        follow = 3.5
        if (t >= 2.25) once(c, 'open', () => impact(c, 1))
      },
    },
    // ── 2: the sky turns, a circling camera, a slam ──────────
    {
      dur: 5.4,
      reveal: 4.25,
      run(c, t) {
        const P = c.P
        const sd = c.side
        hud.cinema(t < 4.8)
        moodWant.edge = t < 4.4 ? 0.5 : 0
        groundVortex.c.set(P.x, PLAZA_TOP + 0.06, P.z)
        groundVortex.radius = 4.5
        groundVortex.spin = 1.3
        groundVortex.want = t > 0.4 && t < 3.9 ? 0.9 : 0
        O.sats = t > 1.0 ? 3 : 0
        for (const lt of [2.6, 3.35]) {
          if (t > lt) {
            once(c, 'l' + lt, () => {
              lightning(new V3(P.x + rand(-7, 7), 28, P.z + rand(-8, 2)), new V3(P.x + rand(-5, 5), PLAZA_TOP, P.z + rand(-4, 3)), O.A)
              sfx('thunder')
            })
          }
        }
        moodWant.tintAmt = t < 4.6 ? 0.5 : 0
        moodWant.dark = t < 4.6 ? 0.35 : 0
        moodWant.bloom = t < 4.6 ? 0.5 : 0
        O.on = t < 4.0
        const appear = backOut(seg(t, 0, 0.4))
        const rise = ease(seg(t, 0.4, 2.7))
        const slam = easeIn(seg(t, 3.7, 4.0))
        O.pos.set(P.x, P.y + 3.0 * rise - 3.0 * slam + Math.sin(t * 3) * 0.08 * rise, P.z)
        const pulse = Math.sin(t * (6 + t * 5)) * 0.05 * rise
        O.scale = Math.max(0.01, appear) * (1 + 0.3 * rise + c.bandsPassed * 0.05 + pulse)
        O.glow = 0.6 + rise * 1.4
        O.spin = 3 + rise * 10
        O.aura = 0.9 * seg(t, 0.5, 1.8)
        O.rings = rise
        once(c, 'pop', () => sfx('pop'))
        once(c, 'riser', () => sfx('riser', 3.4))
        if (t > 3.0) once(c, 'f1', () => (O.flash = 1))
        if (t > 3.3) once(c, 'f2', () => (O.flash = 1))
        if (t > 3.5) once(c, 'f3', () => (O.flash = 1.2))
        if (t > 3.7) once(c, 'wh', () => sfx('whoosh', 0.4))
        if (t > 0.4) once(c, 'sub', () => sfx('sub', 2))
        climb(c, Math.pow(seg(t, 0.5, 3.55), 1.3), { power: 0.3 })
        if (t > 2 && t < 3.7) trauma = Math.max(trauma, 0.12 + seg(t, 2, 3.7) * 0.25)
        if (t < 1.6) {
          want.pos.set(P.x + sd * 1.6, 1.3, P.z + 4.6)
          want.look.copy(O.pos)
          want.fov = 50
          follow = 3
        } else if (t < 3.7) {
          const k = ease(seg(t, 1.6, 3.7))
          orbit(O.pos, lerp(5, 3.4, k), sd * (0.3 + k * Math.PI * 1.15), lerp(0.9, -0.3, k), want.pos)
          want.look.copy(O.pos)
          want.fov = lerp(50, 42, k)
          follow = 4
        } else {
          once(c, 'cut', () => {
            cut = true
          })
          want.pos.set(P.x + sd * 5, 1.0, P.z + 6.2)
          want.look.set(P.x, P.y + 0.4, P.z)
          want.fov = 56
          follow = 1.2
        }
        if (t >= 4.0) once(c, 'open', () => impact(c, 2))
      },
    },
    // ── 3: a falling star, lightning, a swirl, a huge impact ─
    {
      dur: 8.4,
      reveal: 6.55,
      run(c, t) {
        const P = c.P
        const sd = c.side
        const S = c.S
        const H = c.H
        hud.cinema(t < 7.6)
        moodWant.edge = t < 6.6 ? 0.8 : 0
        skyVortex.c.copy(S)
        skyVortex.radius = 16
        skyVortex.spin = 0.9
        skyVortex.want = t > 0.5 && t < 3.4 ? 1.2 : 0
        groundVortex.c.set(P.x, PLAZA_TOP + 0.06, P.z)
        groundVortex.radius = 6
        groundVortex.spin = 1.6
        groundVortex.want = t > 3.2 && t < 6.0 ? 1.1 : 0
        O.sats = t > 3.3 && t < 6.2 ? 4 : 0
        moodWant.dark = t < 6.8 ? 0.62 : 0
        moodWant.tintAmt = t < 6.8 ? 0.75 : 0
        moodWant.bloom = t < 6.8 ? 0.9 : 0.3
        moodWant.snow = t < 6.2 ? 2.6 : 1
        moodWant.aurora = t < 6.8 ? 0.2 : 1
        once(c, 'heart', () => sfx('heart'))
        if (t > 0.9) once(c, 'heart2', () => sfx('heart'))
        if (t > 0.8) once(c, 'braam', () => sfx('braam', 0))
        if (t > 3.3) once(c, 'sub', () => sfx('sub', 3))

        // the orb, first as a star high in the sky, then coming down
        O.on = t > 0.8 && t < 6.2
        if (t < 3.3) {
          const k = ease(seg(t, 0.8, 3.3))
          O.pos.lerpVectors(S, H, k)
          O.pos.y += Math.sin(k * Math.PI) * 4
          O.scale = lerp(0.7, 1.2, k)
          O.halo = lerp(4, 1.3, k)
          O.glow = 2
          O.aura = 0.6 * k
          O.rings = k
          if (t > 0.8) trail(c, 8, 0.25)
        } else if (t < 5.8) {
          const k = seg(t, 3.3, 5.8)
          O.pos.copy(H)
          O.pos.y += Math.sin(t * 2.2) * 0.25
          O.scale = 1.2 + c.bandsPassed * 0.045 + Math.sin(t * (8 + k * 14)) * 0.06 * k
          O.halo = 1.4 + k
          O.glow = 1.6 + k * 1.4
          O.aura = 1 + k * 0.4
          O.rings = 1.2
          O.spin = 6 + k * 14
          if (k > 0.6 && Math.random() < 0.08) O.flash = Math.max(O.flash, 0.8)
        } else {
          const k = easeIn(seg(t, 5.8, 6.2))
          O.pos.lerpVectors(H, P, k)
          trail(c, 10, 0.3)
        }
        once(c, 'whoosh', () => sfx('whoosh', 2.5))
        if (t > 1.0) once(c, 'riser', () => sfx('riser', 4.8))
        for (const lt of [1.4, 2.2, 2.9, 3.6, 4.6, 5.3]) {
          if (t > lt) {
            once(c, 'l' + lt, () => {
              lightning(new V3(P.x + rand(-10, 10), 34, P.z + rand(-12, 2)), new V3(P.x + rand(-7, 7), PLAZA_TOP, P.z + rand(-5, 4)), O.A)
              sfx('thunder')
              trauma = Math.min(1.5, trauma + 0.15)
            })
          }
        }
        climb(c, Math.pow(seg(t, 1.0, 5.75), 1.4), { power: 0.6 })
        if (t > 3.3 && t < 5.8) trauma = Math.max(trauma, 0.1 + seg(t, 3.3, 5.8) * 0.4)

        // the camera
        if (t < 0.9) {
          const k = ease(seg(t, 0, 0.9))
          slotView(P.x, _c, _d)
          want.pos.lerpVectors(_c, new V3(P.x + sd * 3, 1.5, 9), k)
          want.look.lerpVectors(_d, S, k)
          want.fov = 52
          follow = 3
        } else if (t < 2.0) {
          want.pos.set(P.x + sd * 3, 1.5, 9)
          want.look.copy(O.pos)
          want.fov = 48
          follow = 5
        } else if (t < 3.3) {
          once(c, 'cut1', () => (cut = true))
          const a = sd * (0.5 + (t - 2) * 0.5)
          orbit(O.pos, 6.5, a, 2.6, want.pos)
          want.look.copy(O.pos)
          want.fov = 54
          follow = 8
        } else if (t < 5.8) {
          const k = seg(t, 3.3, 5.8)
          const a = sd * (1.1 + Math.pow(k, 1.3) * Math.PI * 2.1)
          orbit(O.pos, lerp(6, 3.4, ease(k)), a, Math.sin(k * 5.4) * 1.8 + 0.4, want.pos)
          want.look.copy(O.pos)
          want.fov = lerp(50, 40, k)
          want.roll = Math.sin(k * 6) * 0.12
          follow = 5
        } else {
          once(c, 'cut2', () => (cut = true))
          want.pos.set(P.x + sd * 4.6, 0.95, P.z + 5.6)
          want.look.set(P.x, P.y + 1.6, P.z)
          want.fov = 60
          want.roll = 0
          follow = t > 6.4 ? 0.8 : 6
        }
        if (t >= 6.2) once(c, 'open', () => impact(c, 3))
      },
    },
    // ── 4: the world goes black and the camera falls with it ─
    {
      dur: 10.4,
      reveal: 8.35,
      run(c, t) {
        const P = c.P
        const sd = c.side
        const A = c.A4
        const H = c.H
        hud.cinema(t < 9.6)
        moodWant.edge = t < 8.3 ? 1 : 0
        skyVortex.c.copy(A)
        skyVortex.radius = 20
        skyVortex.spin = 1.1
        skyVortex.want = t > 0.4 && t < 4.2 ? 1.4 : 0
        groundVortex.c.set(P.x, PLAZA_TOP + 0.06, P.z)
        groundVortex.radius = 7.5
        groundVortex.spin = 2
        groundVortex.want = t > 4.0 && t < 7.8 ? 1.3 : 0
        O.sats = t > 1.1 && t < 7.9 ? 5 : 0
        moodWant.voidAmt = t < 8.2 ? 0.85 : 0
        moodWant.dark = t < 8.2 ? 0.8 : 0
        moodWant.tintAmt = t < 8.2 ? 0.55 : 0
        moodWant.bloom = t < 8.2 ? 1.2 : 0.3
        moodWant.snow = t < 7.9 ? (t < 4.2 ? -7 : -2) : 1
        moodWant.aurora = t < 8.2 ? 0 : 1
        moodWant.speed = t > 1.1 && t < 4.2 ? 1 : 0
        once(c, 'heart', () => sfx('heart'))
        once(c, 'mute', () => music(0, 0.3))
        if (t > 0.6) once(c, 'braam', () => sfx('braam', 1))
        if (t > 1.1) once(c, 'sub1', () => sfx('sub', 4))
        if (t > 4.2) once(c, 'sub2', () => {
          sfx('sub', 4)
          sfx('braam', 2)
        })

        O.on = t > 0.9 && t < 7.9
        if (t < 4.2) {
          const k = seg(t, 1.1, 4.2)
          const fall = k < 0.85 ? easeIn(k / 0.85) * 0.92 : 0.92 + easeOut((k - 0.85) / 0.15) * 0.08
          O.pos.lerpVectors(A, H, fall)
          O.scale = 1.2
          O.halo = 1.8
          O.glow = 2
          O.aura = 1.2
          O.rings = 1.2
          O.spin = 10
          if (t > 1.1) trail(c, 12, 0.35)
        } else if (t < 7.5) {
          const k = seg(t, 4.2, 7.5)
          O.pos.copy(H)
          O.pos.y += Math.sin(t * 2.6) * 0.3
          O.scale = 1.25 + c.bandsPassed * 0.045 + Math.sin(t * (10 + k * 20)) * 0.06 * k
          O.glow = 1.8 + k * 0.5
          O.halo = 1.6 + k * 1.2
          O.aura = 1.4 + k * 0.4
          O.rings = 1.4
          O.spin = 12 + k * 18
          if (Math.random() < 0.05 + k * 0.25) O.flash = Math.max(O.flash, 0.7 + k * 0.5)
          if (Math.random() < 0.06 + k * 0.12) {
            const to = new V3(P.x + rand(-5, 5), PLAZA_TOP, P.z + rand(-4, 4))
            lightning(O.pos, to, O.A, 0.08, 0.16, 0.6)
          }
          moodWant.glitch = k > 0.4 ? k * 0.35 : 0
        } else {
          const k = easeIn(seg(t, 7.5, 7.9))
          O.pos.lerpVectors(H, P, k)
          trail(c, 14, 0.3)
          moodWant.glitch = 0
        }
        once(c, 'wh', () => sfx('whoosh', 3.2))
        if (t > 1.1) once(c, 'riser', () => sfx('riser', 6.2))
        climb(c, Math.pow(seg(t, 1.2, 7.4), 1.35), { power: 0.8 })
        if (t > 4.2 && t < 7.5) trauma = Math.max(trauma, 0.15 + seg(t, 4.2, 7.5) * 0.5)

        if (t < 1.1) {
          const k = ease(seg(t, 0, 1.1))
          slotView(P.x, _c, _d)
          want.pos.lerpVectors(_c, new V3(P.x + sd * 2.5, 60, 6), easeIn(k))
          want.look.lerpVectors(_d, A, k)
          want.fov = lerp(48, 70, k)
          follow = 6
        } else if (t < 4.2) {
          // falling alongside the orb, turning slowly round it
          once(c, 'cut1', () => (cut = true))
          const k = seg(t, 1.1, 4.2)
          const a = sd * (0.3 + k * 4.2)
          orbit(O.pos, 3.4, a, 3.6 - k * 1.2, want.pos)
          want.look.set(O.pos.x, O.pos.y - 3.2, O.pos.z)
          want.fov = lerp(72, 56, k)
          want.roll = Math.sin(t * 1.4) * 0.38
          follow = 14
        } else if (t < 7.5) {
          const k = seg(t, 4.2, 7.5)
          const a = sd * (1 + Math.pow(k, 1.2) * Math.PI * 3.2)
          orbit(O.pos, Math.max(lerp(6.4, 4.2, ease(k)), O.scale * 2.4 + 1.4), a, Math.sin(k * 7) * 2.4 + 0.3, want.pos)
          want.look.copy(O.pos)
          want.fov = lerp(52, 40, k)
          want.roll = Math.sin(k * 9) * 0.18
          follow = 6
        } else {
          once(c, 'cut2', () => (cut = true))
          want.pos.set(P.x + sd * 4.2, 0.85, P.z + 5.2)
          want.look.set(P.x, P.y + 2, P.z)
          want.fov = 62
          want.roll = 0
          follow = t > 8.2 ? 0.7 : 6
        }
        if (t >= 7.9) once(c, 'open', () => impact(c, 4))
      },
    },
    // ── 5: ??? ───────────────────────────────────────────────
    {
      dur: 14.2,
      reveal: 11.1,
      run(c, t) {
        const P = c.P
        const sd = c.side
        const A = c.A5
        const H = c.H
        // the three rarest share this cutscene, each with its own twist:
        // ??? goes rainbow and breaks the counter, VOID swallows the light,
        // CELESTIAL turns the sky to gold and rains stars
        const key = c.tier.key
        const secret = key === 'secret'
        hud.cinema(t < 13.2)
        moodWant.edge = t < 10.4 ? 1.2 : 0
        skyVortex.c.copy(A)
        skyVortex.radius = 30
        skyVortex.spin = 0.8 + seg(t, 1.2, 6.8) * 1.4
        skyVortex.want = t > 1.2 && t < 6.8 ? 1.6 : 0
        groundVortex.c.set(P.x, PLAZA_TOP + 0.06, P.z)
        groundVortex.radius = 10
        groundVortex.spin = 1.5 + seg(t, 6.8, 9.9) * 3
        groundVortex.want = t > 6.4 && t < 10.3 ? 1.6 : 0
        O.sats = t > 2.6 && t < 10.4 ? 6 : 0
        // pillars of lightning from the sky while it hangs there
        if (t > 6.8 && t < 9.9 && Math.random() < 0.06) {
          lightning(new V3(P.x + rand(-12, 12), 40, P.z + rand(-12, 4)), new V3(P.x + rand(-8, 8), PLAZA_TOP, P.z + rand(-6, 5)), O.B, 0.18, 0.22, 1)
          if (Math.random() < 0.4) sfx('thunder')
        }
        moodWant.voidAmt = t < 10.4 ? 1 : 0
        moodWant.dark = t < 10.4 ? 1 : 0
        moodWant.tintAmt = 0
        moodWant.aurora = t < 10.4 ? 0 : 1
        moodWant.bloom = t < 10.4 ? 1.5 : 0.6
        moodWant.snow = t < 1.4 ? 0.2 : t < 6.8 ? -12 : t < 10.4 ? -3 : 0.6
        moodWant.speed = t > 2.6 && t < 6.8 ? 1 : 0
        O.rainbow = secret
        if (key === 'void' && t < 10.4) {
          moodWant.bloom = 0.9
          moodWant.snow = -2
        }
        if (key === 'celestial' && t > 6.8 && t < 10.4) moodWant.gold = seg(t, 6.8, 10.4) * 0.4
        if (key === 'celestial' && t > 2.6 && t < 10.4) {
          for (let n = 0; n < 1; n++) {
            floaters.emit(O.pos.x + rand(-14, 14), O.pos.y + rand(6, 14), O.pos.z + rand(-10, 6), 0, rand(-8, -5), 0, new THREE.Color('#ffe9a8'), rand(0.08, 0.14), 2)
          }
        }
        once(c, 'mute', () => music(0, 0.3))
        once(c, 'h0', () => sfx('heart'))
        if (t > 0.8) once(c, 'h1', () => sfx('heart'))
        if (t > 1.5) once(c, 'h2', () => sfx('heart'))
        if (t > 1.4) once(c, 'glint', () => {
          sfx('reveal', 0)
          sfx('braam', 3)
        })
        if (t > 2.6) once(c, 'fall', () => sfx('sub', 5))
        if (t > 6.8) once(c, 'hang', () => {
          sfx('braam', 4)
          sfx('sub', 5)
        })

        O.on = t > 1.4 && t < 10.4
        if (t < 2.6) {
          O.pos.copy(A)
          O.scale = 1
          O.halo = 6
          O.glow = 2.4
          O.aura = 0.3
          O.rings = 0.4
        } else if (t < 6.8) {
          const k = seg(t, 2.6, 6.8)
          const fall = k < 0.82 ? easeIn(k / 0.82) * 0.9 : 0.9 + easeOut((k - 0.82) / 0.18) * 0.1
          O.pos.lerpVectors(A, H, fall)
          O.scale = 1.2 + c.bandsPassed * 0.03
          O.halo = 1.6
          O.glow = 1.9
          O.aura = 1.5
          O.rings = 1.5
          O.spin = 14
          trail(c, 16, 0.45)
          if (Math.random() < 0.12) {
            _d.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(3, 6))
            lightning(O.pos, O.pos.clone().add(_d), O.A, 0.05, 0.12, 0.5)
          }
        } else if (t < 9.9) {
          const k = seg(t, 6.8, 9.9)
          O.pos.copy(H)
          O.pos.y += Math.sin(t * 3) * 0.3
          const shake = k > 0.88 ? 0.12 : 0
          O.pos.x += rand(-shake, shake)
          O.pos.z += rand(-shake, shake)
          O.scale = 1.3 + c.bandsPassed * 0.035 + k * 0.45 + Math.sin(t * (12 + k * 30)) * 0.06 * k
          O.glow = 1.8 + k * 0.6
          O.halo = 2 + k * 3
          O.aura = 1.6 + k * 0.6
          O.rings = 1.8
          O.spin = 16 + k * 30
          if (Math.random() < 0.08 + k * 0.4) O.flash = Math.max(O.flash, 0.6 + k * 0.8)
          if (Math.random() < 0.1 + k * 0.3) {
            const to = new V3(P.x + rand(-6, 6), PLAZA_TOP, P.z + rand(-5, 5))
            lightning(O.pos, to, O.A, 0.1, 0.14, 0.7)
          }
          moodWant.glitch = k * 0.7
        } else {
          const k = easeIn(seg(t, 9.9, 10.4))
          O.pos.lerpVectors(H, P, k)
          trail(c, 20, 0.5)
          moodWant.glitch = 0.2
        }
        if (t > 2.6) once(c, 'wh', () => sfx('whoosh', 4.2))
        if (t > 2.6) once(c, 'riser', () => sfx('riser', 7.2))

        // the counter: climbs through everything, spills 9s, becomes ???
        if (t > 2.7 && t < 8.8) climb(c, Math.pow(seg(t, 2.7, 8.8), 1.25), { power: 1 })
        else if (!secret && t >= 8.8) climb(c, 1, { power: 1 })
        else if (t >= 8.8 && t < 9.6) {
          climb(c, 1, { overflow: true })
          overflow(c, seg(t, 8.8, 9.6))
        } else if (t >= 9.6 && t < 10.4) {
          once(c, 'qqq', () => {
            hud.counter({ label: '???', text: '1 in ???', color: '#ffffff', power: 2.2, final: false, mystery: true })
            sfx('glitch')
            sfx('bandhit', 14)
            sfx('thunder')
            hud.flash('#ffffff', 0.5, 300)
            trauma = Math.min(1.8, trauma + 0.5)
          })
        }
        if (t > 6.8 && t < 9.9) trauma = Math.max(trauma, 0.2 + seg(t, 6.8, 9.9) * 0.8)

        // the camera
        if (t < 1.4) {
          const k = ease(seg(t, 0, 1.4))
          slotView(P.x, _c, _d)
          want.pos.lerpVectors(_c, new V3(P.x + sd * 1.5, 2.4, 9.5), k)
          want.look.lerpVectors(_d, new V3(P.x, 80, -24), k)
          want.fov = 50
          follow = 3
        } else if (t < 2.6) {
          // fly up to meet the light
          const k = ease(seg(t, 1.4, 2.6))
          _c.set(P.x + sd * 1.5, 2.4, 9.5)
          want.pos.lerpVectors(_c, new V3(A.x + sd * 4, A.y + 1.5, A.z + 4), k)
          want.look.copy(A)
          want.fov = lerp(50, 66, k)
          follow = 7
        } else if (t < 6.8) {
          // falling alongside it from the edge of space, spinning round
          const k = seg(t, 2.6, 6.8)
          const a = sd * (0.8 + k * 6.4)
          orbit(O.pos, 4.2 + Math.sin(k * 9) * 0.8, a, 1.6 - k * 0.8, want.pos)
          want.look.set(O.pos.x, O.pos.y - 1.5 - k * 2, O.pos.z)
          want.fov = lerp(66, 58, k)
          want.roll = Math.sin(t * 1.7) * 0.45
          follow = 14
        } else if (t < 9.9) {
          const k = seg(t, 6.8, 9.9)
          const a = sd * (1 + Math.pow(k, 1.4) * Math.PI * 4.2)
          orbit(O.pos, Math.max(lerp(8, 5.2, ease(k)), O.scale * 2.4 + 1.6), a, Math.sin(k * 8) * 2.6 + 0.5, want.pos)
          want.look.copy(O.pos)
          want.fov = lerp(54, 38, k)
          want.roll = Math.sin(k * 10) * 0.22
          follow = 6
        } else {
          once(c, 'cut', () => (cut = true))
          want.pos.set(P.x + sd * 3.6, 0.8, P.z + 4.9)
          want.look.set(P.x, P.y + 3.6, P.z)
          want.fov = 64
          want.roll = 0
          follow = 6
        }

        if (t >= 10.4) {
          once(c, 'open', () => {
            impact(c, 5)
            hud.flash('#ffffff', 1, 1200)
            moodWant.gold = 1
            setTimeout(() => {
              moodWant.gold = 0
            }, 5000)
          })
          // a long slow orbit, with light falling like confetti
          const k = seg(t, 10.4, 14.2)
          orbit(P, lerp(8.5, 9.5, k), sd * (0.5 - k * 1.2), lerp(2.6, 3.4, k), want.pos)
          want.look.set(P.x, P.y + 1.2, P.z)
          want.fov = 52
          follow = t < 10.9 ? 4 : 1.4
          if (t < 13.4) {
            for (let n = 0; n < 4; n++) {
              floaters.emit(P.x + rand(-9, 9), rand(9, 14), P.z + rand(-8, 6), rand(-0.3, 0.3), rand(-2.4, -1.2), rand(-0.3, 0.3), new THREE.Color().setHSL(Math.random(), 1, 0.6).multiplyScalar(1.6), rand(0.12, 0.26), rand(3, 5))
            }
          }
        }
      },
    },
  ]

  function startCine(slot, ti) {
    if (cine) endCine()
    const tier = TIERS[ti]
    const x = SLOT_X[slot]
    const P = new V3(x, ORB_REST, 0)
    slots[slot].busy = true
    slots[slot].ghost.visible = false
    slots[slot].gem.visible = false
    slots[slot].gemHalo.visible = false
    slots[slot].tag.visible = false
    O.on = false
    O.flash = 0
    O.halo = 1
    O.rainbow = false
    O.scale = 0.01
    O.pos.copy(P)
    O.wantA.set('#e8f2ff')
    O.wantB.set('#88b8ff')
    O.A.copy(O.wantA)
    O.B.copy(O.wantB)
    tintWant.set(tier.colors[0])
    const lv = tier.level
    const c = {
      slot,
      ti,
      tier,
      level: lv,
      def: LEVELS[lv],
      P,
      t: 0,
      fired: new Set(),
      band: 0,
      bandsPassed: 0,
      lastTick: 0,
      revealed: false,
      resolve: null,
      side: 1,
      S: new V3(x + rand(-6, 6), 40, -26),
      H: new V3(x, ORB_REST + (lv >= 5 ? 6.5 : lv >= 4 ? 5 : 4), 0),
      A4: new V3(x, 70, 0),
      A5: new V3(x, 130, -30),
    }
    c.side = side(c)
    if (lv >= 3) tintWant.lerp(BLACK, 0.2)
    if (lv >= 3) music(0, 0.4)
    O.sats = 0
    skyVortex.want = 0
    groundVortex.want = 0
    if (lv >= 1) shockwave(P, new THREE.Color('#bfe6ff'), 2.5 + lv, 0.7)
    cine = c
    return new Promise((resolve) => {
      c.resolve = resolve
    })
  }

  // ── mutations: something hits the orb just before it opens ─────
  const MUT_HOLD = 1.6
  function mutation(c) {
    const t0 = c.def.reveal - 0.35
    if (c.t < t0) return
    const m = c.mut
    const col = new THREE.Color(m.color)
    const target = O.on ? O.pos.clone() : c.P.clone()
    once(c, 'mut', () => {
      // a bolt out of the sky, slow motion, the orb takes the colour
      for (let k = 0; k < 3; k++) {
        lightning(new V3(target.x + rand(-4, 4), target.y + 30, target.z + rand(-4, 2)), target, col, 0.22, 0.5, 1.1)
      }
      shockwave(c.P, col, 9, 1.1)
      shatter(target, 50, 9, col, new THREE.Color('#ffffff'), 2)
      burst(target, 120, 10, [col, new THREE.Color('#ffffff')], 0.3, 1.4, 1.5)
      blastAt(target, col, 4, 0.6)
      hud.flash(m.color, 0.7, 500)
      hud.counter({ label: 'MUTATION!', text: m.name, color: m.color, power: 2, final: true })
      trauma = Math.min(1.8, trauma + 0.9)
      punch = 1
      timeScale = 0.2
      sfx('mutate')
    })
    // after the hit: crackling, recoloured, glitching orb
    O.wantA.copy(col)
    O.wantB.copy(col).multiplyScalar(0.5)
    O.rainbow = false
    if (c.t < t0 + MUT_HOLD) {
      if (Math.random() < 0.25) {
        _d.set(rand(-1, 1), rand(-0.2, 1), rand(-1, 1)).normalize().multiplyScalar(rand(2, 5))
        lightning(target, target.clone().add(_d), col, 0.07, 0.14, 0.6)
      }
      moodWant.glitch = m.key === 'glitch' ? 0.9 : 0.25
      O.flash = Math.max(O.flash, 0.3)
    }
  }

  function endCine() {
    const c = cine
    if (!c) return
    if (!c.revealed) {
      c.revealed = true
      if (!c.fired.has('open')) setGem(slots[c.slot], c.ti)
      c.resolve?.()
    }
    slots[c.slot].busy = false
    slots[c.slot].tag.visible = true
    O.on = false
    O.rainbow = false
    if (c.level >= 3) music(1, 2.5)
    hud.cinema(false)
    hud.speed(0)
    resetMood()
    want.roll = 0
    cine = null
  }

  // ── the frame ───────────────────────────────────────────────────
  const tmpCol = new THREE.Color()
  const shakeOff = new V3()
  const _m = new THREE.Matrix4()
  const _q = new THREE.Quaternion()
  const _e = new THREE.Euler()
  const _sc = new V3()

  function update(realDt) {
    // slow motion after a big impact, easing back to normal
    const dt = realDt * timeScale
    timeScale += (1 - timeScale) * Math.min(1, realDt * 1.4)
    punch = Math.max(0, punch - realDt * 3.5)
    time += dt

    // the cutscene, or the idle camera
    if (cine) {
      cine.t += dt
      cine.def.run(cine, cine.t)
      if (cine.mut) mutation(cine)
      if (!cine.revealed && cine.t >= cine.def.reveal + (cine.mut ? MUT_HOLD : 0)) {
        cine.revealed = true
        hud.counter(null)
        cine.resolve()
      }
      if (cine && cine.t >= cine.def.dur + (cine.mut ? MUT_HOLD : 0)) endCine()
    } else {
      const sx = SLOT_X[selected]
      want.pos.set(sx * 0.32 + Math.sin(time * 0.17) * 0.8, 4.4 + Math.sin(time * 0.23) * 0.25, 11.6)
      want.look.set(sx * 0.4, 2.0, 0)
      want.fov = 46
      want.roll = 0
      follow = 2
    }

    // mood, eased
    const mk = 1 - Math.exp(-dt * 2.2)
    for (const k in mood) mood[k] += (moodWant[k] - mood[k]) * (k === 'gold' ? 1 - Math.exp(-dt * 0.9) : mk)
    tint.lerp(tintWant, mk)
    const dim = 1 - mood.dark * 0.85
    for (const k of ['top', 'mid', 'bot']) {
      const u = skyU[k === 'top' ? 'uTop' : k === 'mid' ? 'uMid' : 'uBot']
      u.value.copy(BASE_SKY[k]).lerp(tmpCol.copy(tint).multiplyScalar(k === 'mid' ? 0.55 : 0.28), mood.tintAmt)
      u.value.multiplyScalar(Math.max(0.05, dim))
      u.value.lerp(k === 'top' ? BLACK : VOIDC, mood.voidAmt)
      u.value.lerp(tmpCol.copy(GOLD).multiplyScalar(k === 'mid' ? 0.6 : 0.3), mood.gold * 0.6)
    }
    fog.color.copy(skyU.uMid.value)
    hemi.intensity = (1.0 * dim + strikeGlow * 0.5 + mood.gold * 0.8) * (1 - mood.voidAmt * 0.6)
    moon.intensity = 1.5 * dim + strikeGlow * 0.9
    warm.intensity = 40 * (1 - mood.dark * 0.7) + mood.gold * 60
    starU.uTime.value = time
    skyU.uTime.value = time
    skyU.uNeb.value = 1 - mood.voidAmt * 0.7
    starU.uBright.value = 1 + mood.voidAmt * 0.8 + mood.dark * 0.4
    auroraU.uTime.value = time
    auroraU.uAlpha.value = mood.aurora
    bloom.strength = 0.65 + mood.bloom * 0.25 + mood.gold * 0.3
    hud.glitch(mood.glitch)
    hud.speed(mood.speed)
    strikeGlow = Math.max(0, strikeGlow - dt * 4)

    runeInner.rotation.y = time * 0.08
    runeMat.opacity = 0.65 + Math.sin(time * 1.3) * 0.2

    // twinkling tree
    for (let i = 0; i < BULB_N; i += 1) {
      const tw = 0.55 + 0.45 * Math.sin(time * 2.2 + i * 1.7)
      bulbs.setColorAt(i, tmpCol.copy(bulbBase[i]).multiplyScalar(tw))
    }
    bulbs.instanceColor.needsUpdate = true
    star.rotation.y = time * 0.8
    starHalo.scale.setScalar(4.6 + Math.sin(time * 2) * 0.5)
    lamps.forEach((l, i) => (l.material.opacity = 0.55 + Math.sin(time * 3 + i * 2.1) * 0.08 + Math.random() * 0.05))

    // pedestals
    slots.forEach((s) => {
      const sel = s.i === selected && !cine
      s.floorMat.opacity += ((sel ? 0.75 + Math.sin(time * 4) * 0.2 : 0) - s.floorMat.opacity) * Math.min(1, dt * 8)
      s.pulse = Math.max(0, s.pulse - dt * 2.5)
      const base = s.tier >= 0 ? new THREE.Color(TIERS[s.tier].colors[0]) : new THREE.Color('#5fd8ff')
      s.ringMat.color.copy(base).multiplyScalar(1.6 + s.pulse * 3)
      s.ring.scale.setScalar(1 + s.pulse * 0.25)
      s.ghost.position.y = ORB_REST + Math.sin(time * 1.6 + s.i) * 0.08
      s.ghost.rotation.y = time
      s.ghost.material.uniforms.uAlpha.value = sel ? 0.9 : 0.5
      if (s.gem.visible) {
        s.gem.position.y = ORB_REST + 0.05 + Math.sin(time * 1.4 + s.i) * 0.1
        s.gem.rotation.y = time * 1.2
        s.gem.rotation.x = Math.sin(time * 0.7) * 0.3
        s.gemHalo.position.copy(s.gem.position)
        if (s.tier >= 9 && Math.random() < 0.3) {
          floaters.emit(s.x + rand(-0.5, 0.5), ORB_REST - 0.3, rand(-0.5, 0.5), 0, rand(0.3, 0.9), 0, s.gem.material.color, rand(0.06, 0.12), rand(1, 2))
        }
      }
      s.tag.position.y = PED_TOP + 1.75 + Math.sin(time * 1.2 + s.i) * 0.05
    })

    // the orb
    orb.visible = O.on
    orbHalo.visible = O.on
    if (O.rainbow) {
      O.wantA.setHSL((time * 0.35) % 1, 1, 0.65)
      O.wantB.setHSL((time * 0.35 + 0.4) % 1, 1, 0.5)
    }
    const ck = 1 - Math.exp(-dt * 6)
    O.A.lerp(O.wantA, ck)
    O.B.lerp(O.wantB, ck)
    O.flash = Math.max(0, O.flash - dt * 5.5)
    if (O.on) {
      orb.position.copy(O.pos)
      orb.scale.setScalar(O.scale)
      orbCore.rotation.y += dt * O.spin
      orbCore.rotation.x += dt * O.spin * 0.3
      orbU.uTime.value = time
      orbU.uA.value.copy(O.A)
      orbU.uB.value.copy(O.B)
      orbU.uGlow.value = O.glow
      orbU.uFlash.value = O.flash
      shellU.uCol.value.copy(O.A)
      shellU.uAlpha.value = 0.5 + Math.min(O.glow, 2.2) * 0.15
      orbRingA.visible = orbRingB.visible = O.rings > 0.01
      ringMatA.color.copy(O.A).multiplyScalar(1.8 * Math.min(1, O.rings))
      ringMatB.color.copy(O.B).multiplyScalar(1.8 * Math.min(1, O.rings))
      orbRingA.rotation.set(time * 1.3, time * 0.7, 0)
      orbRingB.rotation.set(-time * 0.9, 0, time * 1.1)
      orbRingA.scale.setScalar(1 + Math.sin(time * 3) * 0.05)
      orbHalo.position.copy(O.pos)
      // never let the halo swallow the screen when the camera is close
      const near = camera.position.distanceTo(O.pos)
      orbHalo.scale.setScalar(Math.min((1.3 + O.glow * 0.5 + O.flash * 1.4) * O.scale * O.halo, near * 0.6))
      orbHalo.material.opacity = clamp(near / 6, 0.35, 1)
      orbHalo.material.color.copy(O.A).multiplyScalar(0.42)
      orbLight.position.copy(O.pos)
      orbLight.color.copy(O.A)
      orbLight.intensity = (3 + Math.min(O.glow, 3) * 3) * (1 + O.flash)
    } else {
      orbLight.intensity = Math.max(0, orbLight.intensity - dt * 40)
    }
    aura.update(time, O.pos, O.scale, O.on ? O.aura : 0, O.A, O.B)
    skyVortex.update(time, dt, O.A, O.B)
    groundVortex.update(time, dt, O.A, O.B)
    sats.forEach((st, i) => {
      const on = O.on && i < O.sats
      st.m.visible = st.h.visible = on
      if (!on) return
      const a = time * st.speed + st.phase
      const R = 1.25 * O.scale + Math.sin(time * 2 + i) * 0.15
      st.m.position.set(O.pos.x + Math.cos(a) * R, O.pos.y + Math.sin(a) * R * Math.sin(st.tilt), O.pos.z + Math.sin(a) * R * Math.cos(st.tilt))
      st.h.position.copy(st.m.position)
      const col = i % 2 ? O.B : O.A
      st.m.material.color.copy(col).multiplyScalar(1.8)
      st.h.material.color.copy(col).multiplyScalar(0.6)
      if (Math.random() < 0.6) floaters.emit(st.m.position.x, st.m.position.y, st.m.position.z, 0, 0, 0, col, 0.1, 0.35)
    })

    // fx
    sparks.update(dt)
    floaters.update(dt)
    shocks.forEach((s) => {
      if (!s.on) return
      s.t += dt
      const k = s.t / s.life
      if (k >= 1) {
        s.on = false
        s.m.visible = false
        return
      }
      s.m.scale.setScalar(0.3 + easeOut(k) * s.r)
      s.m.material.opacity = Math.pow(1 - k, 1.5)
    })
    beams.forEach((b) => {
      if (!b.on) return
      b.t += dt
      const k = b.t / b.life
      if (k >= 1) {
        b.on = false
        b.m.visible = false
        return
      }
      b.u.uTime.value = time
      b.u.uAlpha.value = k < 0.08 ? k / 0.08 : Math.pow(1 - (k - 0.08) / 0.92, 1.4)
      const w = b.r * (1 + (k < 0.08 ? (1 - k / 0.08) * 1.5 : 0))
      b.m.scale.x = b.m.scale.z = w
    })
    bolts.forEach((b) => {
      if (!b.on) return
      b.t += dt
      const k = b.t / b.life
      if (k >= 1) {
        b.on = false
        b.m.visible = false
        return
      }
      b.m.material.opacity = (1 - k) * (Math.random() < 0.3 ? 0.4 : 1)
    })
    if (B_.on) {
      B_.t += dt
      const k = B_.t / B_.life
      if (k >= 1) {
        B_.on = false
        blast.visible = false
      } else {
        blast.scale.setScalar(0.5 + easeOut(k) * B_.r)
        blastU.uAlpha.value = Math.pow(1 - k, 2) * 0.55
      }
    }
    let anyShard = false
    for (let i = 0; i < SHARD_N; i++) {
      const s = shards[i]
      if (!s.on) continue
      anyShard = true
      s.life -= dt
      if (s.life <= 0) {
        s.on = false
        shardMesh.setMatrixAt(i, _m.makeScale(0, 0, 0))
        continue
      }
      s.v.y -= 9 * dt
      s.p.addScaledVector(s.v, dt)
      if (s.p.y < PLAZA_TOP + 0.08) {
        s.p.y = PLAZA_TOP + 0.08
        s.v.y *= -0.3
        s.v.x *= 0.7
        s.v.z *= 0.7
      }
      s.r.addScaledVector(s.w, dt)
      _q.setFromEuler(_e.set(s.r.x, s.r.y, s.r.z))
      _sc.setScalar(Math.min(1, s.life / s.max * 1.6))
      shardMesh.setMatrixAt(i, _m.compose(s.p, _q, _sc))
    }
    if (anyShard || shardMesh.userData.was) shardMesh.instanceMatrix.needsUpdate = true
    shardMesh.userData.was = anyShard

    // snow, in a box round the camera
    {
      const cx = camera.position.x
      const cy = camera.position.y
      const cz = camera.position.z
      const speed = mood.snow
      const p = snow.pos
      for (let i = 0; i < SNOW_N; i++) {
        const j = i * 3
        const s = snowSeed[i]
        p[j + 1] -= dt * s.v * speed * (Math.abs(speed) > 3 ? 4 : 1.2)
        p[j] += Math.sin(time * 0.8 + s.w) * dt * 0.3
        // wrap into a box round the camera
        let dx = p[j] - cx
        let dy = p[j + 1] - cy
        let dz = p[j + 2] - cz
        if (dx < -30) p[j] += 60
        else if (dx > 30) p[j] -= 60
        if (dy < -18) p[j + 1] += 36
        else if (dy > 18) p[j + 1] -= 36
        if (dz < -30) p[j + 2] += 60
        else if (dz > 30) p[j + 2] -= 60
        snow.alpha[i] = Math.abs(speed) > 3 ? 1 : 0.85
        snow.size[i] = snow.size0[i] * (Math.abs(speed) > 3 ? 1.6 : 1)
      }
      snow.aPos.needsUpdate = true
      snow.aAlpha.needsUpdate = true
      snow.aSize.needsUpdate = true
    }

    // camera
    const k = cut ? 1 : 1 - Math.exp(-dt * follow)
    cut = false
    cam.pos.lerp(want.pos, k)
    cam.look.lerp(want.look, k)
    cam.fov += (want.fov - cam.fov) * k
    cam.roll += (want.roll - cam.roll) * k
    trauma = Math.max(0, trauma - dt * 0.9)
    const sh = trauma * trauma
    shakeOff.set(
      (Math.sin(time * 37.1) + Math.sin(time * 23.7) * 0.6) * sh * 0.35,
      (Math.sin(time * 31.3 + 1.2) + Math.sin(time * 19.1) * 0.6) * sh * 0.35,
      Math.sin(time * 27.9 + 2.4) * sh * 0.2,
    )
    camera.position.copy(cam.pos).add(shakeOff)
    camera.lookAt(cam.look)
    camera.rotateZ(cam.roll + Math.sin(time * 29) * sh * 0.04)
    const f = fitFov(cam.fov - punch * 6)
    if (Math.abs(camera.fov - f) > 0.01) {
      camera.fov = f
      camera.updateProjectionMatrix()
      setPointScale()
    }
    sky.position.copy(camera.position)
    stars.position.copy(camera.position)

    // the lens: colours split with the shake, the glitch and the slow-mo
    rgbSplit.uniforms.amount.value = Math.min(0.014, sh * 0.006 + mood.glitch * 0.012 + punch * 0.0022 + (1 - timeScale) * 0.004)
    rgbSplit.uniforms.angle.value = time * 3
    // a glow round the edge of the screen, in the orb's colour
    const edge = Math.round(mood.edge * 20) / 20
    if (edge !== lastEdge) {
      lastEdge = edge
      hud.edge?.(`#${O.A.getHexString()}`, edge)
    } else if (edge > 0 && Math.random() < 0.2) {
      hud.edge?.(`#${O.A.getHexString()}`, edge)
    }
  }

  function setPointScale() {
    const h = renderer.domElement.height
    pointScale.value = h / (2 * Math.tan((camera.fov * Math.PI) / 360))
  }

  function resize() {
    const w = host.clientWidth || 1
    const h = host.clientHeight || 1
    renderer.setSize(w, h, false)
    composer.setSize(w, h)
    camera.aspect = w / h
    camera.fov = fitFov(cam.fov)
    camera.updateProjectionMatrix()
    setPointScale()
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(host)

  let raf = 0
  let last = performance.now()
  let dead = false
  let paused = false
  function frame(now) {
    if (dead) return
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    if (!paused) update(dt)
    composer.render()
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)

  // ── what Day13.jsx can do ──────────────────────────────────────
  return {
    select(i) {
      selected = i
      slots[i].pulse = 1
    },
    setSlot(i, ti) {
      setGem(slots[i], ti)
    },
    /** A burst of sparkle on the pedestal, for each step of luck. */
    luckPulse(i, step) {
      const s = slots[i]
      s.pulse = 1
      const col = new THREE.Color().setHSL((0.12 + step * 0.09) % 1, 1, 0.6).multiplyScalar(1.6)
      const p = new V3(s.x, PED_TOP + 0.2, 0)
      ringBurst(p, 18 + step * 4, 2 + step * 0.4, col, 0.2)
      for (let k = 0; k < 10 + step * 4; k++) {
        floaters.emit(s.x + rand(-0.9, 0.9), PED_TOP, rand(-0.9, 0.9), 0, rand(1, 3), 0, col, rand(0.1, 0.2), rand(0.6, 1.2))
      }
    },
    roll(i, ti, mut = null) {
      selected = i
      const p = startCine(i, ti)
      cine.mut = mut
      return p
    },
    /** Skip to the end of whatever is playing. */
    skip() {
      if (cine) endCine()
    },
    dispose() {
      dead = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose()
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose())
      })
      disposables.forEach((d) => d.dispose())
      composer.dispose?.()
      renderer.dispose()
      canvas.remove()
    },
    debug: {
      pause(p = true) {
        paused = p
      },
      advance(seconds, step = 1 / 30) {
        for (let s = 0; s < seconds; s += step) update(step)
        composer.render()
      },
      get cine() {
        return cine && { level: cine.level, t: cine.t }
      },
    },
  }
}
