// The task card: what to do, how many, and one button that says you
// did it. No counting, no holding, no tapping once per push-up.
//
// Lowercase filename, so index.js does not read it as a day.

export default function Task({ kicker, name, count, brief, button = 'I DID IT', onDone }) {
  return (
    <div className="day09__overlay">
      <div className="day09__card">
        <p className="day09__kicker">{kicker}</p>
        <p className="day09__big">{count}</p>
        <h3 className="day09__name">{name}</h3>
        <p className="day09__brief">{brief}</p>
        <button type="button" className="day09__go" onClick={onDone}>{button}</button>
        <p className="day09__honest">on your honour, obviously</p>
      </div>
    </div>
  )
}
