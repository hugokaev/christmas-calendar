// 3 December — a night in the chateau.
//
// Four rooms, four puzzles, four numbers, and a front door that wants
// them in an order you are not told until the end. The hall gives you
// the library, the library the parlour, the parlour the kitchen, and
// the kitchen finally tells you the order. Everything is drawn fresh
// each game.
//
// The rooms are in day03-rooms.js. He is two pictures — head and the
// rest of him — and the top one jumps while he talks, the way South
// Park does Canadians. Both came from Hugo.
//
// The paintings are public domain (Wikimedia Commons): Koekkoek's
// chateau in winter, Richardson's gothic interior, Pugin's library at
// Cassiobury, Tissot's fireplace, and a Dutch kitchen scene.
//
// The challenge text comes from Editor -> 3 December.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ROOMS, ORDER, DIGIT_ROOMS, newGame, fuseFlip, DIAL_MOVES } from './day03-rooms.js'
import chateau from '../assets/day03-chateau.jpg'
import khaledHead from '../assets/day03-khaled-head.png'
import khaledBody from '../assets/day03-khaled-body.png'
import './Day03.css'

const DEFAULT_ITEMS = [
  '20 crunches',
  '20 leg raises',
  '20 bicycle crunches',
  '20 bird dog',
  '20 leg raises',
  '20 seconds side plank each side',
  '20 russian twists',
]

// Specks in the candlelight. Fixed, so they do not reshuffle on every
// render, and slow enough to be almost subliminal.
const DUST = Array.from({ length: 22 }, (_, i) => ({
  x: (i * 37) % 100,
  y: 10 + ((i * 53) % 80),
  r: 1.5 + ((i * 7) % 5) * 0.7,
  dur: 16 + ((i * 11) % 14),
  delay: -((i * 3) % 18),
}))

const MISSES = [
  'HMPH! TAKE YOUR TIME. I HAVE NOWHERE TO BE. NYA.',
  'W-WHY WOULD I HELP? YOU ARE DOING FINE. ...MOSTLY.',
  'IT IS NOT LIKE I WANT YOU TO STAY LONGER. MEOW.',
  'I AM NOT WATCHING YOU. I AM WATCHING THE ROOM. HMPH!',
  'YOU ARE CUTE WHEN YOU ARE LOST. ...FORGET I SAID THAT.',
  'THE HOUSE IS COLD. NOT THAT I NOTICED YOU SHIVERING. NYA~',
]

const WINS = [
  'ANOTHER ONE. ...I MEAN. WHATEVER. HMPH!',
  'FINE. THAT WAS CLEVER. DO NOT LET IT GO TO YOUR HEAD. NYA.',
  'HMPH. ANYONE COULD HAVE DONE THAT. ...NOT ANYONE. MEOW.',
]

/* ── the six puzzles ────────────────────────────────────────────── */

/** The breaker board. They are crossed: each one drags its neighbours. */
function Fuses({ start, onSolve, onWrong }) {
  const [on, setOn] = useState(start)
  const [throws, setThrows] = useState(0)
  const onRef = useRef(start)   // so the main switch reads the live board

  function flip(i) {
    const next = fuseFlip(onRef.current, i)
    onRef.current = next
    setOn(next)
    setThrows((n) => n + 1)
  }

  const up = on.filter(Boolean).length

  return (
    <div className="d3p">
      <p className="d3p__note">
        Somebody crossed the wiring. Throwing one breaker takes the ones
        either side of it with it. Get all six up.
      </p>

      <div className="d3p__breakers">
        {on.map((isUp, i) => (
          <button
            key={i}
            type="button"
            className={`d3p__breaker${isUp ? ' is-up' : ''}`}
            onClick={() => flip(i)}
            aria-label={`Breaker ${i + 1}`}
          >
            <span />
          </button>
        ))}
      </div>

      <p className="d3p__step">{up} of 6 up &middot; {throws} thrown</p>

      <button
        className="d3btn"
        type="button"
        onClick={() => (onRef.current.every(Boolean) ? onSolve() : onWrong())}
      >
        Throw the main switch
      </button>
    </div>
  )
}

