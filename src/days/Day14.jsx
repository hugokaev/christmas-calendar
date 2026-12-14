// Day 14 — split or steal, three rounds, played turn by turn on two devices.
//
// The whole game lives in this day's row in Supabase (secret_data.game), so
// whoever opens the page next picks up exactly where things were left.
import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useWho } from '../lib/WhoContext.jsx'
import frog from '../assets/frog-normal.png'
import './Day14.css'

const NAMES = { gabriel: 'Gabriel', hugo: 'Hugo' }
const other = (p) => (p === 'gabriel' ? 'hugo' : 'gabriel')

const ROUNDS = [
  { first: 'gabriel', reps: 16, task: 'push-ups' },
  { first: 'hugo', reps: 40, task: 'sit-ups' },
  { first: 'gabriel', reps: 200, task: 'push-ups' },
]

const emptyGame = () => ({
  rounds: ROUNDS.map(() => ({ a: null, b: null, guess: null, aSeen: false, bDone: false })),
})

// ── Light scrambling so a pick is not readable at a glance ────────────
function hide(pick) {
  const noise = () => Math.random().toString(36).slice(2, 8).padEnd(6, '0')
  const mark = pick === 'steal' ? 'kq7'[Math.floor(Math.random() * 3)] : 'mz2'[Math.floor(Math.random() * 3)]
  return btoa(noise() + mark + noise())
}
function show(code) {
  if (!code) return null
  try {
    return 'kq7'.includes(atob(code)[6]) ? 'steal' : 'split'
  } catch {
    return null
  }
}

// ── Storage ───────────────────────────────────────────────────────────
async function loadRow() {
  const { data, error } = await supabase
    .from('challenges')
    .select('secret_data')
    .eq('day', 14)
    .maybeSingle()
  if (error) throw error
  return data?.secret_data ?? {}
}

// Gabriel's round 1 card, locked in ahead of time.
const OPENER = 'aDN4OXBhcXcybTh0eg=='

function startingGame() {
  const game = emptyGame()
  game.rounds[0].a = OPENER
  return game
}

async function loadGame() {
  const row = await loadRow()
  return row.game ?? startingGame()
}

// Read the latest copy, change it, write it back.
async function changeGame(change) {
  const row = await loadRow()
  const game = row.game ?? startingGame()
  change(game)
  const { error } = await supabase
    .from('challenges')
    .upsert({ day: 14, secret_data: { ...row, game } }, { onConflict: 'day' })
  if (error) throw error
  return game
}

// ── Rules ─────────────────────────────────────────────────────────────
function outcome(i, game) {
  const { first, reps } = ROUNDS[i]
  const r = game.rounds[i]
  const picks = { [first]: show(r.a), [other(first)]: show(r.b) }
  const owed = {}
  for (const p of ['gabriel', 'hugo']) {
    const mine = picks[p]
    const theirs = picks[other(p)]
    if (mine === 'split' && theirs === 'split') owed[p] = reps / 2
    else if (mine === 'split') owed[p] = reps
    else if (theirs === 'steal') owed[p] = reps
    else owed[p] = 0
  }
  return { picks, owed }
}

// What should `me` be looking at right now?
function screenFor(me, game) {
  for (let i = 0; i < ROUNDS.length; i++) {
    const r = game.rounds[i]
    const first = ROUNDS[i].first
    if (me === first) {
      if (!r.a) return { kind: 'pick', i, slot: 'a' }
      if (!r.b) return { kind: 'wait', i }
      if (!r.aSeen) return { kind: 'replay', i }
    } else {
      if (!r.a) return { kind: 'wait', i }
      if (!r.b) return { kind: 'pick', i, slot: 'b' }
      if (!r.guess) return { kind: 'guess', i }
      if (!r.bDone) return { kind: 'reveal', i }
    }
  }
  return { kind: 'stats' }
}

// ── Sound (made in code, no files) ────────────────────────────────────
let audio = null
function ctx() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)()
    if (audio.state === 'suspended') audio.resume()
    return audio
  } catch {
    return null
  }
}

