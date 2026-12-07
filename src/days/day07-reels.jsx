// Act one of 7 December: the scroll.
//
// Twenty reels. You said one minute. The art is hand-drawn in the
// same flat paint.net way as Gabriel's day 4 — small PNGs blown up
// with image-rendering: pixelated — and the captions are HTML, so
// they stay readable at any size.
//
// The lowercase filename keeps this out of the day-finder in
// index.js, which only picks up Day07.jsx and its like.
import { useCallback, useEffect, useRef, useState } from 'react'

// Vite turns this into a map of path -> url at build time.
const ART = import.meta.glob('../assets/day07-reels/*.png', {
  eager: true,
  import: 'default',
})

const art = (n) => ART[`../assets/day07-reels/reel${String(n).padStart(2, '0')}.png`]

export const REEL_COUNT = 20


/**
 * The feed.
 *
 * `handle` is who posted it, `caption` is what they said, and
 * `likes` is a number that is never checked by anybody.
 */
const REELS = [
  { handle: '@icebergdeepdive', caption: 'the brainrot iceberg — level 4 broke me', tag: 'deepdive' },
  { handle: '@tierlist.central', caption: 'ranking every italian brainrot, S tier is obvious', tag: 'tierlist' },
  { handle: '@sahur.hour', caption: 'tung tung tung tung tung tung sahur', tag: 'brainrot' },
  { handle: '@diy.but.why', caption: 'how to make a thing you will never use (full tutorial)', tag: 'tutorial' },
  { handle: '@reacting2u', caption: 'reacting to my own reaction video', tag: 'reaction' },
  { handle: '@splitscreen.slop', caption: 'reddit story + parkour so your brain stays on', tag: 'story' },
  { handle: '@labubu.resale', caption: 'he cost more than my rent and i would do it again', tag: 'labubu' },
  { handle: '@worstopinions', caption: 'cereal is a soup and i will not be debating this', tag: 'ragebait' },
  { handle: '@sixseven.kid', caption: 'sixty seven. that is the whole video.', tag: '67' },
  { handle: '@catstareposting', caption: 'he has been doing this for nine hours', tag: 'cat' },
  { handle: '@5am.disciplined', caption: 'my 5am routine (i have not slept)', tag: 'grindset' },
  { handle: '@mukbang.mayhem', caption: 'eating 400 nuggets while telling you my problems', tag: 'mukbang' },
  { handle: '@connect.the.dots', caption: 'the red string explains everything. everything.', tag: 'conspiracy' },
  { handle: '@askingstrangers', caption: 'street interview: is a hotdog a sandwich', tag: 'interview' },
  { handle: '@gym.pov', caption: 'filming myself so the set counts', tag: 'gym' },
  { handle: '@soap.and.slice', caption: 'no talking. just the soap. headphones on.', tag: 'asmr' },
  { handle: '@ballerina.cappuccina', caption: 'ballerina cappuccina ya ya ya', tag: 'brainrot' },
  { handle: '@comicallylarge', caption: 'i made the worlds biggest one of these', tag: 'food' },
  { handle: '@clutch.whisper', caption: 'turn it up, he whispers the entire clip', tag: 'gaming' },
  { handle: '@', caption: 'are you still watching', tag: '' },
]

/** What the phone says to you as you go deeper. */
const NUDGES = {
  5: 'five in. "just one more."',
  9: 'you have learned nothing.',
  13: 'you now know what level 4 of the iceberg is.',
  16: 'your thumb is doing this by itself now.',
  19: 'one more. genuinely the last one.',
}

const LIKES = [
  '812K', '4.2M', '99K', '1.1M', '77K', '340K', '2.8M', '614K',
  '18K', '5.6M', '92K', '1.9M', '233K', '408K', '3.1M', '66K',
  '7.4M', '155K', '880K', '∞',
]