/** The fire: build it in the right order, then catch the heat window. */
function Fire({ order, shelf, band, onSolve, onWrong }) {
  const [done, setDone] = useState([])
  const [heat, setHeat] = useState(0)
  const doneRef = useRef([])
  const built = done.length === order.length

  // once it is lit the needle climbs and falls, and the card only
  // takes the writing inside a narrow window of it
  useEffect(() => {
    if (!built) return undefined
    const id = setInterval(() => setHeat((h) => (h + 3) % 200), 40)
    return () => clearInterval(id)
  }, [built])

  const reading = heat > 100 ? 200 - heat : heat
  const inBand = Math.abs(reading - band) <= 5

  function take(step) {
    if (step !== order[doneRef.current.length]) {
      doneRef.current = []
      setDone([])
      onWrong()
      return
    }
    doneRef.current = [...doneRef.current, step]
    setDone(doneRef.current)
  }

  if (!built) {
    return (
      <div className="d3p">
        <p className="d3p__note">
          Lay it properly or it will not draw. {done.length} of {order.length} &mdash;
          one wrong move and you start again.
        </p>
        <div className="d3p__steps">
          {shelf.map((step) => (
            <button
              key={step}
              type="button"
              className={`d3p__stepbtn${done.includes(step) ? ' is-done' : ''}`}
              disabled={done.includes(step)}
              onClick={() => take(step)}
            >
              {step}
            </button>
          ))}
        </div>
        <ol className="d3p__built">
          {done.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
    )
  }

  return (
    <div className="d3p">
      <p className="d3p__note">
        It is drawing. The card wants <b>{band}</b> on the flue gauge &mdash;
        hold it up at the right moment.
      </p>

      <div className="d3p__heat">
        <span className="d3p__heatband" style={{ left: `${band - 5}%`, width: '10%' }} />
        <span className="d3p__needle" style={{ left: `${reading}%` }} />
      </div>
      <p className="d3p__step">gauge: <b>{reading}</b></p>

      <button
        className="d3btn"
        type="button"
        onClick={() => (inBand ? onSolve() : onWrong())}
      >
        Hold up the card
      </button>
    </div>
  )
}

/** The scales: four weights, two pans, and a parcel of unknown weight. */
function Scales({ weights, target, onSolve, onWrong }) {
  const [side, setSide] = useState({})   // weight -> 'left' | 'right'

  // the parcel sits on the left, so weights on the left work against you
  const left = weights.filter((w) => side[w] === 'left').reduce((a, b) => a + b, 0)
  const right = weights.filter((w) => side[w] === 'right').reduce((a, b) => a + b, 0)
  const diff = right - left
  const tilt = Math.max(-12, Math.min(12, (diff - target) * 1.4))

  function cycle(w) {
    setSide((current) => {
      const next = { ...current }
      if (!next[w]) next[w] = 'right'
      else if (next[w] === 'right') next[w] = 'left'
      else delete next[w]
      return next
    })
  }

  return (
    <div className="d3p">
      <p className="d3p__note">
        The parcel is <b>{target}</b> and it is sitting on the left pan.
        You have four weights. Tap one to send it right, again to send it
        left beside the parcel, again to take it off.
      </p>

      <div className="d3p__scales" style={{ '--tilt': `${tilt}deg` }} aria-hidden="true">
        <span className="d3p__beam" />
        <span className="d3p__post" />
      </div>

      <div className="d3p__weights">
        {weights.map((w) => (
          <button
            key={w}
            type="button"
            className={`d3p__weight${side[w] ? ` is-${side[w]}` : ''}`}
            onClick={() => cycle(w)}
          >
            {w}
            <small>{side[w] === 'left' ? 'left' : side[w] === 'right' ? 'right' : 'off'}</small>
          </button>
        ))}
      </div>

      <p className="d3p__step">
        left: <b>{target + left}</b> &middot; right: <b>{right}</b>
      </p>
      <button
        className="d3btn"
        type="button"
        onClick={() => (diff === target ? onSolve() : onWrong())}
      >
        Let go of the beam
      </button>
    </div>
  )
}

/** The study: four pairs of tiles, face down on the desk. */
const FACE = { snow: '❄', star: '★', tree: '▲', bauble: '●' }

function Pairs({ tiles, onSolve }) {
  const [up, setUp] = useState([])       // the one or two being looked at
  const [kept, setKept] = useState([])   // the ones that matched
  const upRef = useRef([])
  const keptRef = useRef([])
  const busy = useRef(false)

  // both lists live in refs as well, so turning tiles over quickly
  // cannot lose a pair you have already found
  function turn(i) {
    if (busy.current || upRef.current.includes(i) || keptRef.current.includes(i)) return
    const next = [...upRef.current, i]
    upRef.current = next
    setUp(next)
    if (next.length < 2) return
    const [a, b] = next
    if (tiles[a] === tiles[b]) {
      const held = [...keptRef.current, a, b]
      keptRef.current = held
      upRef.current = []
      setKept(held)
      setUp([])
      if (held.length === tiles.length) setTimeout(onSolve, 480)
      return
    }
    busy.current = true
    setTimeout(() => { upRef.current = []; setUp([]); busy.current = false }, 750)
  }

  return (
    <div className="d3p">
      <p className="d3p__note">Turn them over two at a time and find the pairs.</p>

      <div className="d3p__tiles">
        {tiles.map((face, i) => {
          const open = up.includes(i) || kept.includes(i)
          return (
            <button
              key={i}
              type="button"
              className={`d3p__tile2${open ? ' is-up' : ''}${kept.includes(i) ? ' is-kept' : ''} d3p__tile2--${face}`}
              onClick={() => turn(i)}
              aria-label={open ? face : 'face down'}
            >
              <span>{open ? FACE[face] : ''}</span>
            </button>
          )
        })}
      </div>

      <p className="d3p__step">{kept.length / 2} of {tiles.length / 2} pairs</p>
    </div>
  )
}

/** The string of lights: seven flashes, and he wants them backwards. */
function Lights({ bulbs, sequence, onSolve, onWrong }) {
  const [phase, setPhase] = useState('watch')      // watch | repeat
  const [flash, setFlash] = useState(-1)
  const [at, setAt] = useState(0)
  const [replays, setReplays] = useState(2)
  const timers = useRef([])
  const atRef = useRef(0)

  const play = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setPhase('watch')
    atRef.current = 0
    setAt(0)
    sequence.forEach((colour, i) => {
      timers.current.push(setTimeout(() => setFlash(bulbs.indexOf(colour)), 500 + i * 580))
      timers.current.push(setTimeout(() => setFlash(-1), 500 + i * 580 + 330))
    })
    timers.current.push(setTimeout(() => setPhase('repeat'), 620 + sequence.length * 580))
  }, [bulbs, sequence])

  useEffect(() => {
    play()
    return () => timers.current.forEach(clearTimeout)
  }, [play])

  // backwards
  const wanted = useMemo(() => [...sequence].reverse(), [sequence])

  // the place in the sequence lives in a ref as well, so a quick
  // double tap cannot read a stale index and count itself wrong
  function tap(colour) {
    if (phase !== 'repeat') return
    if (colour !== wanted[atRef.current]) {
      atRef.current = 0
      setAt(0)
      onWrong()
      return
    }
    const next = atRef.current + 1
    atRef.current = next
    setAt(next)
    setFlash(bulbs.indexOf(colour))
    setTimeout(() => setFlash(-1), 150)
    if (next === wanted.length) setTimeout(onSolve, 380)
  }

  return (
    <div className="d3p">
      <p className="d3p__note">
        {phase === 'watch'
          ? 'Watch the string. Seven of them.'
          : `Now tap it back — last one first. ${at} of ${wanted.length}.`}
      </p>
      <div className="d3p__string">
        {bulbs.map((colour, i) => (
          <button
            key={colour}
            type="button"
            className={`d3p__bulb d3p__bulb--${colour}${flash === i ? ' is-lit' : ''}`}
            onClick={() => tap(colour)}
            aria-label={colour}
          />
        ))}
      </div>
      {phase === 'repeat' && (
        <button
          className="d3btn d3btn--quiet"
          type="button"
          disabled={replays === 0}
          onClick={() => { setReplays((n) => n - 1); play() }}
        >
          {replays > 0 ? `Show me again (${replays} left)` : 'No more looks'}
        </button>
      )}
    </div>
  )
}

