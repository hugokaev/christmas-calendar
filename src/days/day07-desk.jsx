// 7 December, between the phone and the match: getting on the
// computer and opening Nitefort.
//
// It is an animation rather than anything you play. The only thing
// to do is watch a loading bar, which is exactly what opening a
// game actually is.
import { useEffect, useRef, useState } from 'react'

const DESK = new URL('../assets/day07-desk.png', import.meta.url).href

/** What the screen says, and how long it sits there. */
const BEATS = [
  { at: 0, kind: 'off', line: '' },
  { at: 900, kind: 'boot', line: 'no signal' },
  { at: 1900, kind: 'desktop', line: '' },
  { at: 3100, kind: 'splash', line: '' },
  { at: 4300, kind: 'loading', line: 'Loading' },
  { at: 7600, kind: 'ready', line: '' },
]

const TIPS = [
  'TIP: you could have done this at nine in the morning',
  'TIP: the storm is not a metaphor',
  'TIP: nobody has ever won on their first drop',
  'TIP: half the day is gone already',
]

export default function Desk({ onReady }) {
  const [beat, setBeat] = useState(0)
  const [pct, setPct] = useState(0)
  const tip = useRef(TIPS[Math.floor(Math.random() * TIPS.length)])

  useEffect(() => {
    const timers = BEATS.map((b, i) => setTimeout(() => setBeat(i), b.at))
    return () => timers.forEach(clearTimeout)
  }, [])

  // the loading bar, which rushes and then thinks about it
  useEffect(() => {
    if (BEATS[beat].kind !== 'loading') return undefined
    const start = performance.now()
    let frame = 0
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 3100)
      const eased = t < 0.55 ? t * 1.55 : 0.85 + (t - 0.55) * 0.33
      setPct(Math.min(100, Math.round(eased * 100)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [beat])

  const kind = BEATS[beat].kind

  return (
    <div className={`day07k day07k--${kind}`}>
      {/* the stage is the same shape as the drawing, so the screen
          lands on the monitor whatever shape the window is */}
      <div className="day07k__stage">
      <img className="day07k__room" src={DESK} alt="" draggable="false" />

      <div className="day07k__screen">
        {kind === 'off' && <span className="day07k__noise" />}

        {kind === 'boot' && (
          <div className="day07k__boot">
            <p>NITEFORT SYSTEMS</p>
            <p className="day07k__dim">checking memory . . . ok</p>
            <p className="day07k__dim">checking resolve . . . none found</p>
          </div>
        )}

        {kind === 'desktop' && (
          <div className="day07k__desktop">
            <span className="day07k__icon">
              <i />
              <b>nitefort.exe</b>
            </span>
            <span className="day07k__cursor" />
          </div>
        )}

        {(kind === 'splash' || kind === 'loading' || kind === 'ready') && (
          <div className="day07k__splash">
            <h1 className="day07k__logo">
              NITE<span>FORT</span>
            </h1>
            {kind === 'loading' && (
              <>
                <div className="day07k__bar"><i style={{ width: `${pct}%` }} /></div>
                <p className="day07k__pct">{pct}%</p>
                <p className="day07k__tip">{tip.current}</p>
              </>
            )}
            {kind === 'ready' && (
              <button className="day07k__play" type="button" onClick={onReady}>
                PLAY
              </button>
            )}
          </div>
        )}
      </div>
      </div>

      <p className="day07k__say">
        {kind === 'off' && 'You sit down at the computer.'}
        {kind === 'boot' && 'It takes a moment. It always takes a moment.'}
        {kind === 'desktop' && 'There is only one icon that matters.'}
        {kind === 'splash' && 'Nitefort.'}
        {kind === 'loading' && 'This is the productive part of the day.'}
        {kind === 'ready' && ''}
      </p>
    </div>
  )
}
