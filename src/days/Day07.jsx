// 7 December — win one, then you get the challenge.
//
// Twenty drop on Tilted Towers, one walks away. The challenge stays
// locked until you take a Victory Royale, and you can drop as many
// times as you like.
//
// The simulation is in day07-game.js and the 3D view is in
// day07-3d.js. This file owns the page: the loop, the controls and
// everything drawn in HTML on top.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createGame } from './day07-game.js'
import './Day07.css'

const DEFAULT_ITEMS = ['200 push-ups']

/**
 * Split "200 push-ups" into the number and the rest of it, so the
 * number can be counted up on screen the way a quest tally is.
 */
function tally(line) {
  const match = line.match(/^\s*(\d+)\s*(.*)$/)
  if (!match) return { n: null, text: line }
  return { n: Number(match[1]), text: match[2] || '' }
}

/**
 * A number that races up to where it is going and settles.
 * Returns the value so a bar can be filled with the same figure.
 */
function useCountUp(to, delay = 0, duration = 1900) {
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
function Quest({ line, index }) {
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

export default function Day07({ secret }) {
  // brief -> bus -> play -> dead | win -> challenge
  // The briefing is shown once; dropping again goes straight to the bus.
  const [phase, setPhase] = useState('brief')
  const [run, setRun] = useState(0)
  const [hud, setHud] = useState(null)
  const [feed, setFeed] = useState([])
  const [toast, setToast] = useState(null)
  const [result, setResult] = useState(null)
  const [touch, setTouch] = useState(false)
  const [hit, setHit] = useState(null)
  // Whether the browser has given us the mouse. While it has, the
  // crosshair in the middle is the mouse.
  const [locked, setLocked] = useState(false)
  // Some places will not hand over the mouse at all — an embedded
  // view, an old browser. There we fall back and stop asking.
  const [lockable, setLockable] = useState(true)

  const canvasRef = useRef(null)
  const mapRef = useRef(null)
  const gameRef = useRef(null)
  const viewRef = useRef(null)
  const rafRef = useRef(null)
  const lastRef = useRef(0)
  const toastTimer = useRef(null)
  const feedId = useRef(0)
  const hitTimer = useRef(null)
  const hitId = useRef(0)
  const briefed = useRef(false)
  const lockedRef = useRef(false)
  const rootRef = useRef(null)
  const dropTimer = useRef(null)

  const title = secret?.title?.trim() || 'THE DROP'
  const saved = (secret?.instructions ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const items = saved.length > 0 ? saved : DEFAULT_ITEMS

  /**
   * Fill the screen. Where the browser will not hand over the mouse,
   * this is the next best thing: the page is the whole display, so
   * there is nowhere else for the pointer to wander off to.
   */
  const goFullscreen = useCallback(() => {
    const root = rootRef.current
    if (!root || document.fullscreenElement) return
    // Not every place allows it — an embedded view, an iPhone. The
    // game plays perfectly well in a window, so a refusal is ignored
    // rather than reported.
    try {
      const asked = root.requestFullscreen?.()
      if (asked && typeof asked.catch === 'function') asked.catch(() => {})
    } catch {
      // nothing to do
    }
  }, [])

  const say = useCallback((text, kind) => {
    feedId.current += 1
    const entry = { id: feedId.current, text, kind }
    setFeed((current) => [...current.slice(-5), entry])
    setTimeout(() => setFeed((current) => current.filter((e) => e.id !== entry.id)), 4200)
  }, [])

  const flash = useCallback((text) => {
    setToast(text)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 1500)
  }, [])

  // ── the game ──────────────────────────────────────────────────────

  useEffect(() => {
    const game = createGame({
      onEvent(event) {
        if (event.type === 'down') {
          if (event.youDidIt) say(`You eliminated ${event.who}`, 'you')
          else if (event.youDied) say(`${event.by} eliminated you`, 'bad')
          else say(`${event.by} eliminated ${event.who}`, null)
        } else if (event.type === 'pickup') {
          flash(event.mega ? 'MEGA LASER!' : `PICKED UP ${event.what}`)
        } else if (event.type === 'hit') {
          hitId.current += 1
          setHit({ id: hitId.current, down: event.down })
          if (hitTimer.current) clearTimeout(hitTimer.current)
          hitTimer.current = setTimeout(() => setHit(null), 420)
        } else if (event.type === 'megagone') {
          say(`${event.who} has the mega laser`, 'mega')
        } else if (event.type === 'storm') {
          flash('THE STORM IS CLOSING IN')
        } else if (event.type === 'win') {
          setResult({ won: true, kills: event.kills })
          setPhase('win')
        } else if (event.type === 'dead') {
          setResult({ won: false, place: event.place })
          setPhase('dead')
        }
      },
    })
    gameRef.current = game
    setFeed([])
    setResult(null)

    // First time through you read the briefing and press DROP IN.
    // After that the bus leaves on its own.
    if (briefed.current) {
      setPhase('bus')
      dropTimer.current = setTimeout(() => setPhase('play'), 2600)
    } else {
      setPhase('brief')
    }

    return () => {
      if (dropTimer.current) clearTimeout(dropTimer.current)
      gameRef.current = null
    }
  }, [run, say, flash])

  /** Leave the briefing: board the bus, then drop. */
  const boardBus = useCallback(() => {
    goFullscreen()
    briefed.current = true
    setPhase('bus')
    if (dropTimer.current) clearTimeout(dropTimer.current)
    dropTimer.current = setTimeout(() => setPhase('play'), 2600)
  }, [goFullscreen])

  // ── the 3D view ───────────────────────────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current
    const game = gameRef.current
    if (!canvas || !game) return undefined

    // Loaded on demand. three.js is most of a megabyte, and nobody
    // opening day 3 should have to download it.
    let view = null
    let observer = null
    let gone = false

    import('./day07-3d.js').then(({ createRenderer }) => {
      if (gone) return
      view = createRenderer(canvas, game)
      viewRef.current = view

      const fit = () => {
        const w = canvas.clientWidth
        const h = canvas.clientHeight
        if (w && h) view.resize(w, h)
      }
      fit()
      observer = new ResizeObserver(fit)
      observer.observe(canvas)
    })

    return () => {
      gone = true
      observer?.disconnect()
      viewRef.current = null
      view?.dispose()
    }
  }, [run])

  // ── the loop ──────────────────────────────────────────────────────

  useEffect(() => {
    const running = phase === 'play'
    lastRef.current = performance.now()

    function frame(now) {
      const game = gameRef.current
      const view = viewRef.current
      if (game && view) {
        const dt = Math.min(0.05, (now - lastRef.current) / 1000)
        lastRef.current = now
        if (running) {
          // With the mouse captured, movement comes in as deltas in
          // look(); the pointer-position steering is only the fallback
          // for when it has not been given to us.
          // When the mouse is captured there is nothing to do here:
          // every movement has already been applied in look(). When it
          // is not, the pointer can run into the side of the window,
          // and this keeps you turning while it is pinned there.
          if (!lockedRef.current) view.edge(aimRef.current.nx, dt)
          game.update(dt)
        }
        view.render(dt)

        const map = mapRef.current
        if (map) {
          const mctx = map.getContext('2d')
          mctx.setTransform(1, 0, 0, 1, 0, 0)
          game.drawMap(mctx, map.width)
        }
      }
      rafRef.current = requestAnimationFrame(frame)
    }
    rafRef.current = requestAnimationFrame(frame)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [phase, run])

  useEffect(() => {
    const timer = setInterval(() => {
      if (gameRef.current) setHud(gameRef.current.snapshot())
    }, 90)
    return () => clearInterval(timer)
  }, [run])

  // ── keyboard ──────────────────────────────────────────────────────

  useEffect(() => {
    const held = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ']
    function down(e) {
      const game = gameRef.current
      if (!game) return
      const k = e.key.toLowerCase()
      if (held.includes(k)) e.preventDefault()
      if (k === ' ') game.setFiring(true)
      else game.keys.add(k)
    }
    function up(e) {
      const game = gameRef.current
      if (!game) return
      const k = e.key.toLowerCase()
      if (k === ' ') game.setFiring(false)
      else game.keys.delete(k)
    }
    function blur() {
      gameRef.current?.keys.clear()
      gameRef.current?.setFiring(false)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])

  // ── mouse: click once to take the mouse, then it aims ────────────
  //
  // Pointer lock, the way every shooter does it. The browser hides the
  // cursor, hands us raw movement, and the crosshair in the middle of
  // the screen becomes the mouse — so where you point is where you
  // shoot. Escape gives it back.
  //
  // If the browser refuses the lock, the old scheme still works: the
  // pointer's distance from the middle turns you.

  const aimRef = useRef({ nx: 0, ny: 0 })
  const lastMouse = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    function onMove(e) {
      if (document.pointerLockElement === canvas) {
        viewRef.current?.look(e.movementX, e.movementY)
        return
      }

      // Not captured, so work out the movement ourselves. Same thing
      // the browser would hand us: how far the mouse went since last
      // time, not where it happens to be sitting.
      const r = canvas.getBoundingClientRect()
      if (!r.width || !r.height) return
      const last = lastMouse.current
      if (last) viewRef.current?.look(e.clientX - last.x, e.clientY - last.y)
      lastMouse.current = { x: e.clientX, y: e.clientY }

      // and how close it is to the side, for the edge push
      aimRef.current = {
        nx: ((e.clientX - r.left) / r.width) * 2 - 1,
        ny: ((e.clientY - r.top) / r.height) * 2 - 1,
      }
    }

    // If the pointer gets away off the side of the page, keep turning
    // that way rather than silently stopping — so running out of desk
    // spins you round instead of losing the mouse.
    function onLeave() {
      lastMouse.current = null
      const nx = aimRef.current.nx
      aimRef.current = { nx: Math.abs(nx) > 0.4 ? Math.sign(nx) : 0, ny: aimRef.current.ny }
    }

    // Coming back in should not count as one enormous mouse movement.
    function onEnter() {
      lastMouse.current = null
      aimRef.current = { nx: 0, ny: aimRef.current.ny }
    }

    function onDown(e) {
      if (e.button !== 0) return
      if (lockable && document.pointerLockElement !== canvas) {
        // The click that grabs the mouse should not also fire the gun.
        const asked = canvas.requestPointerLock?.()
        if (asked && typeof asked.catch === 'function') asked.catch(() => setLockable(false))
        goFullscreen()
        return
      }
      gameRef.current?.setFiring(true)
    }

    function onUp() { gameRef.current?.setFiring(false) }

    function onLockChange() {
      const on = document.pointerLockElement === canvas
      lockedRef.current = on
      setLocked(on)
      // Let go of the trigger when the mouse is handed back, otherwise
      // pressing escape mid-burst leaves you firing forever.
      if (!on) gameRef.current?.setFiring(false)
    }

    function onLockError() {
      lockedRef.current = false
      setLocked(false)
      setLockable(false)
    }

    canvas.addEventListener('mousemove', onMove)
    canvas.addEventListener('mouseleave', onLeave)
    canvas.addEventListener('mouseenter', onEnter)
    canvas.addEventListener('mousedown', onDown)
    window.addEventListener('mouseup', onUp)
    document.addEventListener('pointerlockchange', onLockChange)
    document.addEventListener('pointerlockerror', onLockError)

    return () => {
      canvas.removeEventListener('mousemove', onMove)
      canvas.removeEventListener('mouseleave', onLeave)
      canvas.removeEventListener('mouseenter', onEnter)
      canvas.removeEventListener('mousedown', onDown)
      window.removeEventListener('mouseup', onUp)
      document.removeEventListener('pointerlockchange', onLockChange)
      document.removeEventListener('pointerlockerror', onLockError)
      if (document.pointerLockElement === canvas) document.exitPointerLock?.()
    }
  }, [run, lockable])

  // ── touch: left thumb walks, right thumb looks, button shoots ─────

  const stickTouch = useRef(null)
  const lookTouch = useRef(null)
  const [stickUi, setStickUi] = useState(null)

  function touchStart(e) {
    const game = gameRef.current
    if (!game) return
    setTouch(true)
    for (const t of e.changedTouches) {
      if (t.clientX < window.innerWidth / 2 && stickTouch.current === null) {
        stickTouch.current = { id: t.identifier, x: t.clientX, y: t.clientY }
        setStickUi({ x: t.clientX, y: t.clientY, dx: 0, dy: 0 })
        game.stick.active = true
      } else if (lookTouch.current === null) {
        lookTouch.current = { id: t.identifier, x: t.clientX, y: t.clientY }
      }
    }
  }

  function touchMove(e) {
    const game = gameRef.current
    if (!game) return
    for (const t of e.changedTouches) {
      if (stickTouch.current && t.identifier === stickTouch.current.id) {
        const dx = t.clientX - stickTouch.current.x
        const dy = t.clientY - stickTouch.current.y
        const len = Math.hypot(dx, dy) || 1
        const capped = Math.min(len, 56)
        game.stick.dx = (dx / len) * (capped / 56)
        game.stick.dy = (dy / len) * (capped / 56)
        setStickUi({ x: stickTouch.current.x, y: stickTouch.current.y, dx: (dx / len) * capped, dy: (dy / len) * capped })
      } else if (lookTouch.current && t.identifier === lookTouch.current.id) {
        viewRef.current?.look((t.clientX - lookTouch.current.x) * 2.2, (t.clientY - lookTouch.current.y) * 2.2)
        lookTouch.current.x = t.clientX
        lookTouch.current.y = t.clientY
      }
    }
  }

  function touchEnd(e) {
    const game = gameRef.current
    if (!game) return
    for (const t of e.changedTouches) {
      if (stickTouch.current && t.identifier === stickTouch.current.id) {
        stickTouch.current = null
        game.stick.active = false
        game.stick.dx = 0
        game.stick.dy = 0
        setStickUi(null)
      } else if (lookTouch.current && t.identifier === lookTouch.current.id) {
        lookTouch.current = null
      }
    }
  }

  const low = hud && hud.hp <= (hud.maxHp ?? 100) * 0.3
  const outside = hud?.storm?.outside
  const mega = hud?.gun?.tier === 'mythic'
  const playing = phase === 'play' || phase === 'bus'

  return (
    <div ref={rootRef} className={`day07 day07--${phase}${low ? ' day07--low' : ''}${outside ? ' day07--storm' : ''}${mega ? ' day07--mega' : ''}${locked ? ' day07--locked' : ''}`}>
      <canvas
        ref={canvasRef}
        className="day07__canvas"
        onTouchStart={touchStart}
        onTouchMove={touchMove}
        onTouchEnd={touchEnd}
        onTouchCancel={touchEnd}
      />

      {phase === 'brief' && (
        <div className="day07__brief" role="dialog" aria-modal="true" aria-label="How to play">
          <p className="day07__brieftag">07 DEC · TILTED TOWERS</p>
          <h1 className="day07__brieftitle">VICTORY ROYALE</h1>
          <p className="day07__briefsub">
            GET A VICTORY ROYALE TO SEE THE CHALLENGE.
          </p>

          <button className="day07__button day07__button--gold" type="button" onClick={boardBus}>
            DROP IN
          </button>
        </div>
      )}

      {phase === 'bus' && (
        <div className="day07__bus-screen">
          <div className="day07__bus" aria-hidden="true">
            <span className="day07__balloon" />
            <span className="day07__bus-body">BATTLE BUS</span>
          </div>
          <p className="day07__dropline">DROPPING INTO TILTED TOWERS</p>
          <p className="day07__dropsub">20 PLAYERS · LAST ONE STANDING TAKES THE CHALLENGE</p>
        </div>
      )}

      {playing && (
        <>
          <div className="day07__topleft">
            <div className="day07__stat">
              <span className="day07__statnum">{hud?.kills ?? 0}</span>
              <span className="day07__statlabel">ELIMS</span>
            </div>
            <div className="day07__stat">
              <span className="day07__statnum">{hud?.left ?? 20}</span>
              <span className="day07__statlabel">LEFT</span>
            </div>
          </div>

          <div className="day07__topright">
            <canvas ref={mapRef} className="day07__map" width={132} height={132} />
            <p className="day07__stormline">
              {hud?.storm?.closing ? 'STORM CLOSING' : 'STORM MOVES IN'}{' '}
              <b>{Math.ceil(hud?.storm?.timer ?? 0)}s</b>
            </p>
            <div className="day07__feed">
              {feed.map((e) => (
                <p key={e.id} className={`day07__feedline${e.kind ? ` day07__feedline--${e.kind}` : ''}`}>{e.text}</p>
              ))}
            </div>
          </div>

          <div className="day07__bottomleft">
            <div className="day07__bar day07__bar--shield">
              <span style={{ width: `${hud?.shield ?? 0}%` }} />
              <b>{hud?.shield ?? 0}</b>
            </div>
            <div className="day07__bar day07__bar--health">
              {/* the bar is a share of your maximum, which is no
                  longer the 100 everybody else has */}
              <span style={{ width: `${((hud?.hp ?? 400) / (hud?.maxHp ?? 400)) * 100}%` }} />
              <b>{hud?.hp ?? 400}</b>
            </div>
          </div>

          <div className={`day07__gun day07__gun--${hud?.gun?.tier ?? 'grey'}`}>
            {hud?.gun?.name ?? 'PISTOL'}
          </div>

          <div className={`day07__cross${hud?.onTarget ? ' day07__cross--on' : ''}`} aria-hidden="true">
            <i /><i />
          </div>
          {hit && (
            <span key={hit.id} className={`day07__hit${hit.down ? ' day07__hit--down' : ''}`} aria-hidden="true" />
          )}
          <div className="day07__turnzone" aria-hidden="true"><span /><span /></div>

          {lockable && !locked && !touch && <p className="day07__grab">CLICK TO AIM</p>}

          {toast && <p className="day07__toast">{toast}</p>}
          {outside && <p className="day07__warn">YOU ARE IN THE STORM</p>}
          {low && !outside && <div className="day07__blood" aria-hidden="true" />}

          {stickUi && (
            <div className="day07__stick" style={{ left: stickUi.x, top: stickUi.y }} aria-hidden="true">
              <span style={{ transform: `translate(${stickUi.dx}px, ${stickUi.dy}px)` }} />
            </div>
          )}

          {touch && (
            <button
              className="day07__fire"
              type="button"
              aria-label="Fire"
              onTouchStart={(e) => { e.preventDefault(); gameRef.current?.setFiring(true) }}
              onTouchEnd={(e) => { e.preventDefault(); gameRef.current?.setFiring(false) }}
            >
              FIRE
            </button>
          )}
        </>
      )}

      {phase === 'dead' && (
        <div className="day07__end">
          <p className="day07__place">#{result?.place ?? 20}</p>
          <h1 className="day07__endtitle">ELIMINATED</h1>
          <p className="day07__endsub">The challenge stays locked until you win one.</p>
          <button className="day07__button" type="button" onClick={() => setRun((n) => n + 1)}>DROP AGAIN</button>
        </div>
      )}

      {phase === 'win' && (
        <div className="day07__end day07__end--win">
          <p className="day07__crown" aria-hidden="true">👑</p>
          <p className="day07__hash">#1</p>
          <h1 className="day07__victory">VICTORY ROYALE</h1>
          <p className="day07__endsub">{result?.kills ?? 0} ELIMINATIONS</p>
          <button className="day07__button day07__button--gold" type="button" onClick={() => setPhase('challenge')}>
            CLAIM THE CHALLENGE
          </button>
        </div>
      )}

      {phase === 'challenge' && (
        <div className="day07__card">
          <p className="day07__unlocked">CHALLENGE UNLOCKED</p>
          <h1 className="day07__title">{title}</h1>

          <div className="day07__quests">
            {items.map((item, i) => (
              <Quest key={i} line={item} index={i} />
            ))}
          </div>

          <button className="day07__button day07__button--quiet" type="button" onClick={() => setRun((n) => n + 1)}>
            DROP AGAIN
          </button>
        </div>
      )}
    </div>
  )
}
