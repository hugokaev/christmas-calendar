// 7 December — a productive day.
//
// Four acts, in order, and you cannot skip any of them:
//
//   1. the scroll   twenty reels, because you were only going to
//                   look at your phone for a minute
//   2. the match    a hundred drop on Tilted Towers, one walks away,
//                   and it has to be you
//   3. the night    get to sleep while the phone keeps asking
//   4. the dream    where the challenge finally turns up
//
// Acts one, three and four are drawn by hand in the same flat
// paint.net way as Gabriel's day 4, and live in day07-reels.jsx and
// day07-night.jsx. Act two is the battle royale, which is the whole
// of the rest of this file: the simulation is in day07-game.js and
// the 3D view is in day07-3d.js.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createGame } from './day07-game.js'
import Reels from './day07-reels.jsx'
import Desk from './day07-desk.jsx'
import { Dinner, Sleep, Dream } from './day07-night.jsx'
import './Day07.css'
import './day07-acts.css'

const LOBBY_ART = new URL('../assets/day07-lobby.png', import.meta.url).href
const BUS_ART = new URL('../assets/day07-bus.png', import.meta.url).href

// The dream does not set a number, because the number is on your
// own phone. Settings, Screen Time, yesterday's total: that many
// reps, push-ups or sit-ups, in whatever mix you like.
const DEFAULT_ITEMS = [
  'open Screen Time on your phone and look at yesterday\'s total. that many minutes is that many reps.',
  'every rep is either a push-up or a sit-up. you choose which, every time.',
  'the split is yours — all push-ups, all sit-ups, or any mix. it only has to add up to the total.',
  'break them into as many sets across the day as you want. the total does not move.',
  'no rounding down. read it out to each other.',
]