function thump(at, strength) {
  const ac = ctx()
  if (!ac) return
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.frequency.setValueAtTime(70, at)
  osc.frequency.exponentialRampToValueAtTime(38, at + 0.16)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(strength, at + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2)
  osc.connect(gain).connect(ac.destination)
  osc.start(at)
  osc.stop(at + 0.22)
}

// Lub-dub until stopped, slowly getting faster.
function heartbeat() {
  let gap = 1000
  let timer
  const beat = () => {
    const ac = ctx()
    if (ac) {
      thump(ac.currentTime, 0.7)
      thump(ac.currentTime + 0.22, 0.45)
    }
    gap = Math.max(520, gap - 45)
    timer = setTimeout(beat, gap)
  }
  beat()
  return () => clearTimeout(timer)
}

function wompWomp() {
  const ac = ctx()
  if (!ac) return
  const notes = [311, 294, 277, 262]
  const filter = ac.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 1100
  filter.connect(ac.destination)
  let t = ac.currentTime + 0.05
  notes.forEach((f, n) => {
    const last = n === notes.length - 1
    const len = last ? 1.0 : 0.34
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(f, t)
    if (last) {
      const wobble = ac.createOscillator()
      const depth = ac.createGain()
      wobble.frequency.value = 6
      depth.gain.value = 7
      wobble.connect(depth).connect(osc.frequency)
      wobble.start(t)
      wobble.stop(t + len)
      osc.frequency.linearRampToValueAtTime(f * 0.94, t + len)
    }
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.18, t + 0.04)
    gain.gain.setValueAtTime(0.18, t + len - 0.1)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
    osc.connect(gain).connect(filter)
    osc.start(t)
    osc.stop(t + len + 0.02)
    t += len + 0.06
  })
}

// ── Pieces ────────────────────────────────────────────────────────────
function Card({ face, up, name, onClick, chosen }) {
  return (
    <div className="day14__slot">
      <button
        type="button"
        className={`day14__card ${up ? 'day14__card--up' : ''} ${chosen ? 'day14__card--chosen' : ''}`}
        onClick={onClick}
        disabled={!onClick}
      >
        <span className="day14__back">❄</span>
        <span className={`day14__face day14__face--${face}`}>{face?.toUpperCase()}</span>
      </button>
      {name && <span className="day14__name">{name}</span>}
    </div>
  )
}

function RoundLabel({ i }) {
  const { reps, task } = ROUNDS[i]
  return (
    <header className="day14__head">
      <span className="day14__round">Round {i + 1} of 3</span>
      <span className="day14__task">
        {reps} {task}
      </span>
    </header>
  )
}

function Pick({ i, onLock }) {
  const [choice, setChoice] = useState(null)
  return (
    <section className="day14__stage">
      <RoundLabel i={i} />
      <div className="day14__cards">
        {['split', 'steal'].map((p) => (
          <Card key={p} face={p} up chosen={choice === p} onClick={() => setChoice(p)} />
        ))}
      </div>
      <button
        type="button"
        className="day14__btn"
        disabled={!choice}
        onClick={() => onLock(choice)}
      >
        Lock in
      </button>
    </section>
  )
}

function Guess({ i, them, onGuess }) {
  return (
    <section className="day14__stage">
      <RoundLabel i={i} />
      <p className="day14__ask">What do you think {NAMES[them]} picked?</p>
      <div className="day14__row">
        <button type="button" className="day14__btn" onClick={() => onGuess('split')}>
          Split
        </button>
        <button type="button" className="day14__btn" onClick={() => onGuess('steal')}>
          Steal
        </button>
      </div>
    </section>
  )
}

