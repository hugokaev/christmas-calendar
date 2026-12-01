// Artwork for day 5.
//
// The look is a night-vision camcorder: everything here is painted in
// ordinary flesh and bone colours, and the green comes from a filter
// over the whole stage (see Day05.css), the way a real night shot
// works. Santa wakes and it flips to red.
//
// Two layers make the peel work:
//   - the creature underneath, drawn as SVG so it can be distorted and
//     animated as the metamorphosis goes on;
//   - the elf's skin on top, painted into a canvas so it can be erased
//     with destination-out compositing where you drag.

/** The coordinate space both layers are drawn in. */
export const BOX = { w: 360, h: 560 }

// ── The skin ────────────────────────────────────────────────────────

let grainTile = null

/** A tile of random grey, used as skin texture. Built once. */
function getGrain() {
  if (grainTile) return grainTile
  const tile = document.createElement('canvas')
  tile.width = 96
  tile.height = 96
  const tctx = tile.getContext('2d')
  const img = tctx.createImageData(96, 96)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 110 + Math.random() * 90
    img.data[i] = v
    img.data[i + 1] = v * 0.92
    img.data[i + 2] = v * 0.86
    img.data[i + 3] = 70 + Math.random() * 60
  }
  tctx.putImageData(img, 0, 0)
  grainTile = tile
  return tile
}

/** A tapered limb: a thick round-capped line, drawn in two widths. */
function limb(ctx, x1, y1, x2, y2, w1, w2, fill) {
  ctx.lineCap = 'round'
  ctx.strokeStyle = fill
  ctx.lineWidth = w1
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo((x1 + x2) / 2, (y1 + y2) / 2)
  ctx.stroke()
  ctx.lineWidth = w2
  ctx.beginPath()
  ctx.moveTo((x1 + x2) / 2, (y1 + y2) / 2)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

function skinGradient(ctx, x, y, r, pale, mid, deep) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r)
  g.addColorStop(0, pale)
  g.addColorStop(0.45, mid)
  g.addColorStop(1, deep)
  return g
}

/**
 * Paint the elf's skin across the whole canvas.
 * `scale` maps BOX coordinates onto the canvas's CSS pixels.
 */
