// 3 December — locked in DJ Khaled's mansion.
//
// An escape room. Three things in the room are broken, or unlit, or
// hiding something; put each of them right and you get a major key.
// Three keys open the door, and the challenge is on the other side.
//
// He talks the way South Park does Canadians: the top of his head is
// one picture, the rest of him is another, and the top jumps while he
// speaks. Both pictures came from Hugo.
//
// The room is a photograph of the Pabst Mansion drawing room, which is
// in the public domain (Wikimedia Commons). The room sits in a fixed
// frame so the things you can click stay on the furniture at any size.
//
// The challenge text comes from Editor -> 3 December. Until something
// is saved there it shows the ab day below.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import room from '../assets/day03-room.jpg'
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

// Everything you can click, as percentages of the photograph. All of
// it is kept to the left of two thirds across, because he is standing
// in the right-hand third and nothing should be hiding behind him.
const SPOTS = [
  { id: 'chandelier', game: 'candles', digit: 4, x: 22, y: 1, w: 20, h: 20,
    label: 'The chandelier' },
  { id: 'mirror', game: 'mirror', digit: 7, x: 44, y: 12, w: 19, h: 24,
    label: 'The mirror' },
  { id: 'tray', game: 'cups', digit: 2, x: 14, y: 64, w: 20, h: 16,
    label: 'The tea tray' },
  { id: 'fire', x: 44, y: 52, w: 16, h: 18, label: 'The fireplace',
    miss: 'THE FIRE IS OUT. I LIKE IT COLD. ...ARE YOU COLD? NOT THAT I CARE! HMPH!' },
  { id: 'window', x: 1, y: 26, w: 11, h: 30, label: 'The window',
    miss: 'THE WINDOWS ARE SEALED. NOT BECAUSE OF YOU! THEY WERE ALREADY LIKE THAT. NYA.' },
  { id: 'rug', x: 26, y: 88, w: 28, h: 12, label: 'The rug',
    miss: 'NOTHING UNDER THE RUG. STOP CRAWLING AROUND! ...IT IS DISTRACTING. MEOW.' },
]

// He would like it on the record that he does not care whether you
// stay or go, and that he has not thought about it at all.
const MISSES = [
  'HMPH! DON\u2019T GET THE WRONG IDEA. I LOCK EVERYONE IN. ...MOSTLY.',
  'W-WHY WOULD I CARE IF YOU ESCAPE? GO ON. LEAVE. ...OR DON\u2019T. NYA.',
  'YOU ARE NOT EVEN GOOD AT THIS. ...IT IS A LITTLE BIT CUTE. MEOW.',
  'I AM NOT BLUSHING! THE CHANDELIER IS WARM. HMPH!',
  'IT IS NOT LIKE I HID THE KEYS SO YOU WOULD STAY LONGER. NYA~',
  'STOP LOOKING AT ME LIKE THAT! LOOK AT THE FURNITURE. ...MEOW.',
  'MAJOR KEY: ...I FORGOT IT. YOU DISTRACTED ME! HMPH!',
  'IF I NEVER SAW YOU AGAIN I WOULD BE FINE. COMPLETELY FINE. BLESS UP. NYA.',
  'I MADE TEA. NOT FOR YOU! IT WAS ALREADY THERE. HMPH!',
  'ANOTHER ONE. NOT THAT I AM COUNTING. ...I AM COUNTING. MEOW.',
  'DON\u2019T TOUCH THAT! ...FINE. TOUCH IT. I DO NOT CARE. NYA~',
  'HMPH! KEEP SEARCHING THEN. I HAVE NOWHERE TO BE EITHER.',
]

const FOUND_LINES = [
  'ANOTHER ONE! ...I MEAN. WHATEVER. HMPH!',
  'FINE! YOU FOUND ONE. DON\u2019T LOOK SO PLEASED. NYA.',
  'HMPH. BEGINNER\u2019S LUCK. ...NICE HANDS THOUGH. MEOW.',
]

function pick(list, n) { return list[n % list.length] }

/* ── the three small things that are wrong with the room ─────────── */

