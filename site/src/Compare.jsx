import { useState } from 'react'
import { RotateCcw, Link2 } from 'lucide-react'
import {
  metrics as archived,
  withCoding,
  boardMetrics,
  measured,
  scoreText,
  showBar,
  comparisonUrl,
} from './data'
import { Identity, Notes } from './Controls'

export default function Compare({ data, feed, boardKey }) {
  const metrics = feed ? boardMetrics(feed) : archived
  const params = new URLSearchParams(location.search)
  const weight = Number(params.get('weight') ?? 60)
  const valid = Number.isInteger(weight) && weight >= 0 && weight <= 100 ? weight : 60
  const models = feed
    ? measured(feed).sort(
        (a, b) => (b[Object.keys(metrics)[0]] ?? -Infinity) - (a[Object.keys(metrics)[0]] ?? -Infinity),
      )
    : data.benchmarks.map((m) => withCoding(m, valid)).sort((a, b) => b.coding - a.coding)
  const names = [...new Set([...params.getAll('model'), ...models.map((m) => m.model)])]
    .filter((n) => models.some((m) => m.model === n))
    .slice(0, 2)
  const [chosen, setChosen] = useState(names)
  const [copied, setCopied] = useState(false)
  if (models.length < 2) return <p>Two tested configurations are needed to compare results.</p>
  const pair = chosen.map((n) => models.find((m) => m.model === n))
  const lost = params.getAll('model').some((name) => !models.some((m) => m.model === name))
  const update = (next) => {
    setChosen(next)
    history.replaceState(null, '', comparisonUrl(next, valid, boardKey))
    setCopied(false)
  }
  async function share() {
    try {
      await navigator.clipboard.writeText(new URL(comparisonUrl(chosen, valid, boardKey), location.href).href)
      setCopied(true)
    } catch {
      window.prompt('Copy this link', new URL(comparisonUrl(chosen, valid, boardKey), location.href).href)
    }
  }
  return (
    <>
      {lost && (
        <p role="alert">A previously linked model is no longer listed. Showing available models instead.</p>
      )}
      <div className="toolbar">
        <h2>Head to head</h2>
        <button className="btn" onClick={() => update(models.slice(0, 2).map((m) => m.model))}>
          <RotateCcw />
          Reset
        </button>
        <button className="btn primary" onClick={share}>
          <Link2 />
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
      <div className="pair">
        {pair.map((m, i) => (
          <div key={i}>
            <Identity model={m} />
            <select
              aria-label={'Model ' + (i + 1)}
              value={m.model}
              onChange={(e) => update(chosen.map((v, j) => (i === j ? e.target.value : v)))}
            >
              {models.map((row) => (
                <option key={row.model} disabled={row.model === chosen[1 - i]}>
                  {row.model}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      <div className="duel">
        {Object.entries(metrics).map(([key, label]) => {
          const max = Math.max(...models.map((m) => m[key]))
          return (
            <div key={key}>
              <strong>{label}</strong>
              {pair.map((m) => (
                <div key={m.model}>
                  <b>{scoreText(feed, key, m[key])}</b>
                  {showBar(feed, key) && m[key] != null && max > 0 && (
                    <div className="meter">
                      <i style={{ width: (100 * m[key]) / max + '%' }} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        })}
      </div>
      {!feed && (
        <>
          <p className="note">
            Coding uses {valid}% FrontierCode and {100 - valid}% Terminal-Bench. Bars scale to the highest
            result in this snapshot. A dash means no reported score.
          </p>
          <Notes />
        </>
      )}
    </>
  )
}
