// 13 December — ORB RNG.
//
// A Roblox-style RNG game, after the likes of Slime RNG. Three empty
// pedestals; each needs an orb. Roll as many times as you like: every
// orb opens to a rarity and an exercise, and the rarer the pull, the
// easier the exercise. Commons are punishments (1,000 push-ups) whose
// only real message is "keep rolling". The rarest thing in the game is
// one push-up, and getting it takes the sky falling in.
//
// Before every roll there's a luck roll: x2, x4, x8 … the further it
// runs, the better your odds. Every tenth roll is a x10 bonus, and the
// Chicken Hero's Sword from day 9 (and Gabriel's egg from day 8) add
// their own luck if you have them.
//
// The rarity table is in day13-table.js, the 3D world and every
// cutscene in day13-world.js, and the sound in day13-sound.js.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createWorld } from './day13-world.js'
import { TIERS, MUTATIONS, rollMutation, rollLuckChain, pickTier, pickChallenge, ceilingFor, UNLOCK_ROLL } from './day13-table.js'
import * as sound from './day13-sound.js'
import './Day13.css'

const MUT_DELAY = 1500 // ms, must match the CSS animation delay
const SAVE_KEY = 'day13-orbs-v2'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY))
    if (s && Array.isArray(s.slots)) return s
  } catch {
    // nothing saved, or storage is blocked
  }
  return { slots: [null, null, null], rolls: 0, found: {}, locked: false }
}

function save(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state))
  } catch {
    // storage blocked: it just won't be remembered
  }
}

function luckText(n) {
  if (n >= 10) return String(Math.round(n))
  return String(Math.round(n * 10) / 10)
}

/** CSS variables that colour anything by its rarity. */
function tierStyle(ti) {
  const t = TIERS[ti]
  return { '--a': t.colors[0], '--b': t.colors[1] }
}

