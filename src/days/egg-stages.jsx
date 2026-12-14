// How the egg looks as it grows. Each stage starts at an amount of EXP.
//
// To use your own drawing for a stage: put the picture in src/assets,
// import it here and set it as that stage's `art`, e.g.
//   import eggStage1 from '../assets/egg-stage-1.png'
//   { exp: 50, art: eggStage1 },
// A stage with art: null shows the pixel egg from day 8, a bit bigger
// each stage, so the growth still shows until the drawings are in.
import { Egg } from './day08-art.jsx'

export const EGG_STAGES = [
  { exp: 0, art: null }, // fresh from day 8
  { exp: 50, art: null }, // after day 10's pull-ups
  { exp: 100, art: null },
  { exp: 150, art: null },
  { exp: 200, art: null },
]

// The stage number (0, 1, 2...) for an amount of EXP.
export function stageFor(exp) {
  let stage = 0
  EGG_STAGES.forEach((s, i) => {
    if (exp >= s.exp) stage = i
  })
  return stage
}

// How far through the current stage, from 0 to 1 (1 at the last stage).
export function stageProgress(exp) {
  const stage = stageFor(exp)
  const next = EGG_STAGES[stage + 1]
  if (!next) return 1
  const start = EGG_STAGES[stage].exp
  return (exp - start) / (next.exp - start)
}

// EXP needed to reach the next stage, or null at the last one.
export function nextStageExp(exp) {
  return EGG_STAGES[stageFor(exp) + 1]?.exp ?? null
}

export function EggPicture({ stage }) {
  const { art } = EGG_STAGES[stage] ?? EGG_STAGES[0]
  if (art) return <img src={art} alt="Your egg" draggable={false} style={{ width: '100%', display: 'block' }} />
  // No drawing yet: the pixel egg, growing 15% per stage.
  return (
    <span style={{ display: 'block', transform: `scale(${1 + stage * 0.15})`, transformOrigin: '50% 100%' }}>
      <Egg />
    </span>
  )
}
