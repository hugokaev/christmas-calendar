// 9 December — THE DEEP DIVE.
//
// Seven prompts. Any correct answer takes you deeper, but the obvious
// ones barely move you: the rarer the answer, the further you sink.
// How deep you get decides how much work you are in for, which is not
// something the diver needs to know before they set off.
//
// The questions live in day09-questions.js. That filename deliberately
// does not look like Day09.jsx, so the day-finder in index.js skips it.
//
// The challenge comes from Editor -> 9 December; until something is
// saved there it uses the list below. Either way the numbers in it are
// scaled by the dive.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MAX_SCORE, SCORES, TIER_NAMES, clean, grade, nearest, sevenQuestions } from './day09-questions.js'
import './Day09.css'

const DEFAULT_ITEMS = ['2 km run']

const SECONDS = 25

/**
 * How much work the dive earned you.
 *
 * A shallow dive multiplies the challenge; a deep one cuts it right
 * down. Fitted to the 35 points on offer: about seven points is three
 * times the distance, thirteen is roughly level, and a clean sweep is
 * a twentieth of it. Clamped at both ends, so you always go out for
 * something.
 */
export function multiplierFor(score) {
  const raw = 5.5 * Math.exp(-0.13 * score)
  return Math.min(3, Math.max(0.05, Math.round(raw * 100) / 100))
}

/**
 * Scale the number at the front of a line, if there is one.
 *
 * Small numbers are distances and keep a decimal place, because
 * 4km at a tenth is 0.4km and not "zero". Bigger ones are reps and
 * stay whole.
 */
function scale(line, factor) {
  const match = line.match(/^\s*(\d+(?:\.\d+)?)\s*(.*)$/)
  if (!match) return line
  const base = Number(match[1])
  const raw = base * factor
  const n = base < 10
    ? Math.max(0.4, Math.round(raw * 10) / 10)
    : Math.max(1, Math.round(raw))
  return `${n} ${match[2]}`
}