/** The stove: two needles, two knobs, and every knob moves both. */
function Dial({ want, onSolve, onWrong }) {
  const [heat, setHeat] = useState(0)
  const [draw, setDraw] = useState(0)

  function turn(dir, key) {
    const move = DIAL_MOVES[key]
    setHeat((h) => h + move.heat * dir)
    setDraw((d) => d + move.draw * dir)
  }

  const right = heat === want.heat && draw === want.draw

  return (
    <div className="d3p">
      <p className="d3p__note">
        The card behind the glass wants the stove at <b>{want.heat}</b> heat
        and <b>{want.draw}</b> draw. The two knobs are linked, so neither one
        moves a needle on its own.
      </p>

      <div className="d3p__gauges">
        <div className={`d3p__gauge${heat === want.heat ? ' is-right' : ''}`}>
          <b>{heat}</b>
          <small>heat &middot; wants {want.heat}</small>
        </div>
        <div className={`d3p__gauge${draw === want.draw ? ' is-right' : ''}`}>
          <b>{draw}</b>
          <small>draw &middot; wants {want.draw}</small>
        </div>
      </div>

      <div className="d3p__row">
        <button className="d3btn d3btn--quiet" type="button" onClick={() => turn(1, 'damper')}>
          Damper open <small>+2 heat, &minus;1 draw</small>
        </button>
        <button className="d3btn d3btn--quiet" type="button" onClick={() => turn(-1, 'damper')}>
          Damper shut <small>&minus;2 heat, +1 draw</small>
        </button>
      </div>
      <div className="d3p__row">
        <button className="d3btn d3btn--quiet" type="button" onClick={() => turn(1, 'vent')}>
          Vent open <small>&minus;1 heat, +2 draw</small>
        </button>
        <button className="d3btn d3btn--quiet" type="button" onClick={() => turn(-1, 'vent')}>
          Vent shut <small>+1 heat, &minus;2 draw</small>
        </button>
      </div>

      <div className="d3p__row">
        <button className="d3btn d3btn--quiet" type="button" onClick={() => { setHeat(0); setDraw(0) }}>
          Back to zero
        </button>
        <button className="d3btn" type="button" onClick={() => (right ? onSolve() : onWrong())}>
          Read it off
        </button>
      </div>
    </div>
  )
}

