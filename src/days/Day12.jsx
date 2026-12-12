// 12 December — a rest day.
//
// Just the photo, then "REST DAY!!" arrives as badly as possible:
// every letter is flung in from somewhere different, spinning, then
// the whole thing slams down, wobbles and rainbows, and the kids cheer.
//
// The cheer is src/assets/day12-yay.* (mp3, wav or ogg). It is found
// with a glob, so the page still builds if the file is not there yet.
// Tap anywhere to run it all again.
import { useEffect, useMemo, useState } from 'react'
import { useFadeIn } from './gabriel-fade-in.js'
import photo from '../assets/day12-rest.jpg'
import './Day12.css'

const yayFiles = import.meta.glob('../assets/day12-yay.*', {
  eager: true,
  query: '?url',
  import: 'default',
})
const yayUrl = Object.values(yayFiles)[0] ?? null

const WORDS = ['REST', 'DAY!!']
const LETTER_GAP = 0.13 // seconds between each letter setting off
const START = 1.4       // let the photo be seen first
const COLOURS = ['#ff2d55', '#ffcc00', '#34c759', '#00c7ff', '#af52de', '#ff9500']

function rand(min, max) {
  return min + Math.random() * (max - min)
}

// Each letter gets its own random place to come from and spin.
function makeLetters() {
  let i = 0
  return WORDS.map((word) =>
    [...word].map((char) => {
      const angle = rand(0, Math.PI * 2)
      const far = rand(70, 110)
      return {
        char,
        delay: START + i++ * LETTER_GAP,
        x: `${Math.cos(angle) * far}vw`,
        y: `${Math.sin(angle) * far}vh`,
        spin: `${Math.round(rand(-3, 3)) * 360 + rand(-40, 40)}deg`,
        scale: rand(0.1, 4).toFixed(2),
        tilt: `${rand(-14, 14).toFixed(1)}deg`,
        colour: COLOURS[i % COLOURS.length],
      }
    }),
  )
}

const EMOJI = ['🎉', '🥳', '🎊', '👍', '⭐', '🛌', '😴', '🍾', '✨', '🎈']

// Everything that goes off once the title lands, rolled fresh each run.
function makeParty() {
  return {
    burst: Array.from({ length: 50 }, (_, i) => ({
      a: `${(i / 50) * 360}deg`,
      d: `${rand(30, 60)}vmax`,
      colour: COLOURS[i % COLOURS.length],
    })),
    // a never-ending downpour
    rain: Array.from({ length: 110 }, (_, i) => ({
      left: `${rand(0, 100)}%`,
      delay: `${rand(0, 4)}s`,
      time: `${rand(2.2, 4.5)}s`,
      sway: `${rand(-12, 12)}vw`,
      size: `${rand(8, 16)}px`,
      round: Math.random() < 0.3,
      colour: COLOURS[i % COLOURS.length],
    })),
    // two cannons firing up from the bottom corners
    cannons: Array.from({ length: 60 }, (_, i) => ({
      side: i % 2 ? 'right' : 'left',
      x: `${(i % 2 ? -1 : 1) * rand(20, 70)}vw`,
      y: `${-rand(55, 100)}vh`,
      delay: `${rand(0, 0.35)}s`,
      colour: COLOURS[i % COLOURS.length],
    })),
    // emoji bouncing round the screen
    emoji: Array.from({ length: 14 }, (_, i) => ({
      char: EMOJI[i % EMOJI.length],
      left: `${i % 2 ? rand(2, 22) : rand(70, 90)}%`,
      top: `${rand(5, 80)}%`,
      delay: `${rand(0.1, 2.5)}s`,
      time: `${rand(0.9, 1.8)}s`,
      size: `${rand(34, 80)}px`,
    })),
  }
}

const TOTAL = START + 9 * LETTER_GAP + 0.9 // when the last letter lands

export default function Day12() {
  useFadeIn()
  const [run, setRun] = useState(0)
  const [landed, setLanded] = useState(false)
  const words = useMemo(makeLetters, [run])
  const party = useMemo(makeParty, [run])

  useEffect(() => {
    setLanded(false)
    let audio = null
    const timer = setTimeout(() => {
      setLanded(true)
      if (yayUrl) {
        audio = new Audio(yayUrl)
        audio.play().catch(() => {})
      }
    }, TOTAL * 1000)
    return () => {
      clearTimeout(timer)
      audio?.pause()
    }
  }, [run])

  return (
    <div
      className={`day12 ${landed ? 'day12--landed' : ''}`}
      onClick={() => setRun((n) => n + 1)}
    >
      <img className="day12__photo" src={photo} alt="Gabriel giving a thumbs up" key={`p${run}`} />

      {landed && <div className="day12__rays" aria-hidden="true" />}
      {landed && <div className="day12__frame" aria-hidden="true" />}

      <h1 className="day12__label" key={`l${run}`} aria-label="Rest day!!">
        {words.map((letters, w) => (
          <span className="day12__word" key={w}>
            {letters.map((l, i) => (
              <span
                className="day12__letter"
                key={i}
                style={{
                  '--x': l.x,
                  '--y': l.y,
                  '--spin': l.spin,
                  '--scale': l.scale,
                  '--tilt': l.tilt,
                  '--colour': l.colour,
                  '--i': i + w * 4,
                  animationDelay: landed ? undefined : `${l.delay}s`,
                }}
              >
                {l.char}
              </span>
            ))}
          </span>
        ))}
      </h1>

      {landed && (
        <p className="day12__sub" key={`s${run}`}>
          finish any unfinished previous days
        </p>
      )}

      {landed && (
        <div className="day12__party" aria-hidden="true" key={`b${run}`}>
          {party.rain.map((c, i) => (
            <span
              className={`day12__rain ${c.round ? 'day12__rain--round' : ''}`}
              key={`r${i}`}
              style={{
                left: c.left,
                width: c.size,
                height: c.round ? c.size : `calc(${c.size} * 0.55)`,
                background: c.colour,
                animationDuration: c.time,
                animationDelay: c.delay,
                '--sway': c.sway,
              }}
            />
          ))}
          {party.cannons.map((c, i) => (
            <span
              className={`day12__cannon day12__cannon--${c.side}`}
              key={`c${i}`}
              style={{ '--x': c.x, '--y': c.y, background: c.colour, animationDelay: c.delay }}
            />
          ))}
          {party.burst.map((c, i) => (
            <span
              className="day12__burst"
              key={`p${i}`}
              style={{ '--a': c.a, '--d': c.d, background: c.colour }}
            />
          ))}
          {party.emoji.map((e, i) => (
            <span
              className="day12__emoji"
              key={`e${i}`}
              style={{
                left: e.left,
                top: e.top,
                fontSize: e.size,
                animationDelay: `${e.delay}, calc(${e.delay} + 0.5s)`,
                animationDuration: `0.5s, ${e.time}`,
              }}
            >
              {e.char}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
