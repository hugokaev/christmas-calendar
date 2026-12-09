// 9 December — THE VALE OF MALAKAR.
//
// A straight line through a pixel valley, with something different
// happening in every part of it: a storm at the gate, a man who has
// not stood up since Tuesday, a wolf pack in the grove, an ember
// storm at the forge, a blackout in the barrow, and a demon on a bone
// throne at the end. You walk right, you do what you are told, and
// you press one button to say you did it.
//
// Seven files:
//   Day09.jsx        this — the run of the day, the events, the fight
//   day09-scene.js   the pixel painter, the walking and the cutscenes
//   day09-rooms.js   the six rooms
//   day09-quest.js   everybody's lines and everybody's demands
//   day09-art.jsx    portraits, ward badges, rings
//   day09-task.jsx   the task card
//   day09-sound.js   the music and the noises, made live
//
import { useCallback, useEffect, useRef, useState } from 'react'
import '@fontsource/pixelify-sans/400.css'
import '@fontsource/pixelify-sans/700.css'
import { createVale } from './day09-scene.js'
import { ROOMS } from './day09-rooms.js'
import {
  WARDS, WARD_AT, TALK, MALAKAR, WOLVES, EVENTS, INTRO,
} from './day09-quest.js'
import { Portrait, Ward, Ring, Sword } from './day09-art.jsx'
import { giveSword } from './day09-sword.js'
import Task from './day09-task.jsx'
import * as sound from './day09-sound.js'
import './Day09.css'

const TYPE_MS = 22
const DASH_SECONDS = 18
const WISP_AT = [170, 330, 470]

/** Text a letter at a time, with a little voice under it. */
function Spoken({ text, done, onRest }) {
  const [shown, setShown] = useState('')
  useEffect(() => {
    setShown('')
    let i = 0
    const id = setInterval(() => {
      i += 1
      setShown(text.slice(0, i))
      if (i % 3 === 0) sound.blip(i % 2 === 0)
      if (i >= text.length) { clearInterval(id); onRest?.() }
    }, TYPE_MS)
    return () => clearInterval(id)
  }, [text, onRest])
  return <p className="day09__text">{done ? text : shown}</p>
}

