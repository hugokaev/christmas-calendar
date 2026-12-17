// 17 December — AS MANY AS YOU WANT.
//
// Do as many push-ups as you want, type how many, press the button.
// The number is sealed, and a later day may come back for it.
//
// It is meant to look like it was made in ten minutes in 2003. Please
// do not fix it.
//
// The sealed number lives in day17-tally.js (sealedPushups()).
import { useEffect, useState } from 'react'
import { loadTally, saveTally } from './day17-tally.js'
import './Day17.css'

export default function Day17() {
  const [t, setT] = useState(loadTally)
  const [typed, setTyped] = useState('')
  const [oops, setOops] = useState('')

  useEffect(() => saveTally(t), [t])

  const submit = (e) => {
    e.preventDefault()
    const n = Number(typed)
    if (typed.trim() === '' || !Number.isInteger(n) || n < 0) {
      setOops('thats not a number???')
      return
    }
    if (n > 10000) {
      setOops('no you didnt')
      return
    }
    setT({ count: n, sealed: true, at: new Date().toISOString() })
  }

  return (
    <div className="day17">
      <marquee className="day17__marquee" scrollamount="9">
        *** WELCOME TO DAY 17 *** PUSH UPS *** best viewed in internet explorer 6 *** do not refresh *** ***
      </marquee>

      <center>
        <h1 className="day17__title">DO AS MANY PUSH UPS AS YOU WANT!!!!!!</h1>
        <p className="day17__fine">
          (<i>might have future consequences</i>)
        </p>

        <img className="day17__construction" alt="UNDER CONSTRUCTION" src={CONE} />
        <span className="day17__uc">UNDER CONSTRUCTION</span>

        <hr />

        {!t.sealed ? (
          <form className="day17__form" onSubmit={submit}>
            <table border="1" cellPadding="6">
              <tbody>
                <tr>
                  <td>
                    <font face="Times New Roman">how many did u do:</font>
                  </td>
                  <td>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={typed}
                      onChange={(e) => {
                        setTyped(e.target.value)
                        setOops('')
                      }}
                      autoFocus
                    />
                  </td>
                </tr>
                <tr>
                  <td colSpan="2" align="right">
                    <input type="submit" value="Submit Query" />
                  </td>
                </tr>
              </tbody>
            </table>
            {oops && <p className="day17__oops">{oops}</p>}
            <p className="day17__warn">
              <blink>WARNING:</blink> u cant change it after
            </p>
          </form>
        ) : (
          <div className="day17__sealed">
            <p>
              <b>THANK YOU FOR YOUR SUBMISSION</b>
            </p>
            <p>
              u did: <span className="day17__n">{t.count}</span> push ups
            </p>
            <p className="day17__small">
              {t.count === 0 ? 'zero. ok. this has been remembered.' : 'this has been saved. u will find out what its for.'}
            </p>
          </div>
        )}

        <hr />
        <p className="day17__counter">
          visitors: <span>000017</span>
        </p>
        <p className="day17__footer">
          made by hugo &copy; 2026 &middot; <a href="#/">back</a> &middot; sign my guestbook
        </p>
      </center>
    </div>
  )
}

// a little traffic cone, drawn in the worst way possible
const CONE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="44" shape-rendering="crispEdges"><polygon points="20,2 34,38 6,38" fill="#ff7a00" stroke="black"/><rect x="12" y="16" width="16" height="5" fill="white"/><rect x="9" y="27" width="22" height="5" fill="white"/><rect x="2" y="38" width="36" height="5" fill="#ff7a00" stroke="black"/></svg>',
  )