/** Six candles, all out. Light them. */
function Candles({ onDone }) {
  const [lit, setLit] = useState([false, false, false, false, false, false])

  // Updated from the previous value rather than the one captured in
  // this render: tapping two candles quickly only counted one.
  function light(i) {
    setLit((current) => {
      if (current[i]) return current
      const next = current.slice()
      next[i] = true
      if (next.every(Boolean)) setTimeout(onDone, 420)
      return next
    })
  }

  return (
    <div className="day03__game">
      <p className="day03__gametitle">LIGHT THE CHANDELIER</p>
      <p className="day03__gamehint">EVERY CANDLE. TAP THEM.</p>
      <div className="day03__candles">
        {lit.map((on, i) => (
          <button
            key={i}
            type="button"
            className={`day03__candle${on ? ' day03__candle--lit' : ''}`}
            onClick={() => light(i)}
            aria-label={`Candle ${i + 1}`}
          >
            <span className="day03__flame" />
            <span className="day03__wax" />
          </button>
        ))}
      </div>
    </div>
  )
}

/** A cracked mirror. Press every crack flat. */
function Mirror({ onDone }) {
  const cracks = useMemo(() => ([
    { x: 24, y: 18, r: -24 }, { x: 58, y: 12, r: 38 }, { x: 40, y: 40, r: 8 },
    { x: 70, y: 52, r: -52 }, { x: 30, y: 66, r: 64 }, { x: 56, y: 78, r: -14 },
  ]), [])
  const [gone, setGone] = useState([])

  function mend(i) {
    setGone((current) => {
      if (current.includes(i)) return current
      const next = [...current, i]
      if (next.length === cracks.length) setTimeout(onDone, 420)
      return next
    })
  }

  return (
    <div className="day03__game">
      <p className="day03__gametitle">THE MIRROR IS CRACKED</p>
      <p className="day03__gamehint">SMOOTH OUT EVERY CRACK.</p>
      <div className="day03__mirror">
        {cracks.map((c, i) => (
          <button
            key={i}
            type="button"
            className={`day03__crack${gone.includes(i) ? ' day03__crack--mended' : ''}`}
            style={{ left: `${c.x}%`, top: `${c.y}%`, transform: `rotate(${c.r}deg)` }}
            onClick={() => mend(i)}
            aria-label={`Crack ${i + 1}`}
          />
        ))}
        <span className="day03__mirrorshine" aria-hidden="true" />
      </div>
    </div>
  )
}

/**
 * Three teacups, one key. You get to watch where it goes, then they
 * move. Twice. Slowly. It is meant to be winnable.
 */