export function paintSkin(ctx, width, height) {
  const s = width / BOX.w
  ctx.save()
  ctx.scale(s, s)
  ctx.clearRect(0, 0, BOX.w, BOX.h)

  const PALE = '#f2d2ba'
  const MID = '#d2a184'
  const DEEP = '#9d6b53'
  const SHADE = '#7c4f3d'
  const DARK = '#53301f'

  // Thin legs, knees too big for them
  limb(ctx, 158, 320, 142, 540, 36, 24, MID)
  limb(ctx, 202, 320, 220, 540, 36, 24, MID)
  ctx.fillStyle = DEEP
  ctx.beginPath()
  ctx.ellipse(152, 412, 17, 15, 0, 0, Math.PI * 2)
  ctx.ellipse(210, 412, 17, 15, 0, 0, Math.PI * 2)
  ctx.fill()
  // long flat feet
  ctx.beginPath()
  ctx.ellipse(136, 546, 25, 11, -0.1, 0, Math.PI * 2)
  ctx.ellipse(226, 546, 25, 11, 0.1, 0, Math.PI * 2)
  ctx.fill()

  // Arms hang past where they should. The right one hangs lower.
  limb(ctx, 130, 186, 68, 320, 25, 15, MID)
  limb(ctx, 230, 190, 294, 332, 25, 15, MID)
  ctx.fillStyle = DEEP
  for (const [hx, hy, dir] of [[64, 332, -1], [298, 344, 1]]) {
    ctx.beginPath()
    ctx.ellipse(hx, hy, 12, 16, 0, 0, Math.PI * 2)
    ctx.fill()
    for (let f = 0; f < 4; f++) {
      ctx.beginPath()
      ctx.ellipse(hx + dir * (f * 4 - 5), hy + 18 + f * 2.5, 3.4, 13, dir * 0.22, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // A narrow chest you can count the ribs through
  ctx.fillStyle = skinGradient(ctx, 180, 240, 120, PALE, MID, DEEP)
  ctx.beginPath()
  ctx.moveTo(128, 176)
  ctx.bezierCurveTo(114, 218, 138, 286, 154, 322)
  ctx.lineTo(208, 322)
  ctx.bezierCurveTo(226, 286, 248, 222, 234, 188)
  ctx.bezierCurveTo(214, 166, 148, 160, 128, 176)
  ctx.closePath()
  ctx.fill()

  // neck, a touch too long
  ctx.fillStyle = SHADE
  ctx.beginPath()
  ctx.ellipse(180, 160, 18, 30, 0, 0, Math.PI * 2)
  ctx.fill()

  // A collar of bells, because he is on duty
  ctx.fillStyle = '#2f6b40'
  ctx.beginPath()
  ctx.ellipse(180, 176, 44, 14, 0, 0, Math.PI * 2)
  ctx.fill()
  for (let i = 0; i < 5; i++) {
    const cx = 142 + i * 19
    ctx.fillStyle = i % 2 ? '#275936' : '#357a49'
    ctx.beginPath()
    ctx.moveTo(cx - 10, 176)
    ctx.lineTo(cx + 10, 176)
    ctx.lineTo(cx, 196)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#d6a63c'
    ctx.beginPath()
    ctx.arc(cx, 197, 4.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f4dc9a'
    ctx.beginPath()
    ctx.arc(cx - 1.4, 195.6, 1.6, 0, Math.PI * 2)
    ctx.fill()
  }

  // head
  ctx.fillStyle = skinGradient(ctx, 178, 90, 68, PALE, MID, DEEP)
  ctx.beginPath()
  ctx.ellipse(178, 88, 47, 58, 0.075, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(180, 128, 31, 28, 0, 0, Math.PI * 2)
  ctx.fill()

  // The hat. It has been on a while. One shape from crown to tip, so
  // the flop and the bobble read as the same hat.
  const hat = ctx.createLinearGradient(130, 0, 260, 70)
  hat.addColorStop(0, '#d44a3d')
  hat.addColorStop(0.55, '#96271f')
  hat.addColorStop(1, '#5c1410')
  ctx.fillStyle = hat
  ctx.beginPath()
  ctx.moveTo(126, 48)
  ctx.bezierCurveTo(130, -6, 198, -20, 238, 12)
  ctx.bezierCurveTo(262, 31, 276, 47, 290, 60)
  ctx.lineTo(272, 78)
  ctx.bezierCurveTo(250, 60, 228, 46, 204, 41)
  ctx.bezierCurveTo(174, 34, 146, 39, 126, 48)
  ctx.closePath()
  ctx.fill()
  // a crease down the flop so it is not a flat shape
  ctx.save()
  ctx.globalAlpha = 0.3
  ctx.strokeStyle = '#2d0a07'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(196, 10)
  ctx.bezierCurveTo(232, 26, 256, 44, 280, 66)
  ctx.stroke()
  ctx.restore()
  // the fur band, which is the brightest thing on him
  ctx.fillStyle = '#efe8da'
  ctx.beginPath()
  ctx.ellipse(180, 47, 54, 12, 0.03, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#c2b9a6'
  ctx.beginPath()
  ctx.ellipse(180, 53, 54, 6, 0.03, 0, Math.PI * 2)
  ctx.fill()
  // tufts, so the band is not a smooth pill
  ctx.fillStyle = '#efe8da'
  for (let i = 0; i < 9; i++) {
    ctx.beginPath()
    ctx.arc(130 + i * 12.5, 42 + (i % 2) * 4, 7, 0, Math.PI * 2)
    ctx.fill()
  }
  // the bobble, sitting on the end of the flop
  ctx.fillStyle = '#efe8da'
  ctx.beginPath()
  ctx.arc(288, 70, 15, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#bdb4a1'
  ctx.beginPath()
  ctx.arc(292, 75, 8, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fffaf0'
  ctx.beginPath()
  ctx.arc(283, 65, 4, 0, Math.PI * 2)
  ctx.fill()

  // the ears are the only elf left about him
  ctx.fillStyle = MID
  for (const dir of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(180 + dir * 44, 70)
    ctx.quadraticCurveTo(180 + dir * 92, 14, 180 + dir * 66, 58)
    ctx.quadraticCurveTo(180 + dir * 60, 90, 180 + dir * 42, 98)
    ctx.closePath()
    ctx.fill()
  }

  // From here on, everything is confined to the body already painted.
  ctx.globalCompositeOperation = 'source-atop'

  const shade = (x, y, rx, ry, a, colour, rot = 0) => {
    ctx.save()
    ctx.globalAlpha = a
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // the skull showing through the face
  shade(158, 80, 19, 17, 0.9, '#20100a')    // eye socket, gone in deep
  shade(202, 80, 19, 17, 0.9, '#20100a')
  shade(158, 76, 14, 10, 0.55, '#000000')
  shade(202, 76, 14, 10, 0.55, '#000000')
  shade(180, 50, 42, 15, 0.6, SHADE)        // brow ridge, heavy
  shade(180, 42, 36, 7, 0.4, '#ffffff')     // and its highlight
  shade(180, 86, 7, 12, 0.45, SHADE)        // the bridge between them
  shade(150, 104, 15, 19, 0.45, SHADE)      // hollow cheeks
  shade(210, 104, 15, 19, 0.45, SHADE)
  shade(166, 100, 9, 16, 0.3, '#ffffff')    // cheekbone
  shade(194, 100, 9, 16, 0.3, '#ffffff')
  shade(180, 118, 22, 9, 0.25, '#ffffff')
  shade(180, 146, 24, 9, 0.55, SHADE)       // under the jaw
  shade(142, 66, 13, 16, 0.45, SHADE)       // temples, sunk
  shade(218, 66, 13, 16, 0.45, SHADE)
  shade(180, 20, 30, 12, 0.3, SHADE)        // the top of the skull

  // throat, collarbones, sternum
  shade(180, 176, 44, 8, 0.4, SHADE)
  shade(156, 184, 20, 5, 0.35, '#ffffff', -0.2)
  shade(204, 184, 20, 5, 0.35, '#ffffff', 0.2)
  shade(180, 230, 7, 50, 0.3, SHADE)

  // ribs, and the light sitting on top of each one
  for (let r = 0; r < 6; r++) {
    shade(180, 206 + r * 17, 48 - r * 3.4, 4.5, 0.34, SHADE)
    shade(180, 200 + r * 17, 44 - r * 3.4, 3, 0.22, '#ffffff')
  }
  shade(180, 306, 22, 14, 0.35, SHADE)      // the hollow of the belly
  shade(156, 316, 16, 9, 0.3, '#ffffff', -0.3)   // hip points
  shade(206, 316, 16, 9, 0.3, '#ffffff', 0.3)

  // eyes shut, mouth shut, for now
  ctx.strokeStyle = '#2e1409'
  ctx.lineWidth = 3.4
  ctx.lineCap = 'round'
  for (const dir of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(180 + dir * 7, 84)
    ctx.quadraticCurveTo(180 + dir * 19, 78, 180 + dir * 31, 83)
    ctx.stroke()
  }
  // the mouth is slightly open, and there is nothing behind it
  ctx.fillStyle = '#170905'
  ctx.beginPath()
  ctx.ellipse(180, 138, 17, 5, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#4a2415'
  ctx.beginPath()
  ctx.moveTo(161, 134)
  ctx.quadraticCurveTo(180, 130, 199, 134)
  ctx.stroke()
  ctx.fillStyle = '#5b3728'
  ctx.beginPath()
  ctx.ellipse(173, 118, 3, 2.2, 0, 0, Math.PI * 2)
  ctx.ellipse(187, 118, 3, 2.2, 0, 0, Math.PI * 2)
  ctx.fill()

  // Stockings. Clipped to the shins, and source-atop keeps them on
  // the leg rather than across the background.
  ctx.save()
  ctx.beginPath()
  ctx.rect(104, 404, 152, 132)
  ctx.clip()
  for (let i = -8; i < 20; i++) {
    ctx.fillStyle = i % 2 ? '#cfc4b2' : '#b03229'
    ctx.beginPath()
    ctx.moveTo(104 + i * 15, 404)
    ctx.lineTo(104 + (i + 1) * 15, 404)
    ctx.lineTo(104 + (i + 1) * 15 - 48, 536)
    ctx.lineTo(104 + i * 15 - 48, 536)
    ctx.closePath()
    ctx.fill()
  }
  // the turned-over tops
  ctx.fillStyle = '#e2d9c8'
  ctx.fillRect(104, 404, 152, 13)
  ctx.fillStyle = 'rgba(0,0,0,0.25)'
  ctx.fillRect(104, 415, 152, 4)
  ctx.restore()

  // veins, just under the surface
  ctx.save()
  ctx.globalAlpha = 0.42
  ctx.strokeStyle = '#3c4d70'
  ctx.lineWidth = 1.5
  ctx.shadowColor = '#46597f'
  ctx.shadowBlur = 4
  let seed = 11
  const rnd = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < 30; i++) {
    const x = rnd() * BOX.w
    const y = rnd() * BOX.h
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let k = 0; k < 3; k++) {
      ctx.quadraticCurveTo(
        x + (rnd() - 0.5) * 40, y + k * 18,
        x + (rnd() - 0.5) * 50, y + (k + 1) * 22,
      )
    }
    ctx.stroke()
  }
  ctx.restore()

  // blotches, the sort you get before something goes wrong
  ctx.save()
  for (let i = 0; i < 22; i++) {
    ctx.globalAlpha = 0.12 + rnd() * 0.16
    ctx.fillStyle = i % 3 === 0 ? '#8c4a3c' : '#c99a84'
    ctx.beginPath()
    ctx.ellipse(rnd() * BOX.w, rnd() * BOX.h, 8 + rnd() * 22, 6 + rnd() * 16, rnd() * 3, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  // pores
  ctx.save()
  ctx.globalAlpha = 0.55
  const pattern = ctx.createPattern(getGrain(), 'repeat')
  if (pattern) {
    ctx.fillStyle = pattern
    ctx.fillRect(0, 0, BOX.w, BOX.h)
  }
  ctx.restore()

  // the wet rim where the light catches an edge
  ctx.save()
  ctx.globalAlpha = 0.3
  ctx.strokeStyle = '#ffe6d2'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.ellipse(179, 88, 46, 57, 0, Math.PI * 0.95, Math.PI * 1.65)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(132, 192)
  ctx.quadraticCurveTo(122, 250, 150, 318)
  ctx.stroke()
  ctx.restore()

  ctx.globalCompositeOperation = 'source-over'
  ctx.restore()
}

/** The room he is standing in. Deliberately almost too dark to read. */
// Bulbs along the garland. Worked out from the wire's curve once and
// written down, rather than recomputed on every render.
const BULBS = [
  [14, 48], [82, 75], [150, 88], [218, 87], [286, 72],
  [354, 47], [422, 31], [490, 25], [558, 31], [626, 47],
  [694, 72], [764, 88], [835, 90], [908, 80], [982, 56],
]

const SNOWFLAKES = Array.from({ length: 16 }, (_, i) => ({
  x: 8 + ((i * 53) % 176),
  r: 1.6 + ((i * 7) % 5) * 0.5,
  delay: ((i * 37) % 60) / 10,
  dur: 5 + ((i * 13) % 40) / 10,
}))

export function Room() {
  return (
    <svg
      className="day05__roomart"
      viewBox="0 0 1000 620"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="day05-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#242b26" />
          <stop offset="100%" stopColor="#0f1312" />
        </linearGradient>
        <radialGradient id="day05-moon" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#cfe4ff" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#cfe4ff" stopOpacity="0" />
        </radialGradient>
        <clipPath id="day05-pane">
          <rect width="190" height="230" />
        </clipPath>
      </defs>

      <rect width="1000" height="430" fill="url(#day05-wall)" />
      <rect y="430" width="1000" height="190" fill="#1b1611" />
      {/* floorboards */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <path key={`f${i}`} d={`M${-200 + i * 180} 620 L${340 + i * 56} 430`} stroke="#2c241b" strokeWidth="2" />
      ))}
      <rect y="424" width="1000" height="10" fill="#3a2f23" />

      {/* a window, the moon, and it is coming down out there */}
      <g transform="translate(640 60)">
        <rect width="190" height="230" fill="#0d1620" />
        <rect width="190" height="230" fill="url(#day05-moon)" />
        <g clipPath="url(#day05-pane)">
          <circle cx="128" cy="62" r="26" fill="#e8f1ff" opacity="0.35" />
          {SNOWFLAKES.map((f, i) => (
            <circle
              key={`sn${i}`}
              className="day05__snow"
              cx={f.x}
              cy={-8}
              r={f.r}
              fill="#f2f8ff"
              opacity="0.8"
              style={{ animationDelay: `${f.delay}s`, animationDuration: `${f.dur}s` }}
            />
          ))}
          {/* snow piled on the sill inside the frame */}
          <path d="M0 214 Q48 204 96 212 Q144 220 190 210 L190 230 L0 230 Z" fill="#cfe0f0" opacity="0.5" />
        </g>
        <rect x="-8" y="-8" width="206" height="246" fill="none" stroke="#2a2420" strokeWidth="9" />
        <path d="M95 0 V230 M0 115 H190" stroke="#2a2420" strokeWidth="7" />
      </g>

      {/* a garland of lights, sagging across the whole wall */}
      <path
        d="M-20 30 Q150 130 320 60 Q490 -10 660 60 Q830 130 1020 40"
        fill="none"
        stroke="#38452f"
        strokeWidth="5"
      />
      {BULBS.map(([bx, by], i) => (
        <g key={`b${i}`} className="day05__bulb" style={{ animationDelay: `${(i % 5) * 0.34}s` }}>
          <rect x={bx - 2.5} y={by - 1} width="5" height="6" fill="#2b3426" />
          <circle cx={bx} cy={by + 11} r="7.5" fill="#f6ffd9" />
          <circle cx={bx - 2} cy={by + 9} r="2.6" fill="#ffffff" />
        </g>
      ))}

      {/* stockings, hung up hopefully */}
      {[[300, 52], [356, 36], [412, 27]].map(([sx, sy], i) => (
        <g key={`st${i}`} className="day05__stocking" style={{ animationDelay: `${i * 0.7}s` }}>
          <path d={`M${sx + 16} ${sy} L${sx + 16} ${sy + 26}`} stroke="#4a4436" strokeWidth="2" />
          <rect x={sx} y={sy + 24} width="34" height="13" rx="2" fill="#e6dfd1" />
          <path
            d={`M${sx + 4} ${sy + 37} L${sx + 30} ${sy + 37} L${sx + 30} ${sy + 74}
                L${sx + 46} ${sy + 76} Q${sx + 52} ${sy + 86} ${sx + 40} ${sy + 92}
                L${sx + 10} ${sy + 92} Q${sx + 1} ${sy + 86} ${sx + 4} ${sy + 74} Z`}
            fill="#8d3029"
          />
          <path d={`M${sx + 4} ${sy + 50} L${sx + 30} ${sy + 50}`} stroke="#b9a98f" strokeWidth="3" opacity="0.5" />
        </g>
      ))}

      {/* a wreath on the far wall */}
      <g transform="translate(880 160)">
        <circle r="50" fill="none" stroke="#2f4231" strokeWidth="22" />
        <circle r="50" fill="none" stroke="#49624a" strokeWidth="8" strokeDasharray="12 16" />
        <g fill="#c8b9a2">
          <circle cx="-34" cy="-28" r="5" />
          <circle cx="36" cy="-22" r="5" />
          <circle cx="-26" cy="36" r="5" />
          <circle cx="30" cy="34" r="5" />
        </g>
        <path d="M-20 54 L0 40 L20 54 L10 62 L0 52 L-10 62 Z" fill="#9b352c" />
      </g>

      {/* the tree, with a star on it */}
      <g transform="translate(140 110)">
        <g fill="#22311f">
          <path d="M80 0 L140 110 L20 110 Z" />
          <path d="M80 60 L160 190 L0 190 Z" />
          <path d="M80 130 L178 290 L-18 290 Z" />
        </g>
        <rect x="66" y="290" width="28" height="40" fill="#2e231a" />
        {/* tinsel */}
        <path d="M24 108 Q80 128 136 100" stroke="#8f9a80" strokeWidth="4" fill="none" opacity="0.6" />
        <path d="M6 188 Q80 212 156 180" stroke="#8f9a80" strokeWidth="4" fill="none" opacity="0.6" />
        {/* baubles, catching what light there is */}
        {[[54, 150], [112, 196], [70, 248], [126, 262], [40, 268], [98, 128]].map(([cx, cy], i) => (
          <g key={`ba${i}`} className="day05__bulb" style={{ animationDelay: `${(i % 4) * 0.5 + 0.2}s` }}>
            <circle cx={cx} cy={cy} r="7" fill="#9fb094" />
            <circle cx={cx - 2} cy={cy - 2} r="2.4" fill="#eef6e6" />
          </g>
        ))}
        <g className="day05__star">
          <path
            d="M80 -30 L89 -8 L112 -5 L95 10 L100 33 L80 21 L60 33 L65 10 L48 -5 L71 -8 Z"
            fill="#efe6c4"
          />
        </g>
      </g>

      {/* presents, done up properly */}
      <g>
        <rect x="248" y="372" width="62" height="52" fill="#2b2219" />
        <rect x="272" y="372" width="12" height="52" fill="#6a553a" />
        <rect x="248" y="392" width="62" height="10" fill="#6a553a" />
        <path d="M268 372 Q262 358 278 362 Q290 366 278 372 Q290 366 296 356 Q302 368 288 372 Z" fill="#7d6442" />
        <rect x="318" y="392" width="44" height="32" fill="#272019" />
        <rect x="336" y="392" width="9" height="32" fill="#5c4b33" />
        <path d="M334 392 Q330 382 341 385 Q350 388 341 392 Q351 387 356 380 Q359 390 348 392 Z" fill="#6d5839" />
        <rect x="690" y="380" width="74" height="44" fill="#292017" />
        <rect x="690" y="396" width="74" height="9" fill="#5a4932" />
      </g>
    </svg>
  )
}

// ── What is underneath ──────────────────────────────────────────────

/**
 * The thing the elf is turning into. `stage` runs 0 to 4 and each step
 * adds another part, so the metamorphosis goes on while you peel.
 */
export function Creature({ stage }) {
  const warp = 3 + stage * 4

  return (
    <svg
      className="day05__under"
      viewBox={`0 0 ${BOX.w} ${BOX.h}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        <filter id="day05-warp" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.016 0.03" numOctaves="3" seed="9" result="n">
            <animate attributeName="seed" values="9;14;9" dur="7s" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="n" scale={warp} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="day05-wet" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feBlend in="SourceGraphic" in2="b" mode="screen" />
        </filter>
        <radialGradient id="day05-meat" cx="42%" cy="34%" r="72%">
          <stop offset="0%" stopColor="#b14a3e" />
          <stop offset="45%" stopColor="#7d2520" />
          <stop offset="100%" stopColor="#2c0a0a" />
        </radialGradient>
        <linearGradient id="day05-chitin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5d4a38" />
          <stop offset="60%" stopColor="#2b2119" />
          <stop offset="100%" stopColor="#120c08" />
        </linearGradient>
        <linearGradient id="day05-sinew" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8d3a30" />
          <stop offset="50%" stopColor="#d08a79" />
          <stop offset="100%" stopColor="#6b211c" />
        </linearGradient>
      </defs>

      <g filter="url(#day05-warp)">
        {/* wet muscle, roughly where the body is */}
        <ellipse cx="180" cy="98" rx="50" ry="60" fill="url(#day05-meat)" />
        <ellipse cx="180" cy="136" rx="34" ry="30" fill="url(#day05-meat)" />
        <path
          d="M124 184 C110 222 130 284 148 320 L212 320 C230 284 250 222 236 184 C212 168 148 168 124 184 Z"
          fill="url(#day05-meat)"
        />
        <path d="M126 192 L64 316" stroke="url(#day05-sinew)" strokeWidth="26" strokeLinecap="round" />
        <path d="M234 192 L296 316" stroke="url(#day05-sinew)" strokeWidth="26" strokeLinecap="round" />
        <path d="M158 322 L142 540" stroke="url(#day05-sinew)" strokeWidth="38" strokeLinecap="round" />
        <path d="M202 322 L220 540" stroke="url(#day05-sinew)" strokeWidth="38" strokeLinecap="round" />

        {/* ribs */}
        {[0, 1, 2, 3, 4, 5].map((r) => (
          <path
            key={`rib${r}`}
            d={`M${138 + r} ${206 + r * 19} Q180 ${198 + r * 19} ${222 - r} ${206 + r * 19}`}
            stroke="#e8cdb4"
            strokeWidth="5"
            fill="none"
            opacity="0.75"
          />
        ))}

        {/* the skull coming through */}
        <g opacity={stage >= 1 ? 1 : 0.25}>
          <ellipse cx="180" cy="86" rx="40" ry="48" fill="#e3d2bb" opacity="0.55" />
          <ellipse cx="163" cy="86" rx="11" ry="13" fill="#140707" />
          <ellipse cx="197" cy="86" rx="11" ry="13" fill="#140707" />
          <ellipse cx="163" cy="88" rx="3" ry="4" fill="#ffd9a8" opacity="0.9" />
          <ellipse cx="197" cy="88" rx="3" ry="4" fill="#ffd9a8" opacity="0.9" />
          <path d="M174 108 L180 120 L186 108 Z" fill="#140707" />
        </g>

        {/* the jaw splitting open */}
        {stage >= 2 && (
          <g className="day05__jaw">
            <path d="M150 132 Q180 128 210 132 L206 150 Q180 160 154 150 Z" fill="#1a0808" />
            {[0, 1, 2, 3, 4, 5, 6].map((t) => (
              <path
                key={`t${t}`}
                d={`M${154 + t * 9} 134 l4 12 l4 -12 z`}
                fill="#f1e2c6"
              />
            ))}
            <path d="M158 150 Q180 176 202 150" stroke="#c0564a" strokeWidth="6" fill="none" />
          </g>
        )}

        {/* chitin plates creeping along the arms */}
        {stage >= 2 && (
          <g fill="url(#day05-chitin)">
            {[0, 1, 2, 3].map((p) => (
              <ellipse key={`pl${p}`} cx={112 - p * 16} cy={212 + p * 28} rx="17" ry="12" transform={`rotate(${-62 + p * 4} ${112 - p * 16} ${212 + p * 28})`} />
            ))}
            {[0, 1, 2, 3].map((p) => (
              <ellipse key={`pr${p}`} cx={248 + p * 16} cy={212 + p * 28} rx="17" ry="12" transform={`rotate(${62 - p * 4} ${248 + p * 16} ${212 + p * 28})`} />
            ))}
          </g>
        )}

        {/* spare limbs, which is when it stops looking like an elf */}
        {stage >= 3 && (
          <g className="day05__spares" stroke="url(#day05-chitin)" fill="none" strokeLinecap="round">
            <path d="M136 240 C92 232 60 196 44 150" strokeWidth="9" />
            <path d="M224 240 C268 232 300 196 316 150" strokeWidth="9" />
            <path d="M140 272 C100 286 74 318 62 366" strokeWidth="7" />
            <path d="M220 272 C260 286 286 318 298 366" strokeWidth="7" />
          </g>
        )}

        {/* and it opens */}
        {stage >= 4 && (
          <g className="day05__bloom">
            <path
              d="M180 250 C150 214 150 176 180 150 C210 176 210 214 180 250 Z"
              fill="#c76a58" opacity="0.9"
            />
            <path
              d="M180 250 C214 232 244 236 262 262 C232 282 198 280 180 250 Z"
              fill="#8e3228" opacity="0.9"
            />
            <path
              d="M180 250 C146 232 116 236 98 262 C128 282 162 280 180 250 Z"
              fill="#8e3228" opacity="0.9"
            />
            <circle cx="180" cy="250" r="13" fill="#f3dcc0" />
            <circle cx="180" cy="250" r="6" fill="#1a0707" />
          </g>
        )}
      </g>
    </svg>
  )
}

// ── Santa, in the chair ─────────────────────────────────────────────
//
// Three states, and the eyes are the tell:
//   asleep   — shut, snoring, chest going up and down
//   stirring — half open, the hat pushed back
//   looking  — wide open and pointed straight at you

export function SantaLump({ state }) {
  const asleep = state === 'asleep'
  const stirring = state === 'stirring'
  const looking = state === 'looking' || state === 'awake'

  return (
    <svg
      className={`day05__santa day05__santa--${state}`}
      viewBox="0 0 220 200"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
    >
      {/* armchair */}
      <path d="M10 196 L10 96 Q10 78 30 78 L190 78 Q210 78 210 96 L210 196 Z" fill="#2a211b" />
      <path d="M28 196 L28 104 L192 104 L192 196 Z" fill="#372b22" />

      {/* belly, which rises and falls while he is under */}
      <g className="day05__belly">
        <ellipse cx="110" cy="162" rx="74" ry="44" fill="#5e2a22" />
        <ellipse cx="110" cy="156" rx="60" ry="34" fill="#7a382d" />
        <rect x="52" y="150" width="116" height="14" fill="#1d1512" />
        <rect x="98" y="148" width="26" height="18" fill="#9a8a5e" />
      </g>

      {/* beard and face */}
      <ellipse cx="110" cy="122" rx="44" ry="34" fill="#e4ddd2" />
      <ellipse cx="110" cy="104" rx="30" ry="24" fill="#d8b49a" />

      {/* the hat rides up as he comes round */}
      <g className="day05__santa-hat" transform={asleep ? 'translate(0 0)' : stirring ? 'translate(0 -7)' : 'translate(0 -14)'}>
        <path d="M72 100 Q110 62 152 92 L150 104 Q110 86 74 110 Z" fill="#8c3a30" />
        <ellipse cx="156" cy="80" rx="12" ry="10" fill="#cfc8bd" />
      </g>

      {/* eyes */}
      {asleep && (
        <g stroke="#6d4a3a" strokeWidth="3" fill="none" strokeLinecap="round">
          <path d="M90 100 Q98 106 106 100" />
          <path d="M116 100 Q124 106 132 100" />
        </g>
      )}
      {stirring && (
        <g className="day05__santa-eyes">
          <path d="M90 100 Q98 92 106 100 Q98 104 90 100 Z" fill="#fff3d0" />
          <path d="M116 100 Q124 92 132 100 Q124 104 116 100 Z" fill="#fff3d0" />
          <circle cx="98" cy="99" r="2.6" fill="#20090a" />
          <circle cx="124" cy="99" r="2.6" fill="#20090a" />
        </g>
      )}
      {looking && (
        <g className="day05__santa-eyes">
          <circle cx="98" cy="100" r="8.5" fill="#fff3d0" />
          <circle cx="124" cy="100" r="8.5" fill="#fff3d0" />
          <circle cx="99" cy="100" r="3.6" fill="#20090a" />
          <circle cx="125" cy="100" r="3.6" fill="#20090a" />
        </g>
      )}

      {asleep && (
        <g className="day05__zzz" fill="#dfeadf">
          <text x="150" y="60" fontSize="22" fontFamily="monospace">z</text>
          <text x="168" y="42" fontSize="16" fontFamily="monospace">z</text>
          <text x="182" y="28" fontSize="12" fontFamily="monospace">z</text>
        </g>
      )}
      {stirring && (
        <text className="day05__santa-mark" x="160" y="56" fontSize="34" fontFamily="monospace" fill="#ffe9b0">?</text>
      )}
      {state === 'looking' && (
        <text className="day05__santa-mark" x="162" y="56" fontSize="38" fontFamily="monospace" fill="#ffd0c0">!</text>
      )}
    </svg>
  )
}

/**
 * And when he has had enough of it: Santa, enormous, right behind the
 * elf, with his eyes open.
 */
export function SantaLooming() {
  // He fills the frame. The eyes are set wide on purpose: the elf
  // stands dead centre, so anything near the middle of his face is
  // hidden behind it. Tones are pushed apart — dark hat, mid face,
  // near-white band and beard — because the picture is greyscaled
  // before it is tinted, and colour alone would not survive that.
  return (
    <svg
      className="day05__loom"
      viewBox="0 0 600 520"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {/* the hat, slumping off to one side */}
      <path d="M40 104 Q90 -36 300 -30 Q470 -26 540 60 Q470 36 300 44 Q130 52 40 104 Z" fill="#54150f" />
      <circle cx="546" cy="74" r="44" fill="#f7f2e8" />
      <circle cx="560" cy="88" r="24" fill="#cdc5b6" />
      {/* the fur band */}
      <path d="M30 100 Q300 22 556 86 L548 136 Q300 74 36 152 Z" fill="#f7f2e8" />
      <path d="M30 128 Q300 56 552 118 L548 136 Q300 74 36 152 Z" fill="#cdc5b6" opacity="0.7" />

      {/* face */}
      <ellipse cx="300" cy="212" rx="176" ry="146" fill="#e8bd9c" />
      <ellipse cx="150" cy="262" rx="52" ry="36" fill="#c47a63" opacity="0.8" />
      <ellipse cx="450" cy="262" rx="52" ry="36" fill="#c47a63" opacity="0.8" />
      <ellipse cx="300" cy="266" rx="46" ry="38" fill="#d49b7e" />
      <ellipse cx="286" cy="258" rx="14" ry="11" fill="#f3d4bd" opacity="0.7" />

      {/* beard, coming up round the chin */}
      <path
        d="M300 300 Q140 300 118 404 Q104 500 180 520 L420 520 Q496 500 482 404 Q460 300 300 300 Z"
        fill="#f4efe6"
      />
      <path d="M160 404 Q300 452 440 404 Q424 490 300 500 Q176 490 160 404 Z" fill="#d8d1c4" opacity="0.8" />
      {/* an open mouth, somewhere in there */}
      <ellipse className="day05__loom-mouth" cx="300" cy="376" rx="54" ry="42" fill="#30100c" />
      {/* moustache over the top of it */}
      <path
        d="M300 326 Q232 304 182 336 Q214 376 300 350 Q386 376 418 336 Q368 304 300 326 Z"
        fill="#fbf8f1"
      />

      {/* and the eyes, which are the whole point */}
      <g className="day05__loom-eyes">
        <circle cx="198" cy="176" r="56" fill="#fffaf0" />
        <circle cx="402" cy="176" r="56" fill="#fffaf0" />
        <circle cx="204" cy="182" r="23" fill="#140e0b" />
        <circle cx="396" cy="182" r="23" fill="#140e0b" />
        <circle cx="194" cy="168" r="8" fill="#ffffff" />
        <circle cx="386" cy="168" r="8" fill="#ffffff" />
        <path
          d="M152 150 q22 14 42 10 M448 150 q-22 14 -42 10 M156 206 q20 -8 36 -4 M444 206 q-20 -8 -36 -4"
          stroke="#b4584a"
          strokeWidth="5"
          fill="none"
        />
      </g>
      {/* brows, right down */}
      <path d="M130 88 L258 126" stroke="#efe8da" strokeWidth="22" strokeLinecap="round" />
      <path d="M470 88 L342 126" stroke="#efe8da" strokeWidth="22" strokeLinecap="round" />
    </svg>
  )
}

// ── The flies, who are lovely ───────────────────────────────────────

export function Fly({ caught }) {
  return (
    <svg viewBox="0 0 48 46" className="day05__fly-art" aria-hidden="true">
      {/* wings */}
      <g className="day05__wings">
        <ellipse cx="15" cy="18" rx="11" ry="6" fill="#dff2ff" opacity="0.55" transform="rotate(-24 15 18)" />
        <ellipse cx="33" cy="18" rx="11" ry="6" fill="#dff2ff" opacity="0.55" transform="rotate(24 33 18)" />
      </g>
      {/* body */}
      <ellipse cx="24" cy="32" rx="13" ry="11" fill="#3a3f52" />
      <ellipse cx="24" cy="29" rx="11" ry="8" fill="#4d5468" />
      {/* legs */}
      <g stroke="#2b2f3d" strokeWidth="1.6" strokeLinecap="round">
        <path d="M14 40 l-5 5" />
        <path d="M24 43 l0 3" />
        <path d="M34 40 l5 5" />
      </g>
      {/* enormous friendly eyes */}
      <circle cx="18" cy="27" r="7" fill="#ffffff" />
      <circle cx="30" cy="27" r="7" fill="#ffffff" />
      <circle cx="19" cy="28" r="3.4" fill="#17181f" />
      <circle cx="29" cy="28" r="3.4" fill="#17181f" />
      <circle cx="20.4" cy="26.6" r="1.3" fill="#ffffff" />
      <circle cx="30.4" cy="26.6" r="1.3" fill="#ffffff" />
      {/* smile, or a little o of surprise once caught */}
      {caught
        ? <circle cx="24" cy="36" r="2.4" fill="#17181f" />
        : <path d="M21 35 q3 3 6 0" stroke="#17181f" strokeWidth="1.6" fill="none" strokeLinecap="round" />}
      {/* blush */}
      <ellipse cx="13" cy="33" rx="2.6" ry="1.6" fill="#ff9aa8" opacity="0.65" />
      <ellipse cx="35" cy="33" rx="2.6" ry="1.6" fill="#ff9aa8" opacity="0.65" />
      {/* and a very small hat */}
      <g className="day05__fly-hat">
        <path d="M13 17 Q18 4 31 9 Q36 11 38 15 Q26 10 14 19 Z" fill="#c2392e" />
        <path d="M12 16 Q25 9 39 15 L38 20 Q25 13 13 21 Z" fill="#f2ece0" />
        <circle cx="40" cy="16" r="4" fill="#f2ece0" />
      </g>
    </svg>
  )
}