/* ── the day ─────────────────────────────────────────────────────── */

export default function Day03({ secret }) {
  const [stage, setStage] = useState('brief')      // brief | play | out
  const [game, setGame] = useState(() => newGame())
  const [room, setRoom] = useState('hall')
  const [unlocked, setUnlocked] = useState(['hall'])
  const [solved, setSolved] = useState([])
  const [panel, setPanel] = useState(null)         // 'puzzle' | 'door'
  const [entry, setEntry] = useState('')
  const [line, setLine] = useState('')
  const [talking, setTalking] = useState(false)
  const [shake, setShake] = useState(false)
  const [powered, setPowered] = useState(false)

  const quiet = useRef(null)
  const missN = useRef(0)
  const winN = useRef(0)
  const sceneRef = useRef(null)
  const firstRoom = useRef(true)
  const entryRef = useRef('')

  const title = secret?.title?.trim() || 'AB DAY'
  const saved = (secret?.instructions ?? '').split('\n').map((l) => l.trim()).filter(Boolean)
  const items = saved.length > 0 ? saved : DEFAULT_ITEMS

  const hasOrder = solved.includes('porch')
  const here = ROOMS[room]

  const say = useCallback((text, hold = 3400) => {
    setLine(text)
    setTalking(true)
    if (quiet.current) clearTimeout(quiet.current)
    quiet.current = setTimeout(() => setTalking(false), Math.min(hold, 320 + text.length * 44))
  }, [])

  useEffect(() => () => { if (quiet.current) clearTimeout(quiet.current) }, [])

  // The room shifts a little under the pointer, so it has some depth
  // to it rather than being a flat picture behind glass.
  useEffect(() => {
    if (stage !== 'play') return undefined
    let frame = 0
    function move(e) {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const scene = sceneRef.current
        if (!scene) return
        const x = (e.clientX / window.innerWidth - 0.5) * 2
        const y = (e.clientY / window.innerHeight - 0.5) * 2
        scene.style.setProperty('--px', `${(-x * 9).toFixed(1)}px`)
        scene.style.setProperty('--py', `${(-y * 7).toFixed(1)}px`)
      })
    }
    window.addEventListener('mousemove', move)
    return () => {
      window.removeEventListener('mousemove', move)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [stage])

  // He has something to say about every room you walk into.
  useEffect(() => {
    if (stage !== 'play') return
    if (firstRoom.current) { firstRoom.current = false; return }
    const info = ROOMS[room]
    if (info?.arrive) say(info.arrive, 4200)
  }, [room, stage, say])

  const begin = useCallback(() => {
    setGame(newGame())
    setRoom('hall')
    setUnlocked(['hall'])
    setSolved([])
    setPowered(false)
    setPanel(null)
    entryRef.current = ''
    setEntry('')
    missN.current = 0
    winN.current = 0
    firstRoom.current = true
    setStage('play')
    setTimeout(() => say('SO YOU CAME IN. THE DOOR LOCKS, AND THE POWER IS OUT. NOT MY FAULT. HMPH!', 4800), 350)
  }, [say])

  function wrong() {
    missN.current += 1
    setShake(true)
    setTimeout(() => setShake(false), 420)
    say(MISSES[missN.current % MISSES.length])
  }

  function solve() {
    const info = ROOMS[room]
    setSolved((s) => (s.includes(room) ? s : [...s, room]))
    setPanel(null)
    if (info.opens) setUnlocked((u) => (u.includes(info.opens) ? u : [...u, info.opens]))
    if (room === 'hall') setPowered(true)
    winN.current += 1
    const brag = room === 'hall'
      ? 'THERE. LIGHTS. I JUST HATE THE DARK, THAT IS ALL. HMPH!'
      : WINS[winN.current % WINS.length]
    say(`${info.solved.toUpperCase()} ${brag}`, 5200)
  }

  function tryDoor() {
    if (!hasOrder) {
      say('FOUR NUMBERS AND NO IDEA WHAT ORDER. GO AND FINISH THE HOUSE. NYA~')
      return
    }
    setPanel('door')
    entryRef.current = ''
    setEntry('')
    say('THE ORDER IS ON THE RECIPE CARD. I AM NOT READING IT OUT. HMPH!', 3800)
  }

  // the keypad reads its own ref, so four quick presses cannot all
  // see the same empty box
  function press(digit) {
    if (entryRef.current.length >= 4) return
    const next = entryRef.current + digit
    entryRef.current = next
    setEntry(next)
    if (next.length < 4) return
    if (next === game.code) {
      say('IT IS OPEN. ...YOU ARE LEAVING THEN. FINE. I AM FINE. MEOW.', 4200)
      setTimeout(() => setStage('out'), 1100)
    } else {
      // clear it straight away: if the box kept the wrong code while
      // the keypad shook, the next press just submitted it all over
      // again and nothing you typed afterwards could ever be right
      entryRef.current = ''
      setEntry('')
      setShake(true)
      setTimeout(() => setShake(false), 440)
      say('WRONG. GOOD. ...I MEAN, WHAT A SHAME. NYA.')
    }
  }

  const found = useMemo(() => ORDER.filter((r) => solved.includes(r)), [solved])

  return (
    <div className={`day03 day03--${stage}`}>
      {/* every room is loaded and stacked; only the one you are in is
          at full opacity, so moving between them is a dissolve rather
          than a jump, and nothing has to load on the way */}
      <div className={`day03__rooms${powered || stage !== 'play' ? '' : ' is-dark'}`} ref={sceneRef} aria-hidden="true">
        {ORDER.map((key) => (
          <div
            key={key}
            className={`day03__room${stage === 'play' && room === key ? ' is-here' : ''}`}
            style={{ backgroundImage: `url(${ROOMS[key].image})` }}
          />
        ))}
        <div
          className={`day03__room${stage === 'play' ? '' : ' is-here'}`}
          style={{ backgroundImage: `url(${chateau})` }}
        />
      </div>

      <div className="day03__wash" aria-hidden="true" />
      <div className="day03__candle" aria-hidden="true" />

      <div className="day03__dust" aria-hidden="true">
        {DUST.map((d, i) => (
          <span
            key={i}
            style={{
              left: `${d.x}%`,
              top: `${d.y}%`,
              width: `${d.r}px`,
              height: `${d.r}px`,
              animationDuration: `${d.dur}s`,
              animationDelay: `${d.delay}s`,
            }}
          />
        ))}
      </div>

      {stage === 'play' && (
        <>
          <header className="day03__bar">
            <p className="day03__where">{here.name}</p>
            <nav className="day03__nav">
              {ORDER.map((key) => {
                const open = unlocked.includes(key)
                return (
                  <button
                    key={key}
                    type="button"
                    className={`day03__door${room === key ? ' is-here' : ''}${open ? '' : ' is-locked'}${solved.includes(key) ? ' is-done' : ''}`}
                    onClick={() => (open ? setRoom(key) : say('LOCKED. FIND THE KEY. HMPH!'))}
                  >
                    {ROOMS[key].name.replace('The ', '')}
                  </button>
                )
              })}
            </nav>
          </header>

          <div className="day03__task">
            <p>{solved.includes(room) ? 'Nothing left in here.' : here.task}</p>
            {!solved.includes(room) && (
              <button className="d3btn d3btn--ghost" type="button" onClick={() => setPanel('puzzle')}>
                Have a look
              </button>
            )}
          </div>

          <footer className="day03__tray">
            <ul className="day03__numbers">
              {DIGIT_ROOMS.map((key) => (
                <li key={key} className={solved.includes(key) ? 'is-known' : ''}>
                  <b>{solved.includes(key) ? game.digits[key] : '?'}</b>
                  <small>{ROOMS[key].name.replace('The ', '')}</small>
                </li>
              ))}
            </ul>
            <button className="d3btn" type="button" onClick={tryDoor}>The front door</button>
          </footer>

          {hasOrder && (
            <p className="day03__order">
              order: {game.codeOrder.map((k) => ROOMS[k].name.replace('The ', '')).join(' · ')}
            </p>
          )}
        </>
      )}

      {/* him */}
      {stage !== 'out' && (
        <div className={`day03__khaled${talking ? ' is-talking' : ''}`} aria-hidden="true">
          <img className="day03__body" src={khaledBody} alt="" />
          <img className="day03__head" src={khaledHead} alt="" />
        </div>
      )}

      {stage !== 'out' && line && <p className="day03__says">{line}</p>}

      {panel === 'puzzle' && stage === 'play' && (
        <div className={`day03__panel${shake ? ' is-wrong' : ''}`}>
          <p className="day03__panelname">{here.name}</p>
          {here.puzzle === 'fuses' && <Fuses start={game.breakers} onSolve={solve} onWrong={wrong} />}
          {here.puzzle === 'lights' && <Lights bulbs={game.lights.bulbs} sequence={game.lights.sequence} onSolve={solve} onWrong={wrong} />}
          {here.puzzle === 'dial' && <Dial want={game.dial} onSolve={solve} onWrong={wrong} />}
          {here.puzzle === 'pairs' && <Pairs tiles={game.pairs} onSolve={solve} />}
          {here.puzzle === 'fire' && <Fire order={game.fire.order} shelf={game.fire.shelf} band={game.fire.band} onSolve={solve} onWrong={wrong} />}
          {here.puzzle === 'scales' && <Scales weights={game.scales.weights} target={game.scales.target} onSolve={solve} onWrong={wrong} />}
          <button className="d3btn d3btn--quiet" type="button" onClick={() => setPanel(null)}>Step back</button>
        </div>
      )}

      {panel === 'door' && stage === 'play' && (
        <div className={`day03__panel day03__panel--door${shake ? ' is-wrong' : ''}`}>
          <p className="day03__panelname">The front door</p>
          <p className="d3p__note">Four numbers, in this order.</p>
          <ol className="day03__slots">
            {game.codeOrder.map((key, i) => (
              <li key={key} className={entry.length > i ? 'is-in' : ''}>
                <b>{entry[i] ?? '·'}</b>
                <small>{ROOMS[key].name.replace('The ', '')}</small>
              </li>
            ))}
          </ol>
          <div className="day03__keys">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
              <button key={d} type="button" onClick={() => press(String(d))}>{d}</button>
            ))}
          </div>
          <div className="d3p__row">
            <button className="d3btn d3btn--quiet" type="button" onClick={() => { entryRef.current = ''; setEntry('') }}>Clear</button>
            <button className="d3btn d3btn--quiet" type="button" onClick={() => setPanel(null)}>Step back</button>
          </div>
        </div>
      )}

      {stage === 'brief' && (
        <div className="day03__card">
          <p className="day03__tag">03 December</p>
          <h1 className="day03__title">Khaled&rsquo;s Cabin</h1>
          <p className="day03__blurb">
            A cabin in the snow with the power out. Six rooms: the first
            gets the lights back on, four of them hide a number for the
            door, and the last tells you what order they go in.
          </p>
          <button className="d3btn" type="button" onClick={begin}>Go in</button>
        </div>
      )}

      {stage === 'out' && (
        <div className="day03__card day03__card--out">
          <p className="day03__tag">Out in the snow</p>
          <h1 className="day03__title">{title}</h1>
          <ul className="day03__list">
            {items.map((item, i) => (
              <li key={i} style={{ animationDelay: `${i * 60}ms` }}>{item}</li>
            ))}
          </ul>
          <button className="d3btn" type="button" onClick={begin}>Go back in</button>
        </div>
      )}
    </div>
  )
}
