// 1 December — Santa reads your file.
//
// Press the button and watch: the sun goes down over the valley, the
// northern lights come up, the sleigh crosses the moon, and then the
// man himself walks on and has a look through your year. It does not
// go well for you.
//
// The picture is pixel art drawn in day01-scene.js, from the sprites
// in day01-art.js. Those filenames deliberately do not look like
// Day01.jsx, so the day-finder in index.js ignores them.
//
// The challenge comes from Editor -> 1 December when something has
// been saved there, and is 100 push-ups until then.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createScene, BEATS } from './day01-scene.js'
import './Day01.css'

const DEFAULT_CHALLENGE = '100 PUSH UPS'

/** How long each line sits on screen once it has finished typing. */
const HOLD = 1500
const TYPE = 32

function stillPlease() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

/** Split "100 push ups" into the number and the rest. */
function split(text) {
  const match = text.match(/^\s*(\d+)\s*(.*)$/)
  if (!match) return { number: null, rest: text }
  return { number: match[1], rest: match[2] }
}

export default function Day01({ secret }) {
  const [stage, setStage] = useState('start')   // start | show | done
  const [line, setLine] = useState(-1)
  const [typed, setTyped] = useState('')

  const canvasRef = useRef(null)
  const sceneRef = useRef(null)
  const startRef = useRef(0)
  const rafRef = useRef(null)
  const lineRef = useRef(-1)
  const moodRef = useRef('wave')

  // What he is going to make you do. Whatever is saved in the editor
  // wins, so the line he says and the card at the end always agree.
  const challenge = useMemo(() => {
    const saved = (secret?.instructions ?? '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)[0]
    return (saved || DEFAULT_CHALLENGE).toUpperCase()
  }, [secret])

  const lines = useMemo(() => [
    { text: 'HO HO HO, MERRY CHRISTMAS!', mood: 'wave' },
    { text: 'I HOPE YOU HAVE BEEN GOOD THIS YEAR.', mood: 'wave' },
    { text: 'LET ME READ THROUGH YOUR FILE.', mood: 'read' },
    { text: 'OH. OH NO. THIS IS BAD.', mood: 'read' },
    { text: 'THIS IS NOT GOING TO BE A GOOD CHRISTMAS FOR YOU.', mood: 'cross' },
    { text: 'HIT THE ROAD, DUDE.', mood: 'cross' },
    { text: `I'LL START IT OUT LIGHT FOR TODAY. ${challenge}!!`, mood: 'point' },
    { text: 'REMEMBER TO STRETCH!', mood: 'point' },
  ], [challenge])

  const mood = line < 0 ? 'wave' : lines[Math.min(line, lines.length - 1)].mood

  // ── the picture ───────────────────────────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const scene = createScene(canvas)
    sceneRef.current = scene
    scene.resize()

    // Anyone who has asked for less movement gets the scene as it is
    // when he arrives, rather than the whole fly-past.
    if (stillPlease() && startRef.current === 0) {
      startRef.current = performance.now() - BEATS.arrive * 1000
    }
    if (startRef.current === 0) startRef.current = performance.now()

    const holding = stage === 'start'

    function frame(now) {
      rafRef.current = requestAnimationFrame(frame)
      const elapsed = (now - startRef.current) / 1000
      // The opening screen holds the picture at dusk, with only the
      // snow still moving.
      const t = holding ? 0.3 : elapsed
      scene.draw(t, { mood: moodRef.current, snowTime: elapsed })
      // once he is in place, he starts talking
      if (!holding && t >= BEATS.arrive && lineRef.current < 0) {
        lineRef.current = 0
        setLine(0)
      }
    }

    rafRef.current = requestAnimationFrame(frame)
    window.addEventListener('resize', scene.resize)

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', scene.resize)
    }
  }, [stage])

  // The loop reads the mood through a ref, so changing line does not
  // tear down and rebuild the whole scene.
  useEffect(() => { moodRef.current = mood }, [mood])

  // ── the talking ───────────────────────────────────────────────────

  useEffect(() => {
    if (stage !== 'show' || line < 0 || line >= lines.length) return undefined
    const text = lines[line].text
    setTyped('')

    let i = 0
    const typer = setInterval(() => {
      i += 1
      setTyped(text.slice(0, i))
      if (i >= text.length) clearInterval(typer)
    }, TYPE)

    const after = setTimeout(() => {
      if (line + 1 >= lines.length) {
        setStage('done')
      } else {
        lineRef.current = line + 1
        setLine(line + 1)
      }
    }, text.length * TYPE + HOLD)

    return () => {
      clearInterval(typer)
      clearTimeout(after)
    }
  }, [stage, line, lines])

  // ── clicking: skip the fly-past, then hurry him along ────────────

  const nudge = useCallback(() => {
    if (stage !== 'show') return
    const t = (performance.now() - startRef.current) / 1000
    if (t < BEATS.arrive) {
      startRef.current = performance.now() - BEATS.arrive * 1000
      return
    }
    if (line < 0) return
    const text = lines[line].text
    if (typed.length < text.length) {
      setTyped(text)
      return
    }
    if (line + 1 >= lines.length) setStage('done')
    else { lineRef.current = line + 1; setLine(line + 1) }
  }, [stage, line, typed, lines])

  function begin() {
    startRef.current = 0
    lineRef.current = -1
    setLine(-1)
    setTyped('')
    setStage('show')
  }

  const { number, rest } = split(challenge)

  return (
    <div className={`day01 day01--${stage}`}>
      <canvas ref={canvasRef} className="day01__canvas" onClick={nudge} />

      {stage === 'start' && (
        <div className="day01__open">
          <p className="day01__date">1 DECEMBER</p>
          <button className="day01__go" type="button" onClick={begin}>
            IT&rsquo;S TIME
          </button>
        </div>
      )}

      {stage === 'show' && line >= 0 && (
        <div className="day01__talk" onClick={nudge}>
          <p className="day01__who">SANTA</p>
          <p className="day01__says">
            {typed}
            <b className="day01__caret" aria-hidden="true" />
          </p>
        </div>
      )}

      {stage === 'show' && (
        <p className="day01__skip" aria-hidden="true">CLICK TO SKIP</p>
      )}

      {stage === 'done' && (
        <div className="day01__card">
          <p className="day01__label">TODAY</p>
          {number ? (
            <>
              <p className="day01__big">{number}</p>
              <p className="day01__what">{rest}</p>
            </>
          ) : (
            <p className="day01__what day01__what--only">{challenge}</p>
          )}
          <p className="day01__stretch">REMEMBER TO STRETCH</p>
          <button className="day01__again" type="button" onClick={begin}>
            WATCH AGAIN
          </button>
        </div>
      )}
    </div>
  )
}
