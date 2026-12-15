// 15 December — JESUS SIMULATOR.
//
// A Roblox-style clicker on the shore of the Sea of Galilee. Tap to
// gain faith, buy upgrades that earn faith for you, and unlock the four
// big miracles. Each miracle is locked behind a real set of exercise:
// do the reps, press AMEN, watch the miracle. All four is the workout.
//
// The numbers are in day15-data.js, the pixel scene in day15-scene.js;
// neither filename looks like Day15.jsx, so the day-finder skips them.
import { useCallback, useEffect, useRef, useState } from 'react'
import { UPGRADES, MIRACLES, price, short } from './day15-data.js'
import { createScene } from './day15-scene.js'
import * as sound from './day15-sound.js'
import './Day15.css'

const SAVE_KEY = 'day15-sim'
const END = { key: 'ending', name: 'The Star of Bethlehem', line: 'Night falls on Galilee, and a star rises over the shore.' }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY))
    if (s && typeof s.faith === 'number') return { owned: {}, done: [], total: 0, ...s }
  } catch {
    // nothing saved, or it is broken: start again
  }
  return { faith: 0, total: 0, owned: {}, done: [] }
}

export default function Day15() {
  const [game, setGame] = useState(load)
  const [ask, setAsk] = useState(null) // the miracle waiting for its reps
  const [playing, setPlaying] = useState(null)
  const [muted, setMuted] = useState(false)
  const canvasRef = useRef(null)
  const sceneRef = useRef(null)
  const live = useRef(game)
  live.current = game

  // what everything is worth right now
  const mult = MIRACLES.filter((m) => game.done.includes(m.key)).reduce((a, m) => a * m.mult, 1)
  const perTap = (1 + UPGRADES.reduce((a, u) => a + u.click * (game.owned[u.key] || 0), 0)) * mult
  const perSec = UPGRADES.reduce((a, u) => a + u.rate * (game.owned[u.key] || 0), 0) * mult
  const next = MIRACLES.find((m) => !game.done.includes(m.key))
  const finished = !next

  useEffect(() => {
    const scene = createScene(canvasRef.current)
    sceneRef.current = scene
    return () => {
      scene.dispose()
      sound.stop()
    }
  }, [])

  // the scene follows the game
  useEffect(() => {
    sceneRef.current?.set({
      disciples: game.owned.disciple || 0,
      crowd: Math.min(300, Math.round(Math.log10(1 + game.total) * 45)),
      done: game.done,
      ended: !!game.ended,
    })
  }, [game])

  // faith per second, and saving
  useEffect(() => {
    const id = setInterval(() => {
      if (perSec > 0) setGame((g) => ({ ...g, faith: g.faith + perSec / 10, total: g.total + perSec / 10 }))
    }, 100)
    return () => clearInterval(id)
  }, [perSec])
  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(game))
    } catch {
      // private mode: the game still works, it just will not remember
    }
  }, [game])

  const tap = useCallback(() => {
    sound.unlock()
    sound.sfx('tap')
    sceneRef.current?.tap(`+${short(perTap)}`)
    setGame((g) => ({ ...g, faith: g.faith + perTap, total: g.total + perTap }))
  }, [perTap])

  const buy = (u) => {
    sound.unlock()
    const n = game.owned[u.key] || 0
    const cost = price(u, n)
    if (game.faith < cost || (u.max && n >= u.max)) return sound.sfx('no')
    sound.sfx('buy')
    setGame((g) => ({ ...g, faith: g.faith - cost, owned: { ...g.owned, [u.key]: n + 1 } }))
  }

  const amen = async () => {
    const m = ask
    setAsk(null)
    setGame((g) => ({ ...g, faith: g.faith - m.cost }))
    sound.sfx('amen')
    // scroll up so the miracle is in view
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setPlaying(m)
    setTimeout(() => sound.sfx('miracle'), 400)
    await sceneRef.current.play(m.key)
    setGame((g) => ({ ...g, done: [...g.done, m.key] }))
    // the last miracle rolls straight into the ending
    if (m.key === MIRACLES[MIRACLES.length - 1].key) {
      await wait(1200)
      await ending()
      return
    }
    setTimeout(() => setPlaying(null), 2600)
  }

  const ending = async () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setPlaying(END)
    sound.unlock()
    setTimeout(() => sound.sfx('miracle'), 5000)
    setTimeout(() => sound.sfx('amen'), 11200)
    setTimeout(() => sound.sfx('miracle'), 11400)
    await sceneRef.current.play('ending', [
      'You performed every miracle.',
      ...MIRACLES.map((m) => `${m.name}: ${m.reps}`),
    ])
    setGame((g) => ({ ...g, ended: true }))
    setPlaying(null)
  }

  // space or enter taps too
  useEffect(() => {
    const onKey = (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && !ask && e.target === document.body) {
        e.preventDefault()
        tap()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tap, ask])

  return (
    <div className="day15">
      {/* the bar: never on top of the scene */}
      <header className="day15__bar">
        <div className="day15__title">JESUS SIMULATOR</div>
        <div className="day15__faith">
          <b>✝ {short(game.faith)}</b>
          <em>
            {short(perTap)}/tap · {short(perSec)}/s{mult > 1 ? ` · x${mult}` : ''}
          </em>
        </div>
        <button
          type="button"
          className="day15__mute"
          onClick={() => {
            sound.setMuted(!muted)
            setMuted(!muted)
          }}
          aria-label={muted ? 'Sound on' : 'Sound off'}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </header>

      <div className="day15__stage">
        <canvas ref={canvasRef} className="day15__canvas" onPointerDown={playing ? undefined : tap} />
      </div>

      {/* under the scene: a hint, or what the miracle was */}
      <div className={`day15__ticker${playing ? ' is-miracle' : ''}`} key={playing ? playing.key : 'idle'}>
        {playing ? (
          <>
            <b>✝ {playing.name}</b>
            <span>{playing.line}</span>
          </>
        ) : (
          <span>{game.total < 1 ? 'Tap the shore to perform miracles' : `${next ? `Next miracle: ${next.name}` : 'Every miracle performed'}`}</span>
        )}
      </div>

      <div className="day15__panel">
        <section className="day15__shop">
          <h2>UPGRADES</h2>
          {UPGRADES.map((u) => {
            const n = game.owned[u.key] || 0
            const cost = price(u, n)
            const maxed = u.max && n >= u.max
            return (
              <button
                key={u.key}
                type="button"
                className={`day15__up${game.faith >= cost && !maxed ? ' is-ok' : ''}`}
                onClick={() => buy(u)}
                disabled={maxed}
              >
                <i>{u.icon}</i>
                <span>
                  <b>{u.name}</b>
                  <small>{u.blurb}</small>
                </span>
                <span className="day15__cost">{maxed ? 'MAX' : `✝ ${short(cost)}`}</span>
                <span className="day15__n">{n}</span>
              </button>
            )
          })}
        </section>

        <section className="day15__miracles">
          <h2>MIRACLES</h2>
          {MIRACLES.map((m) => {
            const done = game.done.includes(m.key)
            const isNext = next && next.key === m.key
            const can = isNext && game.faith >= m.cost && !playing
            return (
              <div key={m.key} className={`day15__mir${done ? ' is-done' : ''}${isNext ? ' is-next' : ''}`}>
                <div>
                  <b>{m.name}</b>
                  <small>
                    {done ? `Done · x${m.mult} forever` : `✝ ${short(m.cost)} + ${m.reps} · x${m.mult} faith`}
                  </small>
                </div>
                {!done && (
                  <button type="button" disabled={!can} onClick={() => setAsk(m)}>
                    {isNext ? 'PERFORM' : '🔒'}
                  </button>
                )}
              </div>
            )
          })}
          {finished && (
            <div className="day15__done">
              <b>ALL FOUR MIRACLES DONE</b>
              <span>Today&rsquo;s workout, all done by you:</span>
              <ul>
                {MIRACLES.map((m) => (
                  <li key={m.key}>{m.reps}</li>
                ))}
              </ul>
              <button type="button" className="day15__replay" onClick={ending} disabled={!!playing}>
                ▶ WATCH THE ENDING
              </button>
            </div>
          )}
        </section>
      </div>

      {ask && (
        <div className="day15__ask-wrap" onClick={() => setAsk(null)}>
          <div className="day15__ask" onClick={(e) => e.stopPropagation()}>
            <span>TO PERFORM</span>
            <b>{ask.name}</b>
            <p>Do this for real first:</p>
            <div className="day15__reps">{ask.reps}</div>
            <button type="button" className="day15__amen" onClick={amen}>
              I DID IT · AMEN
            </button>
            <button type="button" className="day15__later" onClick={() => setAsk(null)}>
              Not yet
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