function Result({ i, game, me, tell }) {
  const { owed } = outcome(i, game)
  const { task } = ROUNDS[i]
  const order = [me, other(me)]
  return (
    <div className="day14__result">
      {order.map((p) => (
        <p key={p} className={p === me ? 'day14__owed day14__owed--me' : 'day14__owed'}>
          {NAMES[p]} <strong>{owed[p] ? `${owed[p]} ${task}` : 'nothing'}</strong>
        </p>
      ))}
      {tell && <p className="day14__tell">Tell {NAMES[other(me)]} the result.</p>}
    </div>
  )
}

// The dramatic part. `slow` for the final round.
function Reveal({ i, game, me, replay, onDone }) {
  const first = ROUNDS[i].first
  const second = other(first)
  const { picks } = outcome(i, game)
  const final = i === ROUNDS.length - 1
  const [started, setStarted] = useState(replay)
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (!started) return
    const times = replay ? [300, 700, 1100] : final ? [2600, 7600, 9400] : [1200, 3200, 4200]
    const stopBeat = !replay && final ? heartbeat() : null
    const timers = times.map((t, n) =>
      setTimeout(() => {
        setStep(n + 1)
        if (n === 1 && stopBeat) stopBeat()
      }, t),
    )
    return () => {
      timers.forEach(clearTimeout)
      stopBeat?.()
    }
  }, [started, replay, final])

  if (!started) {
    return (
      <section className="day14__stage">
        <RoundLabel i={i} />
        <button
          type="button"
          className="day14__btn day14__btn--big day14__fadein"
          onClick={() => {
            ctx()
            setStarted(true)
          }}
        >
          Show result
        </button>
      </section>
    )
  }

  return (
    <section className={`day14__stage ${replay ? '' : 'day14__stage--dark'} ${final && !replay ? 'day14__stage--final' : ''}`}>
      <RoundLabel i={i} />
      <div className="day14__cards">
        <Card face={picks[first]} up={step >= 1} name={NAMES[first]} />
        <Card face={picks[second]} up={step >= 2} name={NAMES[second]} />
      </div>
      {step >= 3 && (
        <div className="day14__fadein">
          <Result i={i} game={game} me={me} tell={!replay} />
          <button type="button" className="day14__btn" onClick={onDone}>
            Done
          </button>
        </div>
      )}
    </section>
  )
}

function Stats({ game }) {
  const totals = { gabriel: 0, hugo: 0 }
  const steals = { gabriel: 0, hugo: 0 }
  const right = { gabriel: 0, hugo: 0 }
  const asked = { gabriel: 0, hugo: 0 }
  ROUNDS.forEach((round, i) => {
    const { picks, owed } = outcome(i, game)
    for (const p of ['gabriel', 'hugo']) {
      totals[p] += owed[p]
      if (picks[p] === 'steal') steals[p]++
    }
    const guesser = other(round.first)
    asked[guesser]++
    if (game.rounds[i].guess === picks[round.first]) right[guesser]++
  })
  const loser =
    totals.gabriel === totals.hugo ? null : totals.gabriel > totals.hugo ? 'gabriel' : 'hugo'

  useEffect(() => {
    if (!loser) return
    const t = setTimeout(wompWomp, 900)
    return () => clearTimeout(t)
  }, [loser])

  return (
    <section className="day14__stage">
      <table className="day14__stats day14__fadein">
        <thead>
          <tr>
            <th />
            <th>Gabriel</th>
            <th>Hugo</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Reps</td>
            {['gabriel', 'hugo'].map((p) => (
              <td key={p}>
                {totals[p]}
                {loser === p && <span className="day14__womp">womp womp</span>}
              </td>
            ))}
          </tr>
          <tr>
            <td>Steals</td>
            <td>{steals.gabriel}</td>
            <td>{steals.hugo}</td>
          </tr>
          <tr>
            <td>Guesses</td>
            <td>
              {right.gabriel}/{asked.gabriel}
            </td>
            <td>
              {right.hugo}/{asked.hugo}
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  )
}

const SNOW = Array.from({ length: 28 }, (_, n) => ({
  left: (n * 37) % 100,
  delay: -((n * 7.3) % 14),
  dur: 10 + ((n * 3.1) % 8),
  size: 2 + (n % 3),
}))

