// 11 December — DODGE.
//
// A minute of Christmas being thrown at you, hard. Move with the
// mouse, or your finger. Everything that hits you is added to the
// bill, and the bill is the challenge.
//
// The game itself is in day11-game.js; that filename deliberately
// does not look like Day11.jsx, so the day-finder in index.js skips
// it. The scale of the punishment is in toll() over there too.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createGame, toll, RUN } from './day11-game.js'
import './Day11.css'

export default function Day11({ secret }) {
  const [stage, setStage] = useState('brief')   // brief | play | done
  const [hits, setHits] = useState(0)
  const [left, setLeft] = useState(RUN)
  const [bump, setBump] = useState(0)

  const canvasRef = useRef(null)
  const gameRef = useRef(null)
  const tick = useRef(null)

  const title = secret?.title?.trim() || 'DODGE'

  const end = useCallback((total) => {
    setHits(total)
    setStage('done')
  }, [])

  useEffect(() => {
    if (stage !== 'play') return undefined
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const game = createGame(canvas, {
      onHit: (n) => { setHits(n); setBump((b) => b + 1) },
      onEnd: end,
    })
    gameRef.current = game
    game.resize()
    game.start()

    // the clock on screen, which does not need to be every frame
    tick.current = setInterval(() => setLeft(Math.max(0, RUN - game.time)), 100)

    function move(e) {
      const rect = canvas.getBoundingClientRect()
      const point = e.touches ? e.touches[0] : e
      game.aim(point.clientX - rect.left, point.clientY - rect.top)
    }
    function touch(e) { e.preventDefault(); move(e) }

    window.addEventListener('mousemove', move)
    canvas.addEventListener('touchstart', touch, { passive: false })
    canvas.addEventListener('touchmove', touch, { passive: false })
    window.addEventListener('resize', game.resize)

    return () => {
      game.stop()
      clearInterval(tick.current)
      window.removeEventListener('mousemove', move)
      canvas.removeEventListener('touchstart', touch)
      canvas.removeEventListener('touchmove', touch)
      window.removeEventListener('resize', game.resize)
    }
  }, [stage, end])

  function go() {
    setHits(0)
    setLeft(RUN)
    setBump(0)
    setStage('play')
  }

  const bill = toll(hits)

  return (
    <div className={`day11 day11--${stage}`}>
      {stage !== 'brief' && <canvas ref={canvasRef} className="day11__canvas" />}

      {stage === 'play' && (
        <>
          <div className="day11__clock" aria-hidden="true">
            <span style={{ width: `${(left / RUN) * 100}%` }} />
          </div>

          <div className="day11__hud">
            <p className="day11__time">{Math.ceil(left)}s</p>
            <p className={`day11__hits${bump ? ' day11__hits--bump' : ''}`} key={bump}>
              <b>{hits}</b> HIT{hits === 1 ? '' : 'S'}
            </p>
          </div>

          {hits > 0 && (
            <p className="day11__owed" aria-live="off">
              {bill.map((row) => `${row.amount} ${row.name}`).join('  ·  ')}
            </p>
          )}
        </>
      )}

      {stage === 'brief' && (
        <div className="day11__card">
          <p className="day11__tag">11 DEC</p>
          <h1 className="day11__title">{title}</h1>
          <p className="day11__blurb">
            ONE MINUTE. MOVE WITH THE MOUSE, OR YOUR FINGER. EVERYTHING THAT
            TOUCHES YOU GOES ON THE BILL, AND IT GETS FASTER.
          </p>
          <p className="day11__warn">YOU ARE GOING TO GET HIT.</p>
          <button className="day11__go" type="button" onClick={go}>START</button>
        </div>
      )}

      {stage === 'done' && (
        <div className="day11__card day11__card--done">
          <p className="day11__tag">YOU WERE HIT</p>
          <h1 className="day11__final">{hits}<small>&times;</small></h1>
          <p className="day11__verdict">
            {hits === 0 ? 'NOTHING TOUCHED YOU. NOBODY WILL BELIEVE YOU.'
              : hits <= 8 ? 'LIGHT WORK.'
              : hits <= 20 ? 'THAT IS GOING TO SHOW.'
              : hits <= 32 ? 'YOU STOOD IN FRONT OF MOST OF IT.'
              : 'CLEAR YOUR EVENING.'}
          </p>

          {bill.length === 0 ? (
            <p className="day11__none">NOTHING OWED. HAVE THE DAY OFF.</p>
          ) : (
            <ul className="day11__list">
              {bill.map((row, i) => (
                <li key={row.name} style={{ animationDelay: `${i * 80}ms` }}>
                  <b>{row.amount}</b> {row.name}
                </li>
              ))}
            </ul>
          )}

          <button className="day11__go" type="button" onClick={go}>GO AGAIN</button>
        </div>
      )}
    </div>
  )
}