/** What the Editor saved for today, or a sensible default. */
export function challengeOf(secret) {
  const saved = (secret?.instructions ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  return {
    title: secret?.title?.trim() || 'SCREEN TIME, SETTLED',
    items: saved.length > 0 ? saved : DEFAULT_ITEMS,
  }
}

// None of this touches the game. It is here so the kill feed is worth
// reading, which is most of why anybody watches these at all.

const pick = (list) => list[Math.floor(Math.random() * list.length)]

const THEY_GOT_THEM = [
  (by, who) => `${by} eliminated ${who}`,
  (by, who) => `${by} deleted ${who}`,
  (by, who) => `${by} cooked ${who}`,
  (by, who) => `${by} bonked ${who}`,
  (by, who) => `${by} folded ${who} like a deck chair`,
  (by, who) => `${by} sent ${who} back to the lobby`,
  (by, who) => `${who} logged off because of ${by}`,
  (by, who) => `${by} ratio'd ${who}`,
  (by, who) => `${by} made ${who} touch grass`,
  (by, who) => `${who} was not built for this. ${by} was.`,
  (by, who) => `${by} put ${who} in the bin`,
  (by, who) => `${who} got merked by ${by}`,
  (by, who) => `${by} ended ${who}'s whole career`,
  (by, who) => `${who} is writing a long post about ${by}`,
  (by, who) => `${by} clipped that. ${who} did not.`,
  (by, who) => `${who} rage quit. ${by} is unbothered.`,
  (by, who) => `${by} said no to ${who}`,
  (by, who) => `${who} has been asked to leave by ${by}`,
  (by, who) => `${by} 1v1'd ${who} and it was not close`,
  (by, who) => `${who} blames lag. ${by} blames ${who}.`,
]

const YOU_GOT_THEM = [
  (who) => `You eliminated ${who}`,
  (who) => `You cooked ${who}`,
  (who) => `${who} has left the chat`,
  (who) => `You sent ${who} home to think about it`,
  (who) => `${who} is telling their friends about you`,
  (who) => `You deleted ${who}. No notes.`,
  (who) => `${who} would like to speak to the manager`,
  (who) => `That was ${who}. That WAS ${who}.`,
  (who) => `You binned ${who}`,
  (who) => `${who} did not see that coming. Neither did you.`,
  (who) => `You ended ${who}. Clip it.`,
  (who) => `${who} is googling your name`,
  (who) => `Down goes ${who}. Absolute scenes.`,
  (who) => `${who} has left a one-star review`,
]

const THEY_GOT_YOU = [
  (by) => `${by} eliminated you`,
  (by) => `${by} cooked you. In front of everyone.`,
  (by) => `You were bonked by ${by}`,
  (by) => `${by} sent you to the lobby`,
  (by) => `${by} did that on a phone, probably`,
  (by) => `Beaten by ${by}. Sit with that.`,
  (by) => `${by} will remember this. So will you.`,
  (by) => `${by} binned you and did not look back`,
  (by) => `You lost to someone called ${by}`,
  (by) => `${by} is already fighting someone else`,
  (by) => `${by} clipped that. It is going around.`,
]

const STORM_LINES = [
  'THE STORM IS CLOSING IN',
  'THE PURPLE IS LAVA',
  'THE CIRCLE IS JUDGING YOU',
  'STORM INCOMING. NOT A METAPHOR.',
  'RUN. GENUINELY, RUN.',
  'THE MAP IS GETTING OPINIONS',
  'PURPLE. MOVING. TOWARDS YOU.',
  'THE STORM DOES NOT NEGOTIATE',
]

const DROP_LINES = [
  '100 DROPPED IN · 99 WILL REGRET IT',
  '100 PLAYERS · ONE CHALLENGE · NO REFUNDS',
  'EVERYONE HERE THINKS THEY ARE THE MAIN CHARACTER',
  '100 PLAYERS · LAST ONE STANDING TAKES THE CHALLENGE',
  'NINETY-NINE STRANGERS AND YOUR OWN POOR DECISIONS',
  'THE ENTIRE INTERNET, ARMED',
  'A HUNDRED MEMES. ONE SURVIVES. PROBABLY NOT YOU.',
  '100 PLAYERS · 99 PROBLEMS',
]

const WIN_BRAGS = [
  'THEY WILL SPEAK OF THIS IN THE LOBBY',
  'UNDEFEATED, UNBOTHERED, UNEMPLOYED',
  'SOMEBODY IS RAGE-QUITTING RIGHT NOW',
  'THE LOBBY HAS GONE VERY QUIET',
  'CERTIFIED. ABSOLUTELY COOKED THEM.',
  'NINETY-NINE PEOPLE HAD A WORSE DAY THAN YOU',
  'FIRST OUT OF A HUNDRED. SAY IT OUT LOUD.',
]

// Two kills close together is worth shouting about, and shouting
// about it is most of what makes one of these fun. The window is
// generous on purpose: six seconds, so a shotgun scrap counts.
const STREAK_WINDOW = 6000
const STREAKS = {
  2: 'DOUBLE KILL',
  3: 'TRIPLE KILL · CALM DOWN',
  4: 'QUAD KILL · WHO ARE YOU',
  5: 'RAMPAGE · GENUINELY UNWELL',
  6: 'SIX IN A ROW · SEEK HELP',
  7: 'SEVEN · THE LOBBY IS SCARED',
}
const BIG_STREAK = 'UNSTOPPABLE · NOBODY IS HAVING FUN BUT YOU'

// Called out as the lobby empties, so the match has a shape to it
// instead of just a number quietly going down.
const MILESTONES = {
  75: '25 GONE ALREADY',
  50: 'HALF THE LOBBY IS OUT',
  25: 'TOP 25 · YOU ARE STILL HERE',
  10: 'TOP 10 · THIS IS GETTING SERIOUS',
  5: 'FINAL FIVE',
  3: 'FINAL THREE · NO PRESSURE',
  2: 'ONE V ONE. JUST YOU AND THEM.',
}

/** Something unkind, scaled to how badly it went. */
function roast(place) {
  if (place === 2) return 'SECOND. THE FIRST LOSER.'
  if (place <= 5) return 'TOP FIVE OUT OF A HUNDRED. NOBODY PUTS THAT ON A T-SHIRT.'
  if (place <= 10) return 'TOP TEN. NEARLY SOMEBODY.'
  if (place <= 25) return 'TOP TWENTY-FIVE. THE PARTICIPATION END OF GOOD.'
  if (place <= 50) return 'HALFWAY. LITERALLY AVERAGE.'
  if (place <= 80) return 'YOU WERE THERE. THAT IS ABOUT ALL.'
  if (place <= 97) return 'DROPPED IN. LOOKED AROUND. DIED.'
  return 'LAST. OUT OF A HUNDRED. ON PURPOSE?'
}

/**
 * Act two: the match.
 *
 * Unchanged from when this was the whole day, except that winning
 * now hands you to the night rather than to the challenge.
 */
export function BattleRoyale({ onWin }) {
  // brief -> bus -> play -> dead | win
  // The briefing is shown once; dropping again goes straight to the bus.
  const [phase, setPhase] = useState('brief')
  const [run, setRun] = useState(0)
  const [paused, setPaused] = useState(false)
  const [near, setNear] = useState(null)
  const phaseRef = useRef('brief')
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
  // A streak is a count and the time of the last kill. Refs, not
  // state: kills arrive from the game loop, and two in the same
  // frame would both read the same stale count.
  const streak = useRef({ n: 0, at: 0 })
  const calledOut = useRef(new Set())
  const hitTimer = useRef(null)
  const hitId = useRef(0)
  const briefed = useRef(false)
  const lockedRef = useRef(false)
  const rootRef = useRef(null)
  const dropTimer = useRef(null)

  // chosen once a run, so they hold still while you read them
  useEffect(() => {
    streak.current = { n: 0, at: 0 }
    calledOut.current = new Set()
  }, [run])

  // A share of your maximum, not a raw number: the player has far
  // more health than everybody else, so "under 50" means nothing.
  const hurtLevel = useMemo(() => {
    if (!hud || hud.hp <= 0) return null
    const share = hud.hp / (hud.maxHp || 1)
    if (share <= 0.18) return 'critical'
    if (share <= 0.38) return 'low'
    return null
  }, [hud])

  const dropLine = useMemo(() => pick(DROP_LINES), [run])
  const winBrag = useMemo(() => pick(WIN_BRAGS), [run])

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
          if (event.youDidIt) {
            say(pick(YOU_GOT_THEM)(event.who), 'you')
            const now = Date.now()
            const run = streak.current
            run.n = now - run.at < STREAK_WINDOW ? run.n + 1 : 1
            run.at = now
            if (run.n >= 2) flash(STREAKS[run.n] || BIG_STREAK)
          }
          else if (event.youDied) say(pick(THEY_GOT_YOU)(event.by), 'bad')
          else say(pick(THEY_GOT_THEM)(event.by, event.who), null)
        } else if (event.type === 'pickup') {
          flash(event.mega ? 'MEGA LASER. THIS IS NOT BALANCED.' : `PICKED UP ${event.what}`)
        } else if (event.type === 'hit') {
          hitId.current += 1
          setHit({ id: hitId.current, down: event.down })
          if (hitTimer.current) clearTimeout(hitTimer.current)
          hitTimer.current = setTimeout(() => setHit(null), 420)
        } else if (event.type === 'megagone') {
          say(`${event.who} has the mega laser. That is YOUR laser.`, 'mega')
        } else if (event.type === 'storm') {
          flash(pick(STORM_LINES))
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
      setPaused(false)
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
    setPaused(false)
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
    const running = phase === 'play' && !paused
    lastRef.current = performance.now()

    function frame(now) {
      const game = gameRef.current
      const view = viewRef.current
      if (game && view) {
        // capped, so coming back from the menu does not advance the
        // whole match in one enormous frame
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
  }, [phase, run, paused])

  useEffect(() => {
    const timer = setInterval(() => {
      if (gameRef.current) {
        const snap = gameRef.current.snapshot()
        setHud(snap)
        setNear(gameRef.current.nearby())
        // shout when the lobby crosses a round number, once each
        const line = MILESTONES[snap.left]
        if (line && !calledOut.current.has(snap.left) && phaseRef.current === 'play') {
          calledOut.current.add(snap.left)
          flash(line)
        }
      }
    }, 90)
    return () => clearInterval(timer)
  }, [run, flash])

  // ── keyboard ──────────────────────────────────────────────────────

  useEffect(() => {
    const held = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ']
    function down(e) {
      const game = gameRef.current
      if (!game) return
      const k = e.key.toLowerCase()
      // Escape drops out to the menu and gives the mouse back. The
      // browser releases pointer lock on Escape whatever we do, so
      // the menu has to come up with it or you are left aiming with
      // a cursor you cannot see.
      if (k === 'e') {
        game.grab()
        return
      }
      if (k === 'escape') {
        // Only ever opens the menu, never closes it. The browser
        // drops pointer lock on Escape no matter what we do, and
        // that fires its own handler which also pauses — so a
        // toggle here meant one press counted twice and the menu
        // flickered straight back open. BACK IN is how you resume.
        game.keys.clear()
        game.setFiring(false)
        setPaused(true)
        return
      }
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
      if (!on) {
        gameRef.current?.setFiring(false)
        gameRef.current?.keys.clear()
        // the mouse is loose now, so do not leave the game running
        // underneath an invisible cursor
        if (phaseRef.current === 'play') setPaused(true)
      }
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
  // keep the ref in step for the handlers that are not re-made on
  // every render
  phaseRef.current = phase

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

      {phase === 'play' && !paused && near && (
        <p className={`day07__grab${near.mega ? ' is-mega' : ''}`}>
          <b>E</b> {near.mega ? 'TAKE THE MEGA LASER' : `PICK UP ${near.what}`}
        </p>
      )}

      {paused && phase === 'play' && (
        <div className="day07__pause" role="dialog" aria-modal="true" aria-label="Paused">
          <p className="day07__pausetag">PAUSED · NOBODY ELSE STOPPED</p>
          <h1 className="day07__pausetitle">TAKE A BREATH</h1>
          <p className="day07__pausesub">
            Your mouse is yours again. WASD to move, click or space to
            shoot, E to pick things up, Escape to come back here.
          </p>
          <button
            className="day07__button day07__button--gold"
            type="button"
            onClick={() => {
              setPaused(false)
              const canvas = canvasRef.current
              if (lockable && canvas && document.pointerLockElement !== canvas) {
                const asked = canvas.requestPointerLock?.()
                if (asked && typeof asked.catch === 'function') asked.catch(() => {})
              }
            }}
          >
            BACK IN
          </button>
          <button className="day07__button" type="button" onClick={() => setRun((n) => n + 1)}>
            DROP AGAIN
          </button>
        </div>
      )}

      {phase === 'brief' && (
        <div className="day07l" role="dialog" aria-modal="true" aria-label="Lobby">
          <img className="day07l__room" src={LOBBY_ART} alt="" draggable="false" />
          <header className="day07l__top">
            <h1 className="day07l__logo">NITE<span>FORT</span></h1>
            <nav className="day07l__tabs" aria-hidden="true">
              <b>BATTLE ROYALE</b>
              <i>LOCKER</i>
              <i>ITEM SHOP</i>
              <i>CAREER</i>
            </nav>
          </header>

          <div className="day07l__panel">
            <p className="day07l__mode">SOLO · 100 PLAYERS</p>
            <p className="day07l__place">TILTED TOWERS</p>
            <button className="day07l__start" type="button" onClick={boardBus}>
              START BATTLE ROYALE
            </button>
            <p className="day07l__note">one productive thing today. win, and you can go to bed.</p>
          </div>

          <div className="day07l__party" aria-hidden="true">
            <span className="day07l__slot">YOU</span>
            <span className="day07l__slot is-empty">+</span>
            <span className="day07l__slot is-empty">+</span>
            <span className="day07l__slot is-empty">+</span>
          </div>
        </div>
      )}

      {phase === 'bus' && (
        <div className="day07b">
          <div className="day07b__sky" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <i key={i} style={{ '--n': i }} />
            ))}
          </div>
          <img className="day07b__bus" src={BUS_ART} alt="" draggable="false" />
          <div className="day07b__ground" aria-hidden="true" />
          <p className="day07b__line">DROPPING INTO TILTED TOWERS</p>
          <p className="day07b__sub">{dropLine}</p>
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

          {/* Low health, impossible to miss: the edges of the screen
              go red and start beating, faster the closer you are to
              going down. Reading a number in the corner mid-fight is
              not something anybody actually does. */}
          {hurtLevel && (
            <span className={`day07__danger day07__danger--${hurtLevel}`} aria-hidden="true" />
          )}
          {hurtLevel === 'critical' && (
            <p className="day07__dangerword" aria-hidden="true">CRITICAL</p>
          )}

          <div className="day07__bottomleft">
            <div className="day07__bar day07__bar--shield">
              <span style={{ width: `${hud?.shield ?? 0}%` }} />
              <b>{hud?.shield ?? 0}</b>
            </div>
            <div className={`day07__bar day07__bar--health${hurtLevel ? ` day07__bar--${hurtLevel}` : ''}`}>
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
        <div className="day07__end day07__end--dead">
          <span className="day07__deadflash" aria-hidden="true" />
          <h1 className="day07__chud" aria-label="CHUD">CHUD</h1>
          <p className="day07__place">#{result?.place ?? 100}</p>
          <h1 className="day07__endtitle">ELIMINATED</h1>
          <p className="day07__endsub">{roast(result?.place ?? 20)}</p>
          <p className="day07__endnote">No win, no challenge. Those are the rules. I did not write them.</p>
          <button className="day07__button" type="button" onClick={() => setRun((n) => n + 1)}>DROP AGAIN</button>
        </div>
      )}

      {phase === 'win' && (
        <div className="day07__end day07__end--win">
          <span className="day07v__rays" aria-hidden="true" />
          <p className="day07__hash">#1</p>
          <h1 className="day07__victory">VICTORY ROYALE</h1>
          <div className="day07v__stats">
            <span><b>{result?.kills ?? 0}</b>ELIMINATIONS</span>
            <span><b>1</b>PLACE</span>
            <span><b>100</b>PLAYERS</span>
          </div>
          <p className="day07__endnote">{winBrag}</p>
          <button className="day07v__continue" type="button" onClick={onWin}>
            CONTINUE
          </button>
        </div>
      )}

    </div>
  )
}

