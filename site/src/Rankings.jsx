import { useState } from 'react'
import {
  CodeXml,
  Brain,
  BriefcaseBusiness,
  Workflow,
  Plus,
  Check,
  Columns2,
  SlidersHorizontal,
  X,
  Info,
} from 'lucide-react'
import {
  choices,
  domains,
  metrics as archived,
  boardMetrics,
  measured,
  scoreText,
  showBar,
  ranked,
  withCoding,
  comparisonUrl,
} from './data'
import { MobileSort, SearchBox, SortColumn, Identity, Notes } from './Controls'

const icons = { coding: CodeXml, intelligence: Brain, knowledge: BriefcaseBusiness, automation: Workflow }
const descriptions = {
  intelligence:
    'Artificial Analysis Intelligence Index v5 combines several tasks. Higher values indicate better overall performance.',
  knowledge:
    'Briefcase Elo ranks professional work by relative rating. A difference in Elo is not a percentage.',
  automation:
    'AutomationBench measures success on business workflows. Models without a reported result are excluded.',
}

export default function Rankings({ data, feed, boardKey }) {
  const metrics = feed ? boardMetrics(feed) : archived
  const keys = Object.keys(metrics)
  const scoring = keys.filter((key) => feed?.metrics[key][1] !== 'count')
  const [metric, setMetric] = useState(scoring[0])
  const format = (key, value) => scoreText(feed, key, value)
  const [domain, setDomain] = useState('coding')
  const [sort, setSort] = useState({ key: keys[0], asc: false })
  const [query, setQuery] = useState(new URLSearchParams(location.search).get('q') || '')
  const [weight, setWeight] = useState(60)
  const [edit, setEdit] = useState(false)
  const [selected, setSelected] = useState([])
  const [main, ...others] = feed ? [metric, ...keys.filter((k) => k !== metric).slice(0, 2)] : domains[domain]
  const models = feed ? measured(feed) : data.benchmarks.map((m) => withCoding(m, weight))
  const eligible = models.filter((m) => m[main] != null)
  const rows = ranked(eligible, sort.key, sort.asc)
  const missing = eligible.filter((m) => m[sort.key] == null)
  const matches = rows
    .concat(missing)
    .filter((m) => m.model.toLowerCase().includes(query.trim().toLowerCase()))
  const max = Math.max(...eligible.map((m) => m[main]))
  const toggle = (name) =>
    setSelected(selected.includes(name) ? selected.filter((n) => n !== name) : [...selected, name])
  return (
    <>
      {!feed && (
        <div className="tabs" role="group" aria-label="Ranking domain">
          {Object.entries(choices).map(([key, label]) => {
            const Icon = icons[key]
            return (
              <button
                key={key}
                aria-pressed={domain === key}
                onClick={() => {
                  setDomain(key)
                  setSort({ key: domains[key][0], asc: false })
                  setEdit(false)
                }}
              >
                <Icon />
                {label}
              </button>
            )
          })}
        </div>
      )}
      <div className="toolbar">
        {feed && scoring.length > 1 && (
          <select
            aria-label="Rank by"
            value={metric}
            onChange={(e) => {
              setMetric(e.target.value)
              setSort({ key: e.target.value, asc: false })
            }}
          >
            {scoring.map((k) => (
              <option key={k} value={k}>
                {metrics[k]}
              </option>
            ))}
          </select>
        )}
        <SearchBox value={query} change={setQuery} />
        <span className="count" role="status">
          {matches.length} {matches.length === 1 ? 'result' : 'results'}
        </span>
        {!feed && domain === 'coding' && (
          <button className="btn" aria-expanded={edit} onClick={() => setEdit(!edit)}>
            <SlidersHorizontal />
            Weights{weight !== 60 ? ' ' + weight + '/' + (100 - weight) : ''}
          </button>
        )}
        <a className="btn primary" href={comparisonUrl(selected, weight, boardKey)}>
          <Columns2 />
          Compare{selected.length ? ' (' + selected.length + ')' : ''}
        </a>
      </div>
      {edit && (
        <div className="weights">
          <label htmlFor="weight">FrontierCode {weight}%</label>
          <input
            id="weight"
            type="range"
            min="0"
            max="100"
            step="5"
            value={weight}
            onChange={(e) => {
              setWeight(+e.target.value)
              setSort({ key: 'coding', asc: false })
            }}
          />
          <span>Terminal-Bench {100 - weight}%</span>
          <button onClick={() => setWeight(60)}>Reset</button>
        </div>
      )}
      {selected.length > 0 && (
        <div className="selection">
          {selected.map((name) => (
            <button key={name} onClick={() => toggle(name)}>
              {name}
              <X />
            </button>
          ))}
          <span>{selected.length === 1 ? 'Select another model or open Compare.' : 'Ready to compare.'}</span>
        </div>
      )}
      <MobileSort
        columns={Object.fromEntries(
          [main, ...others].filter((k) => scoring.includes(k)).map((key) => [key, metrics[key]]),
        )}
        sort={sort}
        onSort={setSort}
      />
      <div className="sheet" tabIndex={0} role="region" aria-label="Ranked models">
        <table className="ranking daily-table">
          <thead>
            <tr>
              <th scope="col">Rank</th>
              <th scope="col">Model</th>
              {[main, ...others].map((key) =>
                !scoring.includes(key) ? (
                  <th scope="col" key={key}>
                    {metrics[key]}
                  </th>
                ) : (
                  <SortColumn key={key} name={key} label={metrics[key]} sort={sort} onSort={setSort} />
                ),
              )}
              <th scope="col">
                <span className="sr">Select to compare</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {matches.map((m) => {
              const checked = selected.includes(m.model)
              return (
                <tr key={m.model} className={checked ? 'chosen' : ''}>
                  <td className="rank">{m.rank ?? '—'}</td>
                  <th scope="row">
                    <Identity model={m} />
                  </th>
                  <td data-label={metrics[main]}>
                    <div className="score">
                      <b>{format(main, m[main])}</b>
                      {showBar(feed, main) && (
                        <div className="meter">
                          <i style={{ width: (max ? (100 * m[main]) / max : 0) + '%' }} />
                        </div>
                      )}
                    </div>
                  </td>
                  {others.map((key) => (
                    <td key={key} data-label={metrics[key]}>
                      {format(key, m[key])}
                    </td>
                  ))}
                  <td>
                    <button
                      className="add"
                      disabled={!checked && selected.length === 2}
                      aria-label={'Compare ' + m.model}
                      title={checked ? 'Remove from comparison' : 'Add to comparison'}
                      aria-pressed={checked}
                      onClick={() => toggle(m.model)}
                    >
                      {checked ? <Check /> : <Plus />}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!matches.length && (
          <div className="empty">
            No matching results. {query && <button onClick={() => setQuery('')}>Clear search</button>}
          </div>
        )}
      </div>
      {!feed && (
        <>
          <p className="explain">
            <Info />
            {domain === 'coding'
              ? `Coding score uses ${weight}% FrontierCode-AA 2.0 and ${100 - weight}% Terminal-Bench 4.0. Bars are relative to the highest score.`
              : descriptions[domain]}
          </p>
          <Notes />
        </>
      )}
    </>
  )
}