export default function Day09({ secret }) {
  const [stage, setStage] = useState('brief')   // brief | play | result
  const [questions, setQuestions] = useState(() => sevenQuestions())
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [answer, setAnswer] = useState('')
  const [left, setLeft] = useState(SECONDS)
  const [flash, setFlash] = useState(null)      // what the last answer did
  const [note, setNote] = useState(null)        // not on the list / did you mean
  const [shake, setShake] = useState(false)
  const [log, setLog] = useState([])

  const inputRef = useRef(null)
  const locked = useRef(false)

  const title = secret?.title?.trim() || 'THE DEEP DIVE'
  const saved = (secret?.instructions ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  const base = saved.length > 0 ? saved : DEFAULT_ITEMS

  const question = questions[index]
  const factor = multiplierFor(score)

  const next = useCallback(() => {
    setFlash(null)
    setNote(null)
    setAnswer('')
    setLeft(SECONDS)
    locked.current = false
    setIndex((i) => {
      if (i + 1 >= questions.length) {
        setStage('result')
        return i
      }
      return i + 1
    })
  }, [questions.length])

  /** Bank an answer at its tier and sink. */
  const accept = useCallback((tier, said) => {
    locked.current = true
    const points = SCORES[tier]
    setScore((n) => n + points)
    setNote(null)
    setFlash({ tier, points, said })
    setLog((current) => [...current, { ask: question.ask, said, tier, points }])
    setTimeout(next, 1500)
  }, [question, next])

  /**
   * Take a go at the prompt.
   *
   * A wrong answer does not cost you the question any more: it is
   * refused, the box shakes, and the clock keeps running. A near miss
   * offers the word it thinks you meant, and pressing enter again
   * takes it.
   */
  const submit = useCallback((text) => {
    if (locked.current || stage !== 'play') return
    const typed = text.trim()
    if (!typed) {
      setShake(true)
      setTimeout(() => setShake(false), 420)
      return
    }

    const tier = grade(question, typed)
    if (tier) {
      accept(tier, typed)
      return
    }

    // pressing enter on an unchanged near miss accepts the correction
    if (note?.kind === 'suggest' && clean(typed) === clean(note.from)) {
      accept(note.tier, note.word)
      return
    }

    const near = nearest(question, typed)
    if (near) {
      setNote({ kind: 'suggest', word: near.word, tier: near.tier, from: typed })
      return
    }

    setNote({ kind: 'miss' })
    setShake(true)
    setTimeout(() => setShake(false), 420)
  }, [question, stage, note, accept])

  /** The clock beat you to it. */
  const timeUp = useCallback(() => {
    if (locked.current) return
    locked.current = true
    setNote(null)
    setFlash({ tier: null, points: 0, said: '' })
    setLog((current) => [...current, { ask: question.ask, said: '', tier: null, points: 0 }])
    setTimeout(next, 1300)
  }, [question, next])

  // the clock on each prompt
  useEffect(() => {
    if (stage !== 'play' || flash) return undefined
    const timer = setInterval(() => {
      setLeft((n) => {
        if (n <= 0.1) {
          timeUp()
          return 0
        }
        return Math.round((n - 0.1) * 10) / 10
      })
    }, 100)
    return () => clearInterval(timer)
  }, [stage, flash, timeUp])

  useEffect(() => {
    if (stage === 'play' && !flash) inputRef.current?.focus()
  }, [stage, flash, index])

  function dive() {
    setQuestions(sevenQuestions())
    setIndex(0)
    setScore(0)
    setAnswer('')
    setLeft(SECONDS)
    setFlash(null)
    setLog([])
    locked.current = false
    setStage('play')
  }

  // 0 at the surface, 1 with every point in the bag
  const depth = Math.min(1, score / MAX_SCORE)

  return (
    <div className={`day09 day09--${stage}`} style={{ '--depth': depth }}>
      <div className="day09__water" aria-hidden="true" />
      <div className="day09__bubbles" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} style={{ left: `${(i * 7.3) % 100}%`, animationDelay: `${(i % 7) * 1.1}s` }} />
        ))}
      </div>

      {stage !== 'brief' && (
        <div className="day09__rail" aria-hidden="true">
          <span className="day09__diver" style={{ top: `${depth * 100}%` }}>
            <b>{'∴'}</b>
          </span>
          <span className="day09__depth">{score} PTS</span>
        </div>
      )}

      {stage === 'brief' && (
        <div className="day09__card">
          <p className="day09__tag">09 DEC</p>
          <h1 className="day09__title">{title}</h1>
          <p className="day09__blurb">
            SEVEN PROMPTS. ANY CORRECT ANSWER TAKES YOU DEEPER &mdash; BUT THE
            OBVIOUS ONES BARELY MOVE YOU. THE STRANGER YOUR ANSWER, THE
            FURTHER YOU SINK.
          </p>
          <p className="day09__warn">YOUR SCORE MATTERS.</p>
          <button className="day09__go" type="button" onClick={dive}>DIVE</button>
        </div>
      )}

      {stage === 'play' && question && (
        <div className="day09__dive">
          <p className="day09__count">{index + 1} / {questions.length}</p>
          <h2 className="day09__ask">{question.ask}</h2>

          {!flash && (
            <>
              <form
                className={`day09__form${shake ? ' day09__form--no' : ''}`}
                onSubmit={(e) => { e.preventDefault(); submit(answer) }}
              >
                <input
                  ref={inputRef}
                  className="day09__input"
                  value={answer}
                  onChange={(e) => { setAnswer(e.target.value); setNote(null) }}
                  placeholder="TYPE AN ANSWER"
                  autoComplete="off"
                  spellCheck="false"
                  aria-label={question.ask}
                />
                <button className="day09__send" type="submit">SINK</button>
              </form>
              <div className="day09__clock" aria-hidden="true">
                <span style={{ width: `${(left / SECONDS) * 100}%` }} />
              </div>

              {note?.kind === 'miss' && (
                <p className="day09__note" role="status">NOT ON THE LIST</p>
              )}

              {note?.kind === 'suggest' && (
                <p className="day09__note day09__note--ask" role="status">
                  DID YOU MEAN{' '}
                  <button type="button" className="day09__fix" onClick={() => accept(note.tier, note.word)}>
                    {note.word.toUpperCase()}
                  </button>
                  ? PRESS ENTER AGAIN
                </p>
              )}
            </>
          )}

          {/* the top two tiers set the whole sea off */}
          {(flash?.tier === 'rare' || flash?.tier === 'wild') && (
            <div className={`day09__party day09__party--${flash.tier}`} key={index} aria-hidden="true">
              <span className="day09__wash" />
              <span className="day09__ring" />
              <span className="day09__ring day09__ring--two" />
              {Array.from({ length: flash.tier === 'wild' ? 36 : 24 }, (_, i) => (
                <span
                  key={i}
                  className="day09__spark"
                  style={{
                    '--a': `${(i * 360) / (flash.tier === 'wild' ? 36 : 24)}deg`,
                    '--d': `${-110 - (i % 4) * 46}px`,
                    animationDelay: `${(i % 6) * 35}ms`,
                  }}
                />
              ))}
            </div>
          )}

          {flash && (
            <p className={`day09__flash day09__flash--${flash.tier || 'none'}`}>
              {flash.tier
                ? <>{flash.said.toUpperCase()} &mdash; {TIER_NAMES[flash.tier]} <b>+{flash.points}</b></>
                : <>TOO SLOW <b>+0</b></>}
            </p>
          )}
        </div>
      )}

      {stage === 'result' && (
        <div className="day09__card day09__card--result">
          <p className="day09__tag">YOU SCORED</p>
          <h1 className="day09__final">{score}<small>/{MAX_SCORE}</small></h1>
          <p className="day09__verdict">
            {score >= 28 ? 'THE TRENCH. NOBODY GOES DOWN THERE.'
              : score >= 20 ? 'DEEP WATER. WELL DIVED.'
              : score >= 13 ? 'HALFWAY DOWN. NOT BAD.'
              : 'YOU BARELY LEFT THE SURFACE.'}
          </p>

          <p className="day09__rate">YOUR DIVE SETS TODAY AT <b>&times;{factor.toFixed(2)}</b></p>

          <ul className="day09__list">
            {base.map((item, i) => (
              <li key={i} style={{ animationDelay: `${i * 70}ms` }}>{scale(item, factor)}</li>
            ))}
          </ul>

          <details className="day09__log">
            <summary>WHAT YOU SAID</summary>
            <ul>
              {log.map((entry, i) => (
                <li key={i}>
                  <span>{entry.said || '—'}</span>
                  <b>{entry.tier ? `${TIER_NAMES[entry.tier]} +${entry.points}` : '+0'}</b>
                </li>
              ))}
            </ul>
          </details>

          <button className="day09__go" type="button" onClick={dive}>DIVE AGAIN</button>
        </div>
      )}
    </div>
  )
}