// ── the day ─────────────────────────────────────────────────────────
//
// Four acts, in order. Each one hands over to the next and there is
// no way round any of them, which is the point: it is meant to be a
// productive day and it takes until you are unconscious to get one
// productive thing out of it.

export default function Day07({ secret }) {
  // reels -> desk -> match -> dinner -> sleep -> dream
  const [act, setAct] = useState('reels')
  const [day, setDay] = useState(0)         // bumped to start the whole thing over

  const challenge = useMemo(() => challengeOf(secret), [secret])

  const toDesk = useCallback(() => setAct('desk'), [])
  const toMatch = useCallback(() => setAct('match'), [])
  const toDinner = useCallback(() => setAct('dinner'), [])
  const toSleep = useCallback(() => setAct('sleep'), [])
  const toDream = useCallback(() => setAct('dream'), [])
  const again = useCallback(() => {
    setAct('reels')
    setDay((n) => n + 1)
  }, [])

  if (act === 'desk') return <Desk key={`k${day}`} onReady={toMatch} />
  if (act === 'match') return <BattleRoyale key={`m${day}`} onWin={toDinner} />
  if (act === 'dinner') return <Dinner key={`e${day}`} onDone={toSleep} />
  if (act === 'sleep') return <Sleep key={`s${day}`} onDone={toDream} />
  if (act === 'dream') return <Dream challenge={challenge} onAgain={again} />
  return <Reels key={`r${day}`} onDone={toDesk} />
}