// ── The page ──────────────────────────────────────────────────────────
export default function Day14({ isPreview }) {
  const { person } = useWho()
  const [as, setAs] = useState(null)
  const me = as ?? (person?.key === 'hugo' ? 'hugo' : 'gabriel')
  const [game, setGame] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const guessFade = useRef(false)
  const [fading, setFading] = useState(false)

  const refresh = useCallback(() => {
    loadGame()
      .then((g) => {
        setGame(g)
        setError(null)
      })
      .catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const screen = game ? screenFor(me, game) : null

  // While waiting on the other person, keep checking.
  useEffect(() => {
    if (screen?.kind !== 'wait') return
    const timer = setInterval(refresh, 4000)
    const onFocus = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onFocus)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [screen?.kind, refresh])

  const act = async (change) => {
    if (busy) return
    setBusy(true)
    try {
      setGame(await changeGame(change))
      setError(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  let body = null
  if (!game) {
    body = <p className="day14__quiet">{error ? 'Could not load.' : ''}</p>
  } else if (screen.kind === 'pick') {
    body = (
      <Pick
        key={`pick-${screen.i}-${me}`}
        i={screen.i}
        onLock={(choice) => act((g) => (g.rounds[screen.i][screen.slot] = hide(choice)))}
      />
    )
  } else if (screen.kind === 'wait') {
    body = (
      <section className="day14__stage">
        <RoundLabel i={screen.i} />
        <p className="day14__quiet day14__pulse">Waiting for {NAMES[other(me)]}…</p>
      </section>
    )
  } else if (screen.kind === 'guess' && !fading) {
    body = (
      <Guess
        key={`guess-${screen.i}`}
        i={screen.i}
        them={ROUNDS[screen.i].first}
        onGuess={(guess) => {
          if (guessFade.current) return
          guessFade.current = true
          setFading(true)
          const i = screen.i
          setTimeout(() => {
            act((g) => (g.rounds[i].guess = guess)).finally(() => {
              guessFade.current = false
              setFading(false)
            })
          }, 700)
        }}
      />
    )
  } else if (screen.kind === 'guess' && fading) {
    body = (
      <section className="day14__stage day14__fadeout">
        <RoundLabel i={screen.i} />
        <p className="day14__ask">What do you think {NAMES[ROUNDS[screen.i].first]} picked?</p>
      </section>
    )
  } else if (screen.kind === 'reveal') {
    body = (
      <Reveal
        key={`reveal-${screen.i}-${me}`}
        i={screen.i}
        game={game}
        me={me}
        onDone={() => act((g) => (g.rounds[screen.i].bDone = true))}
      />
    )
  } else if (screen.kind === 'replay') {
    body = (
      <Reveal
        key={`replay-${screen.i}-${me}`}
        i={screen.i}
        game={game}
        me={me}
        replay
        onDone={() => act((g) => (g.rounds[screen.i].aSeen = true))}
      />
    )
  } else {
    body = <Stats game={game} />
  }

  return (
    <div className="day14">
      <div className="day14__snow" aria-hidden="true">
        {SNOW.map((s, n) => (
          <span
            key={n}
            style={{
              left: `${s.left}%`,
              width: s.size,
              height: s.size,
              animationDelay: `${s.delay}s`,
              animationDuration: `${s.dur}s`,
            }}
          />
        ))}
      </div>
      <div className="day14__frog" style={{ backgroundImage: `url(${frog})` }} aria-hidden="true" />

      {body}

      {error && game && <p className="day14__error">Could not save. Try again.</p>}

      {isPreview && (
        <div className="day14__dev">
          <button type="button" onClick={() => setAs(other(me))}>
            Playing as {NAMES[me]}
          </button>
          <button
            type="button"
            onClick={() =>
              act((g) => {
                g.rounds = emptyGame().rounds
              })
            }
          >
            Reset
          </button>
        </div>
      )}
    </div>
  )
}
