// 15 December — THE MACHINE.
//
// A Roblox-style RNG spinner in a basement casino. Ten pulls. Most
// of them are small and forgettable; the fourth one stops the room,
// and the tenth one is INFINITY, which nobody has ever hit. Every
// pull is an exercise, and at the end you owe all ten of them at
// once, which is the joke.
//
// The table of rarities and exercises is in day15-rng.js.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { newRun, oddsLabel, reelFace, spinTime, SPINS } from './day15-rng.js'
import './Day15.css'

/** A number that rolls up to its target, for the odds counter. */
function useCountUp(to, run) {
  const [n, setN] = useState(0)
  useEffect(() => {
    let frame = 0
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 900)
      // ease out, so it slams up and settles
      setN(Math.round(to * (1 - Math.pow(1 - t, 3))))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [to, run])
  return n
}

export default function Day15({ secret }) {
  // intro | idle | spinning | reveal | done
  const [stage, setStage] = useState('intro')
  const [run, setRun] = useState(0)
  const [pulls, setPulls] = useState(() => newRun())
  const [at, setAt] = useState(0)          // how many pulls are done
  const [face, setFace] = useState(null)   // what the reel is showing
  const [won, setWon] = useState([])       // what you have collected

  const rafRef = useRef(null)
  const stageRef = useRef('intro')
  useEffect(() => { stageRef.current = stage }, [stage])

  const title = secret?.title?.trim() || 'THE MACHINE'

  const next = pulls[at] ?? null
  const landed = stage === 'reveal' ? won[won.length - 1] : null
  const bigOne = landed && (landed.rarity.key === 'ultra' || landed.rarity.key === 'infinity')

  // ── a pull ────────────────────────────────────────────────────────

  const spin = useCallback(() => {
    if (stageRef.current !== 'idle' && stageRef.current !== 'intro') return
    const pull = pulls[at]
    if (!pull) return

    setStage('spinning')
    const key = pull.rarity.key
    const length = spinTime(key)
    const start = performance.now()
    // the reel steps rather than runs: fast at first, then slower
    // and slower, which is the whole feel of one of these
    let nextStep = 0

    const frame = (now) => {
      const t = Math.min(1, (now - start) / length)
      if (now >= nextStep) {
        setFace(reelFace(key, t))
        // 28ms at the start, up to about 360ms as it dies
        nextStep = now + 28 + Math.pow(t, 3) * 340
      }
      if (t < 1) {
        rafRef.current = requestAnimationFrame(frame)
      } else {
        setFace(pull.rarity)
        setWon((list) => [...list, pull])
        setAt((n) => n + 1)
        setStage('reveal')
      }
    }
    rafRef.current = requestAnimationFrame(frame)
  }, [at, pulls])

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }, [])

  /** Clear the reveal and get ready for the next one. */
  const carryOn = useCallback(() => {
    if (at >= SPINS) setStage('done')
    else setStage('idle')
  }, [at])

  const again = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    setPulls(newRun())
    setAt(0)
    setWon([])
    setFace(null)
    setStage('idle')
    setRun((n) => n + 1)
  }, [])

  // space or enter works the machine, so you can hammer it
  useEffect(() => {
    function key(e) {
      if (e.key !== ' ' && e.key !== 'Enter') return
      e.preventDefault()
      if (stageRef.current === 'reveal') carryOn()
      else if (stageRef.current === 'idle' || stageRef.current === 'intro') spin()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [spin, carryOn])

  // ── the bill ──────────────────────────────────────────────────────

  const odds = useCountUp(landed?.rarity.odds ?? 0, won.length)

  const bill = useMemo(() => won.map((p) => p.task), [won])

  const shown = face ?? next?.rarity ?? null

  return (
    <div className={`day15 day15--${stage}${bigOne ? ` day15--big day15--${landed.rarity.key}` : ''}`}>
      {/* the room: a wall of lights that never stop moving */}
      <div className="day15__room" aria-hidden="true">
        <span className="day15__glow day15__glow--a" />
        <span className="day15__glow day15__glow--b" />
        <div className="day15__bulbs">
          {Array.from({ length: 28 }, (_, i) => (
            <i key={i} style={{ animationDelay: `${(i % 14) * 0.11}s` }} />
          ))}
        </div>
      </div>

      {stage === 'intro' && (
        <div className="day15__intro">
          <p className="day15__kicker">15 DEC · THE BASEMENT CASINO</p>
          <h1 className="day15__title">{title}</h1>
          <p className="day15__blurb">
            Ten pulls. Whatever the machine gives you, you owe. All of it,
            at the end, in one go.
          </p>
          <p className="day15__smallprint">
            It has never dropped an INFINITY. Statistically it never will.
          </p>
          <button className="day15__lever" type="button" onClick={spin}>
            PULL
          </button>
        </div>
      )}

      {stage !== 'intro' && stage !== 'done' && (
        <>
          <div className="day15__counter">
            <b>{Math.min(at + (stage === 'spinning' ? 1 : 0), SPINS) || 1}</b>
            <span>/ {SPINS}</span>
          </div>

          <div className="day15__machine">
            <div className="day15__window">
              <p className={`day15__face day15__face--${shown?.key ?? 'common'}`}>
                {shown?.name ?? '—'}
              </p>
              <p className="day15__odds">
                {stage === 'reveal' && landed
                  ? oddsLabel(odds)
                  : shown
                    ? oddsLabel(shown.odds)
                    : ''}
              </p>
            </div>

            {stage === 'spinning' && next?.rarity.hype && (
              <p className="day15__hype">{next.rarity.hype}</p>
            )}

            {stage === 'reveal' && landed && (
              <div className="day15__prize">
                <p className="day15__prizelabel">YOU OWE</p>
                <p className="day15__prizetask">{landed.task}</p>
                <button className="day15__lever" type="button" onClick={carryOn}>
                  {at >= SPINS ? 'SEE THE DAMAGE' : 'PULL AGAIN'}
                </button>
              </div>
            )}

            {stage === 'idle' && (
              <button className="day15__lever" type="button" onClick={spin}>
                PULL {at + 1} OF {SPINS}
              </button>
            )}
          </div>

          {/* what is already on the slip */}
          {won.length > 0 && stage !== 'spinning' && (
            <ol className="day15__slip">
              {won.map((p) => (
                <li key={p.n} className={`day15__sliprow day15__sliprow--${p.rarity.key}`}>
                  <b>{p.task}</b>
                  <small>{p.rarity.name}</small>
                </li>
              ))}
            </ol>
          )}
        </>
      )}

      {stage === 'done' && (
        <div className="day15__done">
          <p className="day15__kicker">THE MACHINE HAS FINISHED WITH YOU</p>
          <h1 className="day15__title">THE BILL</h1>
          <p className="day15__blurb">All ten. Today. In any order you like.</p>
          <ol className="day15__bill">
            {bill.map((task, i) => (
              <li key={won[i].n} className={`day15__billrow day15__billrow--${won[i].rarity.key}`}>
                <span className="day15__billtag">{won[i].rarity.name}</span>
                <b>{task}</b>
              </li>
            ))}
          </ol>
          <p className="day15__smallprint">
            You pulled an INFINITY. One in {RARITY_INFINITY_LABEL}. Nobody will believe you.
          </p>
          <button className="day15__lever day15__lever--quiet" type="button" onClick={again}>
            PULL IT ALL AGAIN
          </button>
        </div>
      )}

      {/* the cutscene for the two that matter */}
      {bigOne && (
        <div className={`day15__cut day15__cut--${landed.rarity.key}`} aria-hidden="true">
          <span className="day15__rays" />
          <span className="day15__burst" />
        </div>
      )}
    </div>
  )
}

const RARITY_INFINITY_LABEL = (999999999999).toLocaleString('en-GB')
