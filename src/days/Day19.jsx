// 19 December — REST DAY.
//
// No exercise today. A fire, some snow, and permission to sit down.
import './Day19.css'

const FLAKES = Array.from({ length: 40 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: -((i * 1.7) % 12),
  dur: 8 + ((i * 13) % 9),
  size: 2 + (i % 4),
}))

export default function Day19() {
  return (
    <div className="day19">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="day19__flake"
          style={{ left: `${f.left}%`, animationDelay: `${f.delay}s`, animationDuration: `${f.dur}s`, width: f.size, height: f.size }}
        />
      ))}

      <div className="day19__inner">
        <p className="day19__kicker">19 December</p>
        <h1 className="day19__title">REST DAY</h1>
        <p className="day19__line">No push-ups. No squats. Nothing.</p>

        <div className="day19__fire" aria-hidden="true">
          <div className="day19__glow" />
          <div className="day19__flame day19__flame--a" />
          <div className="day19__flame day19__flame--b" />
          <div className="day19__flame day19__flame--c" />
          <div className="day19__logs" />
        </div>

        <ul className="day19__list">
          <li>Drink some water.</li>
          <li>Eat something nice.</li>
          <li>Sit down. Stay down.</li>
        </ul>
        <p className="day19__small">Your muscles grow on the days off. Back at it tomorrow.</p>
      </div>
    </div>
  )
}