export default function Day13() {
  const saved = useRef(load()).current
  const [slots, setSlots] = useState(saved.slots)
  const [rolls, setRolls] = useState(saved.rolls)
  const [found, setFound] = useState(saved.found)
  const [locked, setLocked] = useState(saved.locked)
  const [selected, setSelected] = useState(() => Math.max(0, saved.slots.findIndex((s) => !s)))
  const [busy, setBusy] = useState(false)
  const [luck, setLuck] = useState(null)
  const [reveal, setReveal] = useState(null)
  const [muted, setMuted] = useState(sound.isMuted())
  const [touched, setTouched] = useState(saved.rolls > 0)

  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const worldRef = useRef(null)
  const counterRef = useRef(null)
  const flashRef = useRef(null)
  const speedRef = useRef(null)
  const edgeRef = useRef(null)

  // the latest values, for the async roll
  const live = useRef({})
  live.current = { slots, rolls, found, locked, selected, busy }
  const forceRef = useRef(null)
  const forceMutRef = useRef(null)
  const rollRef = useRef(null)

  // ── the world, and the flat parts of the screen it drives ───────
  useEffect(() => {
    let lastGlitch = 0
    let lastSpeed = -1
    let cinema = false
    const hud = {
      counter(o) {
        const el = counterRef.current
        if (!el) return
        if (!o) {
          el.className = 'day13__counter'
          return
        }
        el.className =
          'day13__counter is-on' +
          (o.final ? ' is-final' : '') +
          (o.mystery ? ' is-mystery' : '') +
          (o.overflow ? ' is-overflow' : '')
        el.firstChild.textContent = o.label
        el.lastChild.textContent = o.text
        el.style.setProperty('--c', o.color)
        const j = o.power > 0.6 ? (o.power - 0.6) * 6 : 0
        el.style.transform = `translate(calc(-50% + ${(Math.random() - 0.5) * j}px), ${(Math.random() - 0.5) * j}px) scale(${1 + Math.min(o.power, 2.2) * 0.22})`
      },
      flash(color, amount, ms = 500) {
        const el = flashRef.current
        if (!el) return
        el.style.background = color
        el.animate([{ opacity: amount }, { opacity: 0 }], { duration: ms, easing: 'ease-out' })
      },
      glitch(a) {
        const el = stageRef.current
        if (!el) return
        if (a > 0.01 && Math.random() < a) {
          el.style.filter = `hue-rotate(${Math.floor(Math.random() * 360)}deg) saturate(2.2) contrast(1.3)${Math.random() < a * 0.4 ? ' invert(1)' : ''}`
          el.style.transform = `translateX(${(Math.random() - 0.5) * 18 * a}px)`
          lastGlitch = 1
        } else if (lastGlitch) {
          el.style.filter = ''
          el.style.transform = ''
          lastGlitch = 0
        }
      },
      speed(a) {
        const v = Math.round(a * 20) / 20
        if (v === lastSpeed || !speedRef.current) return
        lastSpeed = v
        speedRef.current.style.opacity = v
      },
      edge(color, amount) {
        const el = edgeRef.current
        if (!el) return
        el.style.setProperty('--c', color)
        el.style.opacity = Math.min(1, amount)
      },
      cinema(on) {
        if (on === cinema || !rootRef.current) return
        cinema = on
        rootRef.current.classList.toggle('day13--cinema', on)
      },
    }
    const world = createWorld(stageRef.current, hud)
    worldRef.current = world
    live.current.slots.forEach((s, i) => s && world.setSlot(i, s.ti))
    world.select(live.current.selected)

    if (import.meta.env.DEV) {
      window.__orb = {
        world,
        /** Make the next roll land on this rarity (index or key). */
        force(t) {
          forceRef.current = typeof t === 'number' ? t : TIERS.findIndex((x) => x.key === t)
        },
        /** Make the next roll mutate (key). */
        mutate(k) {
          forceMutRef.current = MUTATIONS.findIndex((x) => x.key === k)
        },
        roll: () => rollRef.current?.(),
        advance: (s) => world.debug.advance(s),
        pause: (p) => world.debug.pause(p),
      }
    }
    return () => {
      world.dispose()
      worldRef.current = null
      if (import.meta.env.DEV) delete window.__orb
    }
  }, [])

  useEffect(() => () => sound.stop(), [])

  // keep the save up to date
  useEffect(() => {
    save({ slots, rolls, found, locked })
  }, [slots, rolls, found, locked])

  const select = useCallback((i) => {
    if (live.current.locked) return
    setSelected(i)
    worldRef.current?.select(i)
    sound.unlock()
    sound.sfx('select')
  }, [])

  // ── one roll ────────────────────────────────────────────────────
  const roll = useCallback(async () => {
    const L = live.current
    if (L.busy || L.locked || !worldRef.current) return
    sound.unlock()
    setTouched(true)
    setBusy(true)
    live.current.busy = true
    setReveal(null)
    const slot = L.selected
    const n = L.rolls + 1
    const world = worldRef.current

    // the luck roll: x2, x4, x8 … counted up one step at a time
    const chain = rollLuckChain()
    let value = chain.length ? chain[chain.length - 1] : 1
    const step = chain.length > 5 ? 230 : 340
    for (let k = 0; k < chain.length; k++) {
      setLuck({ value: chain[k], step: k + 1, key: `${n}-${k}` })
      sound.sfx('luck', k + 1)
      world.luckPulse(slot, k + 1)
      await wait(step)
    }
    const bonuses = []
    if (n % 10 === 0) bonuses.push(['BONUS ROLL', 10])
    for (const [label, mult] of bonuses) {
      value *= mult
      setLuck({ value, step: chain.length + 2, label, key: `${n}-${label}` })
      sound.sfx('luck', chain.length + 2)
      world.luckPulse(slot, chain.length + 2)
      await wait(420)
    }
    if (chain.length || bonuses.length) {
      await wait(200)
      setLuck((l) => l && { ...l, held: true })
    }

    // what you actually get
    // nothing Epic or better until the tenth roll
    let ti = pickTier(value, Math.random, ceilingFor(n))
    if (forceRef.current != null && forceRef.current >= 0) {
      ti = forceRef.current
      forceRef.current = null
    }
    const before = L.slots[slot]
    const challenge = pickChallenge(ti, before?.challenge)
    const tier = TIERS[ti]
    let mi = rollMutation()
    if (forceMutRef.current != null) {
      mi = forceMutRef.current
      forceMutRef.current = null
    }
    const mut = mi == null ? null : MUTATIONS[mi]

    await world.roll(slot, ti, mut)

    sound.sfx('reveal', tier.level)
    if (ti === 0) sound.sfx('common')
    const next = L.slots.slice()
    next[slot] = { ti, challenge, mi }
    setSlots(next)
    setRolls(n)
    setFound((f) => ({ ...f, [tier.key]: (f[tier.key] || 0) + 1 }))
    setReveal({ ti, challenge, mi, slot, n, luck: value })
    // the mutation word slams in front of the rarity a moment later
    if (mut) setTimeout(() => {
      sound.sfx('impact', 2)
      sound.sfx('thunder')
    }, MUT_DELAY)
    setLuck(null)
    setBusy(false)
    live.current = { ...live.current, busy: false, slots: next, rolls: n }
  }, [])
  rollRef.current = roll

  const lockIn = useCallback(() => {
    if (live.current.busy || live.current.slots.some((s) => !s)) return
    setReveal(null)
    setLocked(true)
    sound.sfx('reveal', 3)
  }, [])

  const unlock = useCallback(() => {
    setLocked(false)
    sound.sfx('select')
  }, [])

  const toggleMute = useCallback(() => {
    sound.unlock()
    const m = !sound.isMuted()
    sound.setMuted(m)
    setMuted(m)
  }, [])

  // keys: space to roll, 1 2 3 to pick a slot, M for sound
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat) return
      const k = e.key.toLowerCase()
      if (k === ' ' || k === 'enter' || k === 'e') {
        e.preventDefault()
        rollRef.current?.()
      } else if (k === '1' || k === '2' || k === '3') {
        if (!live.current.busy) select(Number(k) - 1)
      } else if (k === 'm') toggleMute()
      else if (k === 'escape') {
        setReveal(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [select, toggleMute])


  const full = slots.every(Boolean)
  const rarest = slots.reduce((best, s) => (s && s.ti > best ? s.ti : best), -1)
  const revealTier = reveal ? TIERS[reveal.ti] : null

  return (
    <div className="day13" ref={rootRef}>
      <div className="day13__stage" ref={stageRef} />
      <div className="day13__speed" ref={speedRef} aria-hidden="true" />
      <div className="day13__edge" ref={edgeRef} aria-hidden="true" />
      <div className="day13__bar day13__bar--top" aria-hidden="true" />
      <div className="day13__bar day13__bar--bottom" aria-hidden="true" />

      {/* top left: the name of the game */}
      <header className="day13__title">
        <span className="day13__logo">ORB RNG</span>
        <span className="day13__sub">13 December · roll for today&rsquo;s workout</span>
      </header>

      {/* top right: rolls, the index, sound */}
      <div className="day13__corner">
        <div className="day13__rolls">
          <span>ROLLS</span>
          <b>{rolls.toLocaleString('en-GB')}</b>
          {rolls < UNLOCK_ROLL - 1 && <em>EPIC+ IN {UNLOCK_ROLL - 1 - rolls}</em>}
          {rolls === UNLOCK_ROLL - 1 && <em className="is-now">EPIC+ UNLOCKS NOW</em>}
        </div>
        <button type="button" className="day13__btn day13__btn--small" onClick={toggleMute} aria-label={muted ? 'Sound on' : 'Sound off'}>
          {muted ? '🔇' : '🔊'}
        </button>
      </div>

      {/* the luck roll */}
      {luck && (
        <div
          key={luck.held ? 'held' : luck.key}
          className={`day13__luck${luck.held ? ' is-held' : ''}`}
          style={{ '--h': `${(40 + luck.step * 38) % 360}deg`, '--s': Math.min(1 + luck.step * 0.14, 2.2) }}
        >
          <span className="day13__luck-x">x{luckText(luck.value)}</span>
          <span className="day13__luck-word">{luck.label || 'LUCK'}</span>
        </div>
      )}

      {/* the climbing "1 in N", driven straight from the world */}
      <div className="day13__counter" ref={counterRef} aria-live="off">
        <span className="day13__counter-label" />
        <span className="day13__counter-num" />
      </div>

      {/* what came out of the orb */}
      {reveal && !locked && (
        <div className="day13__reveal-wrap" onClick={() => setReveal(null)}>
          <div
            className={`day13__reveal day13__reveal--${revealTier.key} day13__reveal--lv${revealTier.level}`}
            style={tierStyle(reveal.ti)}
          >
            <div className="day13__reveal-kicker">SLOT {reveal.slot + 1} ROLLED</div>
            <div className="day13__reveal-title">
              {reveal.mi != null && (
                <div className="day13__reveal-name day13__mut-word" style={{ '--a': MUTATIONS[reveal.mi].color, '--b': MUTATIONS[reveal.mi].color }}>
                  {MUTATIONS[reveal.mi].name}
                </div>
              )}
              <div className="day13__reveal-name" data-text={revealTier.name}>{revealTier.name}</div>
            </div>
            <div className="day13__reveal-odds">1 in {revealTier.shown}</div>
            <div className="day13__reveal-task">{reveal.challenge}</div>
            {reveal.mi != null && (
              <div className="day13__mut" style={{ '--mut': MUTATIONS[reveal.mi].color }}>
                {MUTATIONS[reveal.mi].twist}
              </div>
            )}
            <div className="day13__reveal-flavor">{revealTier.flavor}</div>
            {reveal.luck > 1 && <div className="day13__reveal-luck">rolled with x{luckText(reveal.luck)} luck</div>}
          </div>
        </div>
      )}

      {/* the first thing you see */}
      {!touched && !busy && (
        <div className="day13__hint">
          Three pedestals. Three orbs. Roll each one as many times as you like &mdash;
          <b> the rarer the orb, the easier your exercise.</b>
        </div>
      )}

      {/* bottom: the three slots and the buttons */}
      <div className="day13__bottom">
        <div className="day13__slots">
          {slots.map((s, i) => (
            <button
              type="button"
              key={i}
              className={`day13__slot${i === selected ? ' is-selected' : ''}${s ? ' is-full' : ''}${s && TIERS[s.ti].level >= 3 ? ' is-shiny' : ''}`}
              style={s ? tierStyle(s.ti) : undefined}
              onClick={() => !busy && select(i)}
              disabled={busy || locked}
            >
              <span className="day13__slot-n">SLOT {i + 1}</span>
              {s ? (
                <>
                  <span className="day13__slot-tier">{TIERS[s.ti].name}</span>
                  <span className="day13__slot-task">{s.challenge}</span>
                  {s.mi != null && (
                    <span className="day13__slot-mut" style={{ '--mut': MUTATIONS[s.mi].color }}>
                      {MUTATIONS[s.mi].name}: {MUTATIONS[s.mi].twist}
                    </span>
                  )}
                </>
              ) : (
                <span className="day13__slot-empty">EMPTY</span>
              )}
            </button>
          ))}
        </div>
        <div className="day13__actions">
          <button type="button" className="day13__btn day13__btn--roll" onClick={roll} disabled={busy || locked}>
            {busy ? 'ROLLING…' : slots[selected] ? `REROLL ${selected + 1}` : `ROLL ${selected + 1}`}
          </button>
          <button type="button" className="day13__btn day13__btn--lock" onClick={lockIn} disabled={!full || busy || locked}>
            LOCK IN
          </button>
        </div>
      </div>

      {/* locked in: today's training */}
      {locked && (
        <div className="day13__panel-wrap">
          <div className="day13__panel day13__panel--done">
            <div className="day13__panel-title">TODAY&rsquo;S TRAINING</div>
            <div className="day13__done-list">
              {slots.map((s, i) => (
                <div key={i} className="day13__done-item" style={tierStyle(s.ti)}>
                  <span className="day13__done-tier">{TIERS[s.ti].name}</span>
                  <span className="day13__done-task">{s.challenge}</span>
                  {s.mi != null && (
                    <span className="day13__slot-mut" style={{ '--mut': MUTATIONS[s.mi].color }}>
                      {MUTATIONS[s.mi].name}: {MUTATIONS[s.mi].twist}
                    </span>
                  )}
                  <span className="day13__done-odds">1 in {TIERS[s.ti].shown}</span>
                </div>
              ))}
            </div>
            <p className="day13__panel-foot">
              {rolls.toLocaleString('en-GB')} rolls. Rarest pull: <b>{rarest >= 0 ? TIERS[rarest].name : '—'}</b>. Go and do them.
            </p>
            <button type="button" className="day13__btn day13__btn--small" onClick={unlock}>
              KEEP ROLLING
            </button>
          </div>
        </div>
      )}

      <div className="day13__flash" ref={flashRef} aria-hidden="true" />
    </div>
  )
}