export default function Reels({ onDone }) {
  const [at, setAt] = useState(0)        // which reel is on screen
  const [nudge, setNudge] = useState(null)
  const [tried, setTried] = useState(false)

  // The swipe is done straight on the DOM node rather than through
  // state: a pointermove fires far more often than React can usefully
  // re-render, and rendering on every one of them is what made this
  // stutter. React only hears about it when the reel actually turns.
  const frameRef = useRef(null)
  const railRef = useRef(null)
  const grab = useRef(null)
  const dyRef = useRef(0)
  const busy = useRef(false)

  const reel = REELS[Math.min(at, REELS.length - 1)]
  const next = REELS[Math.min(at + 1, REELS.length - 1)]
  const done = at >= REEL_COUNT

  /** Put the rail where it should be, without going through React. */
  const place = (y, ease) => {
    const rail = railRef.current
    if (!rail) return
    rail.style.transition = ease ? 'transform 0.22s cubic-bezier(0.2,0.9,0.3,1)' : 'none'
    rail.style.transform = `translate3d(0, ${y}px, 0)`
  }

  /** Turn the reel: slide the rail up by one screen, then swap. */
  const advance = useCallback(() => {
    if (busy.current || done) return
    busy.current = true
    const rail = railRef.current
    const h = frameRef.current?.clientHeight ?? 400
    const finish = () => {
      rail?.removeEventListener('transitionend', finish)
      dyRef.current = 0
      if (rail) {
        rail.style.transition = 'none'
        rail.style.transform = 'translate3d(0, 0, 0)'
      }
      setAt((n) => {
        setNudge(NUDGES[n + 1] ?? null)
        return n + 1
      })
      busy.current = false
    }
    if (!rail) return finish()
    rail.addEventListener('transitionend', finish)
    // the transition is kicked off in this very task rather than on
    // the next frame: a background tab throttles its callbacks, and a
    // late one used to land after the reel had already turned
    rail.style.transition = 'none'
    rail.style.transform = `translate3d(0, ${dyRef.current}px, 0)`
    void rail.offsetHeight          // flush, so the next line animates
    place(-h, true)
    // and if the transition never runs at all, the reel still turns
    setTimeout(() => { if (busy.current) finish() }, 600)
    return undefined
  }, [done])

  const onDown = (e) => {
    if (busy.current || done) return
    grab.current = { y: e.clientY, at: performance.now() }
    dyRef.current = 0
    setTried(true)
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const onMove = (e) => {
    if (!grab.current || busy.current) return
    // only upwards, and the last stretch drags heavier so the end of
    // the pull has some weight to it
    let dy = Math.min(0, e.clientY - grab.current.y)
    const h = frameRef.current?.clientHeight ?? 400
    if (dy < -h) dy = -h - (dy + h) * 0.2
    dyRef.current = dy
    place(dy, false)
  }

  const onUp = (e) => {
    if (!grab.current || busy.current) return
    const ms = performance.now() - grab.current.at
    const dy = dyRef.current
    grab.current = null
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    const h = frameRef.current?.clientHeight ?? 400
    const speed = Math.abs(dy) / Math.max(1, ms)
    // either far enough, or a quick flick that was going fast enough
    if (Math.abs(dy) > h * 0.2 || (speed > 0.5 && Math.abs(dy) > 24)) advance()
    else { dyRef.current = 0; place(0, true) }
  }

  // Keys are kept as a way through for anyone who cannot drag, but
  // they are not advertised: the thumb is the point of this act.
  useEffect(() => {
    function onKey(e) {
      if (e.key !== 'ArrowDown' && e.key !== 'PageDown') return
      e.preventDefault()
      advance()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [advance])

  if (done) {
    return (
      <div className="day07r day07r--spent">
        <div className="day07r__phone day07r__phone--off">
          <p className="day07r__offtime">13:58</p>
          <p className="day07r__offline">Screen time today</p>
          <p className="day07r__offbig">6h 41m</p>
          <p className="day07r__offsmall">your real one is on your phone</p>
        </div>
        <h1 className="day07r__title">That is enough internet.</h1>
        <p className="day07r__sub">
          You woke up at nine. It is now nearly two. There is still time
          to win something.
        </p>
        <button className="day07r__btn" type="button" onClick={onDone}>
          Get on the computer
        </button>
      </div>
    )
  }

  const pane = (r, n, i) => (
    <div className="day07r__pane">
      <img className="day07r__art" src={art(n)} alt="" draggable="false" />
      <div className="day07r__overlay">
        <p className="day07r__handle">{r.handle || '@unknown'}</p>
        <p className="day07r__caption">{r.caption}</p>
        {r.tag && <p className="day07r__tag">#{r.tag}</p>}
      </div>
      <div className="day07r__side" aria-hidden="true">
        <span>&#9829;<b>{LIKES[i % LIKES.length]}</b></span>
        <span>&#9679;<b>{(i * 37 + 11) % 900}</b></span>
        <span>&#8599;<b>share</b></span>
      </div>
    </div>
  )

  return (
    <div className="day07r">
      <div className="day07r__bar">
        <span className="day07r__count">{at + 1} / {REEL_COUNT}</span>
        <div className="day07r__track" aria-hidden="true">
          <i style={{ width: `${(at / REEL_COUNT) * 100}%` }} />
        </div>
        <span className="day07r__clock">scrolling</span>
      </div>

      <div
        className="day07r__phone"
        ref={frameRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {/* two reels on one rail: the next one is really there under
            the current one, so pulling reveals it rather than blanking */}
        <div className="day07r__rail" ref={railRef}>
          {pane(reel, at + 1, at)}
          {pane(next, Math.min(at + 2, REEL_COUNT), at + 1)}
        </div>

        {!tried && (
          <span className="day07r__hand" aria-hidden="true">
            <i />
            <b>drag up</b>
          </span>
        )}
      </div>

      <p className="day07r__nudge">{nudge ?? 'drag the reel up with your thumb'}</p>
    </div>
  )
}