function Cups({ onDone, onWrong }) {
  const [where, setWhere] = useState(() => Math.floor(Math.random() * 3))
  const [slots, setSlots] = useState([0, 1, 2])   // cup i sits in slot slots[i]
  const [phase, setPhase] = useState('peek')      // peek | shuffle | pick
  const timers = useRef([])

  const run = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setPhase('peek')
    setSlots([0, 1, 2])

    const swaps = [[0, 1], [1, 2], [0, 2]]
    const order = swaps.sort(() => Math.random() - 0.5).slice(0, 2)

    timers.current.push(setTimeout(() => setPhase('shuffle'), 1200))
    order.forEach((pair, n) => {
      timers.current.push(setTimeout(() => {
        setSlots((current) => {
          const next = current.slice()
          const a = next.indexOf(pair[0])
          const b = next.indexOf(pair[1])
          ;[next[a], next[b]] = [next[b], next[a]]
          return next
        })
      }, 1400 + n * 800))
    })
    timers.current.push(setTimeout(() => setPhase('pick'), 1400 + order.length * 800 + 200))
  }, [])

  useEffect(() => {
    run()
    return () => timers.current.forEach(clearTimeout)
  }, [run])

  function choose(cup) {
    if (phase !== 'pick') return
    if (cup === where) {
      setPhase('won')
      setTimeout(onDone, 500)
    } else {
      onWrong()
      setWhere(Math.floor(Math.random() * 3))
      run()
    }
  }

  return (
    <div className="day03__game">
      <p className="day03__gametitle">WHICH CUP?</p>
      <p className="day03__gamehint">
        {phase === 'peek' ? 'WATCH THE KEY.' : phase === 'shuffle' ? 'KEEP WATCHING...' : 'PICK ONE.'}
      </p>
      <div className="day03__cups">
        {[0, 1, 2].map((cup) => (
          <button
            key={cup}
            type="button"
            className={`day03__cup${phase === 'peek' && cup === where ? ' day03__cup--up' : ''}${phase === 'won' && cup === where ? ' day03__cup--up' : ''}`}
            style={{ transform: `translateX(${(slots[cup] - cup) * 100}%)` }}
            onClick={() => choose(cup)}
            aria-label={`Cup ${cup + 1}`}
          >
            <span className="day03__cupkey" aria-hidden="true">{cup === where ? '⚷' : ''}</span>
            <span className="day03__cupbody" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  )
}

export default function Day03({ secret }) {
  const [stage, setStage] = useState('brief')   // brief | search | out
  const [found, setFound] = useState([])
  const [game, setGame] = useState(null)        // the spot being worked on
  const [padOpen, setPadOpen] = useState(false)
  const [entry, setEntry] = useState('')
  const [line, setLine] = useState('')
  const [talking, setTalking] = useState(false)
  const [shake, setShake] = useState(false)

  const missCount = useRef(0)
  const foundCount = useRef(0)
  const quiet = useRef(null)

  const title = secret?.title?.trim() || 'AB DAY'
  const saved = (secret?.instructions ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  const items = saved.length > 0 ? saved : DEFAULT_ITEMS

  const code = useMemo(
    () => SPOTS.filter((s) => s.digit).map((s) => s.digit).sort((a, b) => a - b).join(''),
    [],
  )

  /** Put a line in his mouth, and make his head jump while it is there. */
  const say = useCallback((text, hold = 3000) => {
    setLine(text)
    setTalking(true)
    if (quiet.current) clearTimeout(quiet.current)
    quiet.current = setTimeout(() => setTalking(false), Math.min(hold, 300 + text.length * 46))
  }, [])

  useEffect(() => () => { if (quiet.current) clearTimeout(quiet.current) }, [])

  function begin() {
    setStage('search')
    setFound([])
    setGame(null)
    setPadOpen(false)
    setEntry('')
    missCount.current = 0
    foundCount.current = 0
    setTimeout(() => say('THREE THINGS IN HERE ARE WRONG. FIX THEM, GET A KEY. NOT THAT I WANT YOU TO STAY. HMPH!', 4800), 350)
  }

  function open(spot) {
    if (spot.digit && found.includes(spot.digit)) {
      say('THAT ONE IS DONE! ARE YOU STAYING ON PURPOSE? ...FINE BY ME. NYA~')
      return
    }
    if (spot.game) {
      setGame(spot)
      return
    }
    missCount.current += 1
    say(missCount.current % 3 === 0 && spot.miss ? spot.miss : pick(MISSES, missCount.current))
  }

  function solved(spot) {
    setGame(null)
    const next = [...found, spot.digit]
    setFound(next)
    foundCount.current += 1
    if (next.length === 3) {
      say('F-FINE! THE CODE IS YOUR THREE NUMBERS, SMALLEST FIRST. I AM NOT HELPING. HMPH!', 5200)
    } else {
      say(pick(FOUND_LINES, foundCount.current - 1), 3200)
    }
  }

  function tryDoor() {
    if (found.length < 3) {
      say(`THREE KEYS. YOU HAVE ${found.length}. ...TAKE YOUR TIME. NO RUSH AT ALL. NYA.`)
      return
    }
    setPadOpen(true)
    say('SMALLEST FIRST! DON’T PLAY YOURSELF. ...I MEAN THAT NICELY. MEOW.', 3600)
  }

  function press(digit) {
    const next = (entry + digit).slice(0, 3)
    setEntry(next)
    if (next.length < 3) return

    if (next === code) {
      say('IT IS OPEN. ...YOU ACTUALLY LEFT? THAT IS FINE. I AM FINE. HMPH!', 4200)
      setTimeout(() => setStage('out'), 1100)
    } else {
      setShake(true)
      setTimeout(() => setShake(false), 420)
      setTimeout(() => setEntry(''), 420)
      say('WRONG! GOOD. ...I MEAN, WHAT A SHAME. TRY AGAIN. NYA~')
    }
  }

  return (
    <div className={`day03 day03--${stage}${game || padOpen ? ' day03--busy' : ''}`}>
      {/* the room sits in a frame of its own shape, so everything you
          can click stays on the right bit of furniture */}
      <div className="day03__stage">
        <div className="day03__frame" style={{ backgroundImage: `url(${room})` }}>
          <div className="day03__dim" aria-hidden="true" />

          {stage === 'search' && !game && SPOTS.map((spot) => {
            const done = spot.digit && found.includes(spot.digit)
            return (
              <button
                key={spot.id}
                type="button"
                className={`day03__spot${done ? ' day03__spot--done' : ''}${spot.game ? ' day03__spot--task' : ''}`}
                style={{ left: `${spot.x}%`, top: `${spot.y}%`, width: `${spot.w}%`, height: `${spot.h}%` }}
                onClick={() => open(spot)}
                aria-label={spot.label}
              >
                <span className="day03__spottag">{done ? 'DONE' : spot.game ? '!' : '?'}</span>
              </button>
            )
          })}
        </div>
      </div>

      {stage === 'search' && (
        <div className="day03__keys" aria-label="Keys found">
          {[0, 1, 2].map((i) => (
            <span key={i} className={`day03__key${found[i] ? ' day03__key--got' : ''}`}>
              {found[i] ? found[i] : '?'}
            </span>
          ))}
          <button className="day03__door" type="button" onClick={tryDoor}>THE DOOR</button>
        </div>
      )}

      {/* the man himself */}
      {stage !== 'out' && (
        <div className={`day03__khaled${talking ? ' day03__khaled--talking' : ''}`} aria-hidden="true">
          <img className="day03__body" src={khaledBody} alt="" />
          <img className="day03__head" src={khaledHead} alt="" />
        </div>
      )}

      {stage !== 'out' && line && <p className="day03__says">{line}</p>}

      {game && (
        <div className="day03__panel">
          {game.game === 'candles' && <Candles onDone={() => solved(game)} />}
          {game.game === 'mirror' && <Mirror onDone={() => solved(game)} />}
          {game.game === 'cups' && (
            <Cups
              onDone={() => solved(game)}
              onWrong={() => say('WRONG CUP! ...STAY AND TRY AGAIN THEN. IF YOU WANT. MEOW.')}
            />
          )}
          <button className="day03__leave" type="button" onClick={() => setGame(null)}>
            LEAVE IT
          </button>
        </div>
      )}

      {stage === 'brief' && (
        <div className="day03__card">
          <p className="day03__tag">03 DEC</p>
          <h1 className="day03__title">KHALED&rsquo;S ESCAPE ROOM</h1>
          <p className="day03__blurb">
            YOU ARE LOCKED IN DJ KHALED&rsquo;S DRAWING ROOM. THREE THINGS IN
            HERE NEED FIXING. EACH ONE IS WORTH A MAJOR KEY. THREE KEYS OPEN
            THE DOOR.
          </p>
          <button className="day03__go" type="button" onClick={begin}>LET ME IN</button>
        </div>
      )}

      {padOpen && stage === 'search' && !game && (
        <div className={`day03__pad${shake ? ' day03__pad--no' : ''}`}>
          <p className="day03__padline">{entry.padEnd(3, '·')}</p>
          <div className="day03__digits">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
              <button key={d} type="button" className="day03__digit" onClick={() => press(String(d))}>{d}</button>
            ))}
          </div>
          <button className="day03__clear" type="button" onClick={() => setEntry('')}>CLEAR</button>
        </div>
      )}

      {stage === 'out' && (
        <div className="day03__card day03__card--out">
          <p className="day03__tag">YOU GOT OUT</p>
          <h1 className="day03__title">{title}</h1>
          <ul className="day03__list">
            {items.map((item, i) => (
              <li key={i} style={{ animationDelay: `${i * 70}ms` }}>{item}</li>
            ))}
          </ul>
          <button className="day03__go" type="button" onClick={begin}>LOCK ME BACK IN</button>
        </div>
      )}
    </div>
  )
}
