// The challenge, counted up on screen.
//
// Lives here rather than in Day07.jsx so that the night and the day
// do not have to import each other: Day07 pulls these acts in, and
// nothing goes back the other way.
import { useEffect, useState } from 'react'

/**
 * Split "200 push-ups" into the number and the rest of it, so the
 * number can be counted up on screen the way a quest tally is.
 */
export function tally(line) {
  const match = line.match(/^\s*(\d+)\s*(.*)$/)
  if (!match) return { n: null, text: line }
  return { n: Number(match[1]), text: match[2] || '' }
}

/**
 * A number that races up to where it is going and settles.
 * Returns the value so a bar can be filled with the same figure.
 */
export function useCountUp(to, delay = 0, duration = 1900) {
  const [n, setN] = useState(0)

  useEffect(() => {
    if (!to) return undefined
    let frame = 0
    const start = performance.now() + delay
    function tick(now) {
      const k = Math.min(1, Math.max(0, (now - start) / duration))
      // eases out, so it tears up through the numbers and lands softly
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))))
      if (k < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [to, delay, duration])

  return n
}

/** One line of the challenge: the count, the name, and a bar. */
export function Quest({ line, index }) {
  const { n, text } = tally(line)
  const count = useCountUp(n, 260 + index * 320)
  const done = n ? Math.min(1, count / n) : 0

  return (
    <div className="day07__quest">
      <p className="day07__questnum">
        {n ? count : ''}
        {n ? <b>/{n}</b> : null}
      </p>
      <p className="day07__questname">{n ? text : line}</p>
      {n ? (
        <div className="day07__questbar" aria-hidden="true">
          <span style={{ width: `${done * 100}%` }} />
        </div>
      ) : null}
    </div>
  )
}

/* ── the commentary ─────────────────────────────────── */
