// Day 10 — Frog Security is back. He needs 75 pull-ups.
//
// Same frog and same way of talking as day 6: press him to move his
// lines on, reply buttons appear under him. Saying you're done gives
// your egg some EXP (once per device), which grows it a bit.
import { useFadeIn } from './gabriel-fade-in.js'
import { useEffect, useRef, useState } from 'react'
import { useTypewriter, croak, Face } from './Day06.jsx'
import { addEggExp, getEggExp, hasClaimedExp, hasEgg } from './day08-egg.js'
import { EggPicture, nextStageExp, stageFor, stageProgress } from './egg-stages.jsx'
import frogBody from '../assets/day06-frog-body.png'
import bubble from '../assets/day06-bubble.png'
import './Day06.css'
import './Day10.css'

const EXP_SOURCE = 'day10'
const EXP_REWARD = 50

// Same fields as day 6's SCRIPT (say, next, options, reply, back, note,
// auto), plus:
//   reward   true = the EXP screen opens; closing it goes to `next`
const SCRIPT = {
  idle: { say: null, next: 'dots' },
  dots: { say: '...', next: 'again' },
  again: { say: 'you again.', next: 'need' },
  need: {
    say: 'I need you to do 75 pullups.',
    options: [
      { label: 'Why?', go: 'why' },
      { label: '75??', go: 'seventyFive' },
      { label: 'start doing pullups', doing: true, go: 'waiting' },
    ],
  },
  why: { say: 'security reasons.', reply: 'need' },
  seventyFive: { say: 'seventy. five.', reply: 'need' },

  waiting: {
    say: 'I will wait.',
    note: 'he watches you. he is counting.',
    options: [{ label: 'Done.', go: 'allDots' }],
  },
  allDots: { say: '...', auto: 900, next: 'all' },
  all: {
    say: 'all 75?',
    options: [
      { label: 'Yes.', go: 'good' },
      { label: 'Not yet.', go: 'notYet' },
    ],
  },
  notYet: { say: 'then go.', next: 'waiting' },
  good: { say: 'good. take this.', next: 'reward' },
  reward: { say: null, reward: true, next: 'end' },
  end: { say: 'ribbit.' },

  // Coming back after the EXP has been given.
  backAgain: { say: 'you already did them.', next: 'backDots' },
  backDots: { say: '...', next: 'backMore' },
  backMore: { say: 'do 75 more if you want. no exp though.' },
}

export default function Day10() {
  useFadeIn()
  const [stepId, setStepId] = useState('idle')
  const [visit, setVisit] = useState(0)
  const [tried, setTried] = useState(() => new Set())
  const [gain, setGain] = useState(null) // { before, after } while the EXP screen is open
  const step = SCRIPT[stepId]
  const { shown, done, skip } = useTypewriter(step.say, visit)

  function goTo(id) {
    setStepId(id)
    setVisit((n) => n + 1)
    if (SCRIPT[id].reward) {
      const result = addEggExp(EXP_SOURCE, EXP_REWARD)
      const now = getEggExp()
      setGain(result ?? { before: now, after: now })
    }
  }

  function closeReward() {
    setGain(null)
    if (step.reward) goTo(step.next)
  }

  // Croak on every other letter as he types, like day 6.
  const lastCount = useRef(0)
  useEffect(() => {
    const count = shown.length
    if (count === lastCount.current + 1) {
      const char = shown[count - 1]
      const short = (step.say?.length ?? 0) <= 4
      if (char !== ' ' && (short || count % 2 === 1)) croak()
    }
    lastCount.current = count
  }, [shown]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!step.auto || !done) return
    const timer = setTimeout(() => goTo(step.next), step.auto)
    return () => clearTimeout(timer)
  }, [stepId, visit, done]) // eslint-disable-line react-hooks/exhaustive-deps

  function pressFrog() {
    if (!done) return skip()
    if (stepId === 'idle' && hasClaimedExp(EXP_SOURCE)) return goTo('backAgain')
    if (step.next && !step.reward) goTo(step.next)
  }

  const pressable = step.next && !step.auto && !step.reward
  const menu = step.options ? step : step.reply ? SCRIPT[step.reply] : null

  function pick(option) {
    setTried((old) => new Set(old).add(option.go))
    goTo(option.go)
  }

  return (
    <div className="day06">
      <div className="day06__scene">
        <button
          type="button"
          className={['day06__frog', pressable && 'day06__frog--pressable'].filter(Boolean).join(' ')}
          onClick={pressFrog}
          aria-label="Frog Security"
        >
          <img src={frogBody} alt="" draggable={false} />
          <Face which="frog" />
        </button>

        {step.say && (
          <div className="day06__speech" key={visit}>
            <img className="day06__bubble" src={bubble} alt="" draggable={false} />
            <p className="day06__said" aria-live="polite">
              {shown}
            </p>
          </div>
        )}
      </div>

      <div className="day06__options">
        {step.note && (
          <p className="day06__note" key={`note-${visit}`}>
            {step.note}
          </p>
        )}
        {done &&
          menu?.options.map((option) => (
            <button
              key={option.label}
              type="button"
              className={[
                'day06__option',
                option.doing && 'day06__option--doing',
                tried.has(option.go) && 'day06__option--tried',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => pick(option)}
            >
              {option.label}
            </button>
          ))}
      </div>

      {gain && <ExpReward before={gain.before} after={gain.after} onClose={closeReward} />}
    </div>
  )
}

// The EXP screen: your egg, "+50 EXP", and the bar filling up. If the
// egg reaches a new stage it swaps to the bigger one with a pop.
function ExpReward({ before, after, onClose }) {
  // 'start': the bar as it was. 'fill': it fills up (to the top, if the
  // egg is about to grow). 'grown': the bigger egg, and the bar starts
  // again for the next stage.
  const [phase, setPhase] = useState('start')
  const gained = after - before
  const grew = stageFor(after) > stageFor(before)
  const finished = phase === 'grown' || (phase === 'fill' && !grew)
  const exp = finished ? after : before
  const stage = stageFor(exp)
  const next = nextStageExp(exp)
  const progress = phase === 'fill' && grew ? 1 : stageProgress(exp)

  useEffect(() => {
    if (!gained) return
    const timers = [setTimeout(() => setPhase('fill'), 900)]
    if (grew) timers.push(setTimeout(() => setPhase('grown'), 900 + 1400))
    return () => timers.forEach(clearTimeout)
  }, [gained, grew])

  return (
    <div className="day10__back" onClick={onClose}>
      <div className="day10__panel" onClick={(e) => e.stopPropagation()}>
        <span
          className={`day10__egg${phase === 'grown' ? ' day10__egg--grew' : ''}`}
          key={stage}
          aria-hidden="true"
        >
          <EggPicture stage={stage} />
        </span>

        {gained > 0 ? (
          <p className="day10__gain">+{gained} EXP</p>
        ) : (
          <p className="day10__gain day10__gain--none">no new EXP</p>
        )}

        <div className="day10__bar" aria-label={`${exp} EXP`}>
          <span
            className={`day10__fill${phase === 'grown' ? ' day10__fill--reset' : ''}`}
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <p className="day10__count">{next ? `${exp} / ${next} EXP` : `${exp} EXP`}</p>

        {phase === 'grown' && <p className="day10__grew">your egg grew!</p>}
        {!hasEgg() && (
          <p className="day10__no-egg">you have no egg yet (day 8). the EXP is saved for it.</p>
        )}

        <button type="button" className="day06__option day10__close" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  )
}
