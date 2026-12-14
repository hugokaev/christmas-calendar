// The egg from day 8. Only shows up once you've earned it on this device.
// It grows with the EXP later days give (see src/days/egg-stages.jsx).
import { useState } from 'react'
import { getEggExp, hasEgg } from '../../days/day08-egg.js'
import { EggPicture, nextStageExp, stageFor, stageProgress } from '../../days/egg-stages.jsx'
import './gabriel-egg.css'

export default function GabrielEgg() {
  const [open, setOpen] = useState(false)

  if (!hasEgg()) return null

  const exp = getEggExp()
  const stage = stageFor(exp)
  const next = nextStageExp(exp)

  return (
    <div className="gegg">
      <button
        type="button"
        className="gegg__button"
        onClick={() => setOpen(true)}
        aria-label="Your egg"
      >
        <span className="gegg__egg gegg__egg--small" aria-hidden="true"><EggPicture stage={stage} /></span>
      </button>

      {open && (
        <div className="gegg__backdrop" onClick={() => setOpen(false)}>
          <div className="gegg__panel" onClick={(e) => e.stopPropagation()}>
            <span className="gegg__egg gegg__egg--big" aria-hidden="true"><EggPicture stage={stage} /></span>
            <p className="gegg__title">Your egg</p>
            <p className="gegg__text">It is warm. It hums sometimes. Keep it away from the green jar.</p>
            <div className="gegg__bar" aria-label={`${exp} EXP`}>
              <span className="gegg__fill" style={{ width: `${stageProgress(exp) * 100}%` }} />
            </div>
            <p className="gegg__exp">{next ? `${exp} / ${next} EXP` : `${exp} EXP`}</p>
            <button type="button" className="gegg__close" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
