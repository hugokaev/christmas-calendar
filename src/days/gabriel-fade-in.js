// Gabriel's days fade in from black when they open.
//
// Call useFadeIn() as the first line of a day's component. It lays a black
// screen over the whole page and fades it away, then removes it. It lives
// on <body>, outside the day, so it needs no CSS or markup in the day.
//
// The lowercase file name keeps it out of the calendar (only Day01.jsx …
// Day25.jsx become pages).
import { useEffect } from 'react'

const FADE_MS = 1000

export function useFadeIn() {
  useEffect(() => {
    const veil = document.createElement('div')
    Object.assign(veil.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '2000',
      background: '#000',
      pointerEvents: 'none',
    })
    document.body.appendChild(veil)

    const fade = veil.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: FADE_MS,
      delay: 150,
      easing: 'ease-out',
      fill: 'forwards',
    })
    fade.finished.then(() => veil.remove(), () => {})

    return () => {
      fade.cancel()
      veil.remove()
    }
  }, [])
}