export default function Day09() {
  const canvasRef = useRef(null)
  const vale = useRef(null)
  const pending = useRef(0)

  const [started, setStarted] = useState(false)
  const [muted, setMuted] = useState(false)
  const [roomId, setRoomId] = useState('meadow')
  const [place, setPlace] = useState(null)
  const [near, setNear] = useState(null)
  const [cleared, setCleared] = useState({})
  const [wards, setWards] = useState([])
  const [talk, setTalk] = useState(null)
  const [full, setFull] = useState(false)
  const [task, setTask] = useState(null)
  const [strike, setStrike] = useState(null)
  const [round, setRound] = useState(0)
  const [metBoss, setMetBoss] = useState(false)
  const [dead, setDead] = useState(false)
  const [crowned, setCrowned] = useState(false)
  const [shout, setShout] = useState(null)
  const [wolves, setWolves] = useState('away')
  const [busyBoss, setBusyBoss] = useState(false)
  const [lit, setLit] = useState(0)
  const [dash, setDash] = useState(null)         // seconds left in the ember storm
  const [seen, setSeen] = useState({})           // which room briefings have played

  const def = ROOMS[roomId]
  const ward = WARD_AT[roomId]
  const doorOpen = roomId === 'gate' || !!cleared[roomId]
  const busy = !!(talk || task || strike || crowned || busyBoss)

  const say = useCallback((who, lines, then) => {
    setTalk({ who, lines, i: 0, then })
    setFull(false)
  }, [])

  const flash = (text, ms = 2400) => {
    setShout(text)
    setTimeout(() => setShout(null), ms)
  }

  // ── talking ──────────────────────────────────────────────────
  const onUse = useCallback((n) => {
    if (n.kind === 'npc') {
      const who = n.id
      if (who === 'gordon') {
        sound.blip()
        say('gordon', cleared.hamlet ? EVENTS.gordon.up : EVENTS.gordon.down, 'nothing')
        return
      }
      const script = TALK[who]
      if (cleared[roomId]) { say(who, script.after, 'nothing'); return }
      if (who === 'pip') { say(who, script.first, 'after'); return }
      say(who, [...script.first, ...script.task], 'task')
      return
    }
    if (n.kind === 'boss') {
      if (dead) return
      if (!metBoss) {
        setMetBoss(true)
        vale.current?.setCinema(true)
        vale.current?.bossRise()
        vale.current?.hit(1.4)
        vale.current?.strike(0.6)
        sound.roar()
        sound.music('boss')
        say('boss', MALAKAR.meet, 'round')
        return
      }
      say('boss', [MALAKAR.rounds[round].taunt], 'round')
    }
  }, [cleared, roomId, say, metBoss, dead, round])

  const onBlocked = useCallback(() => {
    sound.thud()
    flash('The way is shut until you have done what was asked.', 2200)
  }, [])

  // the wolves jump you once you are into the grove
  const ambush = useRef(null)
  ambush.current = () => {
    if (roomId !== 'grove' || wolves !== 'away' || busy) return
    setWolves('fighting')
    vale.current?.setWolves('coming')
    vale.current?.hit(0.8)
    sound.growl()
    say('wolves', WOLVES.meet, 'wolves')
  }

  // ── the world ────────────────────────────────────────────────
  useEffect(() => {
    if (!started) return undefined
    const canvas = canvasRef.current
    if (!canvas) return undefined
    if (pending.current) { clearTimeout(pending.current); pending.current = 0 }
    if (vale.current) return undefined
    const made = createVale(canvas, {
      onTick: (n, x) => {
        setNear(n)
        if (x > 230) ambush.current?.()
      },
      onStep: () => sound.step_(),
      onWisp: (n) => {
        setLit(n)
        sound.spark()
        vale.current?.hit(0.2)
      },
      onUse,
      onBlocked,
      onRoom: (d) => {
        setRoomId(d.id)
        setPlace(d.name)
        vale.current?.setDoorOpen(d.id === 'gate' || !!cleared[d.id])
        sound.door()
        sound.music(d.id)
      },
    })
    vale.current = made
    made.setDoorOpen(false)
    made.setWind(0)
    setPlace(ROOMS.meadow.name)
    if (import.meta.env.DEV) window.__vale = made
    return () => {
      pending.current = setTimeout(() => { made.stop(); vale.current = null }, 0)
    }
  }, [started, onUse, onBlocked])

  useEffect(() => { vale.current?.setDoorOpen(doorOpen) }, [doorOpen, roomId, started])
  useEffect(() => { vale.current?.lock(busy) }, [busy])
  useEffect(() => {
    const who = talk?.who
    vale.current?.setTalking(who && TALK[who] ? who : null)
  }, [talk])
  useEffect(() => {
    if (!place) return undefined
    const id = setTimeout(() => setPlace(null), 3200)
    return () => clearTimeout(id)
  }, [place])

  // ── what each room does to you ───────────────────────────────
  useEffect(() => {
    const v = vale.current
    if (!v || !started) return
    v.setWind(roomId === 'gate' ? 1 : 0)
    v.setHeat(roomId === 'forge' && !cleared.forge)
    v.setDark(roomId === 'barrow' && lit < 3)
    v.setNpcHidden(roomId === 'barrow' && lit < 3)
    v.setCinema(roomId === 'ash' && metBoss && !dead)
    if (roomId !== 'barrow') v.lightWisps([])
    else if (lit === 0) v.lightWisps(WISP_AT)
  }, [roomId, started, cleared.forge, lit, metBoss, dead])

  // the briefing for each place, once, as soon as you arrive
  useEffect(() => {
    if (!started || busy || seen[roomId]) return
    const key = { gate: 'storm', forge: 'heat', barrow: 'wisps' }[roomId]
    setSeen((v) => ({ ...v, [roomId]: true }))
    if (!key) return
    say(key, EVENTS[key].lines, 'nothing')
  }, [roomId, started, busy, seen, say])

  // the noises each place makes to itself
  useEffect(() => {
    if (!started) return undefined
    const noise = {
      meadow: () => (Math.random() < 0.6 ? sound.chirp() : sound.creak()),
      gate: () => sound.gust(),
      hamlet: () => (Math.random() < 0.5 ? sound.creak() : sound.chirp()),
      grove: () => (Math.random() < 0.7 ? sound.chirp() : sound.spark()),
      forge: () => sound.clang(),
      barrow: () => (Math.random() < 0.5 ? sound.moan() : sound.creak()),
      ash: () => sound.rumble(),
    }[roomId]
    if (!noise) return undefined
    const id = setInterval(() => { if (Math.random() < 0.75) noise() }, 2600)
    return () => clearInterval(id)
  }, [roomId, started])

  // lightning at the gate, and while the demon is up
  useEffect(() => {
    if (!started) return undefined
    if (roomId !== 'gate' && !(roomId === 'ash' && metBoss && !dead)) return undefined
    const id = setInterval(() => {
      vale.current?.strike(roomId === 'gate' ? 0.3 : 0.45)
      if (roomId === 'gate') sound.gust()
    }, 4200)
    return () => clearInterval(id)
  }, [roomId, started, metBoss, dead])

  // the forge's ember storm: get across it, or get pushed back
  useEffect(() => {
    if (roomId !== 'forge' || cleared.forge || busy || !started) { setDash(null); return undefined }
    setDash((d) => (d === null ? DASH_SECONDS : d))
    const id = setInterval(() => {
      setDash((d) => {
        if (d === null) return d
        if (d <= 1) {
          vale.current?.place(30)
          vale.current?.hit(1)
          sound.thud(true)
          flash(EVENTS.heat.failed)
          return DASH_SECONDS
        }
        return d - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [roomId, cleared.forge, busy, started])

  // the third wisp brings Barnaby out
  useEffect(() => {
    if (lit !== 3 || roomId !== 'barrow') return
    sound.chime()
    vale.current?.hit(0.4)
    flash(EVENTS.wisps.done, 3000)
  }, [lit, roomId])

  // ── moving the story on ──────────────────────────────────────
  function finish(then, who) {
    setTalk(null)
    if (then === 'task') {
      const w = WARD_AT[roomId]
      setTask({ kind: 'ward', who, kicker: 'THE PRICE', name: w.name, count: w.count, brief: w.brief })
    } else if (then === 'after') {
      setCleared((c) => ({ ...c, [roomId]: true }))
      if (roomId === 'hamlet') vale.current?.standGordon()
      vale.current?.cheer()
      sound.chime()
    } else if (then === 'wolves') {
      setTask({ kind: 'wolves', who: 'wolves', kicker: 'WOLF PACK', name: WOLVES.name, count: WOLVES.count, brief: WOLVES.brief })
    } else if (then === 'wolvesGone') {
      setWolves('beaten')
    } else if (then === 'round') {
      const r = MALAKAR.rounds[round]
      setTask({ kind: 'round', who: 'boss', kicker: `RING OF ${r.ring}`, name: r.name, count: r.count, brief: r.brief })
    } else if (then === 'end') {
      crown()
    }
  }

  function crown() {
    vale.current?.setCinema(false)
    vale.current?.setFinale(true)
    sound.music('crown')
    sound.fanfare()
    giveSword()
    setCrowned(true)
  }

  function advance() {
    if (!talk) return
    if (!full) { setFull(true); return }
    if (talk.i + 1 < talk.lines.length) {
      setTalk({ ...talk, i: talk.i + 1 })
      setFull(false)
      return
    }
    finish(talk.then, talk.who)
  }

  function taskDone() {
    const kind = task.kind
    const who = task.who
    setTask(null)
    if (kind === 'wolves') {
      vale.current?.hit(1)
      vale.current?.setWolves('gone')
      sound.thud(true)
      flash('The pack scatters')
      say('wolves', WOLVES.after, 'wolvesGone')
      return
    }
    if (kind === 'ward') {
      const w = WARD_AT[roomId]
      setWards((v) => (v.includes(w.short) ? v : [...v, w.short]))
      flash(`${w.ward} earned`)
      vale.current?.cheer()
      sound.chime()
      say(who, TALK[who].after, 'after')
      return
    }
    setStrike(true)
  }

  function hit() {
    setStrike(null)
    const r = round
    const spec = MALAKAR.rounds[r]
    const last = r >= MALAKAR.rounds.length - 1
    vale.current?.hit(1.6)
    vale.current?.strike(0.7)
    vale.current?.setBossState('hurt')
    sound.thud(true)
    setBusyBoss(true)

    // he answers with a set of his own, on the floor, in front of you
    setTimeout(() => {
      vale.current?.setBossState('workout')
      flash(`MALAKAR ANSWERS — ${spec.backSet}`, 3400)
      sound.roar()
    }, 600)

    setTimeout(() => {
      setBusyBoss(false)
      if (last) {
        vale.current?.setBossState('dead')
        vale.current?.hit(1.8)
        sound.thud(true)
        setDead(true)
        setRound(MALAKAR.rounds.length)
        say('boss', [spec.back, spec.broke, MALAKAR.hitLines[3], ...MALAKAR.dead], 'end')
      } else {
        vale.current?.setBossState('idle')
        vale.current?.bossSwing()
        vale.current?.hit(1)
        sound.roar()
        setRound(r + 1)
        say('boss', [
          spec.back, spec.broke, MALAKAR.hitLines[r], MALAKAR.swipes[r], MALAKAR.rounds[r + 1].taunt,
        ], 'round')
      }
    }, 4000)
  }

  // ── the one thing to do next ─────────────────────────────────
  const objective = (() => {
    if (crowned) return 'Hero of the Vale'
    if (def.boss) {
      if (dead) return 'It is over. Read the bill.'
      if (!metBoss) return near?.kind === 'boss' ? 'Press E — face Malakar' : 'Walk right, to the throne'
      return `Break his rings — ${MALAKAR.rounds.length - round} to go`
    }
    if (wolves === 'fighting') return 'Wolves! Five flying kicks'
    if (roomId === 'barrow' && lit < 3) return `Light the wisps — ${lit} of 3`
    if (roomId === 'meadow' && !cleared.meadow) {
      return near?.kind === 'npc' ? 'Press E — hear Pip out' : 'Walk right, find Pip the Hopeful'
    }
    if (ward && !cleared[roomId]) {
      const name = TALK[ward.who].name
      if (roomId === 'forge' && dash !== null) return `Reach Grumthar — ${dash}s`
      return near?.kind === 'npc' && near.id !== 'gordon' ? `Press E — talk to ${name}` : `Walk right, find ${name}`
    }
    return near?.kind === 'door' ? `Press E — on to ${def.nextName}` : `Walk right, to ${def.nextName}`
  })()

  function begin() {
    sound.unlock()
    sound.music('meadow')
    setStarted(true)
  }

  function toggleMute() {
    const next = !muted
    setMuted(next)
    sound.setMuted(next)
  }

  useEffect(() => () => sound.stop(), [])

  if (!started) {
    return (
      <div className="day09 day09--intro">
        <div className="day09__card day09__card--intro">
          <p className="day09__kicker">9 DECEMBER</p>
          <h2 className="day09__title">THE VALE<br />OF MALAKAR</h2>
          {INTRO.map((line) => <p key={line} className="day09__brief">{line}</p>)}
          <button type="button" className="day09__go" onClick={begin}>ENTER THE VALE</button>
          <p className="day09__honest">A / D or the arrows to walk — or hold the left or right side of the screen · sound on</p>
        </div>
      </div>
    )
  }

  const speaker = talk
    ? talk.who === 'boss' ? { name: MALAKAR.name, colour: MALAKAR.colour }
      : talk.who === 'wolves' ? { name: WOLVES.who, colour: WOLVES.colour }
        : talk.who === 'gordon' ? { name: EVENTS.gordon.who, colour: EVENTS.gordon.colour }
          : EVENTS[talk.who] ? { name: EVENTS[talk.who].who, colour: EVENTS[talk.who].colour }
            : TALK[talk.who]
    : null
  const KNOWN = ['boss', 'wolves', 'gordon']
  const portraitOf = (who) => (TALK[who] || KNOWN.includes(who) ? who : 'player')

  const touch = {
    onPointerDown: (e) => {
      if (busy || e.target.closest('button, a')) return
      const box = e.currentTarget.getBoundingClientRect()
      vale.current?.walk(e.clientX - box.left < box.width / 2 ? -1 : 1)
    },
    onPointerUp: () => vale.current?.walk(0),
    onPointerLeave: () => vale.current?.walk(0),
    onPointerCancel: () => vale.current?.walk(0),
  }

  return (
    <div className="day09" {...touch}>
      <canvas ref={canvasRef} className="day09__canvas" />

      <div className="day09__hud">
        <p className="day09__objective">{objective}</p>
        <div className="day09__wards">
          {WARDS.map((w) => (
            <span key={w.short} className={`day09__ward${wards.includes(w.short) ? ' is-lit' : ''}`} title={w.ward}>
              <Ward id={w.short} lit={wards.includes(w.short)} />
            </span>
          ))}
          <button type="button" className="day09__mute" onClick={toggleMute} aria-label="sound">
            {muted ? '♪̸' : '♪'}
          </button>
        </div>
      </div>

      {def.boss && metBoss && !dead && (
        <div className="day09__rings">
          {MALAKAR.rounds.slice(0, 3).map((r, i) => (
            <span key={r.ring} className="day09__ring"><Ring broken={i < round} /></span>
          ))}
        </div>
      )}

      {place && (
        <div className="day09__discover">
          <p className="day09__discover-kicker">NEW AREA DISCOVERED</p>
          <p className="day09__discover-name">{place}</p>
        </div>
      )}
      {shout && <p className="day09__shout">{shout}</p>}
      {crowned && (
        <div className="day09__finish">
          <p className="day09__crowned">HERO OF THE VALE</p>
          <p className="day09__crowned-sub">Malakar is dead. The valley owes you one.</p>
          <div className="day09__prize">
            <span className="day09__prize-art"><Sword /></span>
            <p className="day09__prize-name">THE CHICKEN HERO&rsquo;S SWORD</p>
            <p className="day09__prize-note">Taken off the throne. It is on your calendar now, next to the egg.</p>
          </div>
        </div>
      )}

      {!crowned && near && !busy && (
        <button type="button" className="day09__interact" onClick={() => vale.current?.use()}>
          <span className="day09__ekey">E</span>
          {near.kind === 'door' ? `Go to ${def.nextName}`
            : near.kind === 'boss' ? 'Face Malakar'
              : near.id === 'gordon' ? 'Talk to Gordon' : `Talk to ${TALK[near.id]?.name ?? 'them'}`}
        </button>
      )}

      {talk && (
        <button type="button" className="day09__dialogue" onClick={advance}>
          <span className="day09__portrait"><Portrait who={portraitOf(talk.who)} talking={!full} /></span>
          <span className="day09__speech">
            <span className="day09__who" style={{ background: speaker.colour }}>{speaker.name}</span>
            <Spoken text={talk.lines[talk.i]} done={full} onRest={() => setFull(true)} />
            <span className="day09__more">▸</span>
          </span>
        </button>
      )}

      {task && (
        <Task
          kicker={task.kicker}
          name={task.name}
          count={task.count}
          brief={task.brief}
          button={task.kind === 'round' ? 'DONE — NOW HIT HIM' : 'I DID IT'}
          onDone={taskDone}
        />
      )}

      {strike && (
        <div className="day09__overlay day09__overlay--clear">
          <button type="button" className="day09__strike" onClick={hit}>STRIKE</button>
        </div>
      )}

    </div>
  )
}
