import { useState } from 'react'
import { ArrowUpRight, ChevronDown, BookOpen, KeyRound, Download, ExternalLink } from 'lucide-react'
import { SearchBox } from './Controls'
import { CopyID } from './Library'
import { ModalityFilter, ModelModalities, matchesModality } from './Modalities'
import Setup from './Setup'
import { date, brands } from './data'

const provider = { opencode: 'OpenCode', openrouter: 'OpenRouter' }
function Score({ entry }) {
  const { unit, domain, value, upper } = entry
  return (
    <span className="score-tag">
      {domain}{' '}
      <b>
        {value.toLocaleString('en-US', { maximumFractionDigits: 2 })}
        {upper > value ? '–' + upper.toLocaleString('en-US', { maximumFractionDigits: 2 }) : ''}
        {unit === '%' ? '%' : unit === 'tokens/s' ? ' t/s' : ''}
      </b>
    </span>
  )
}

function Route({ model: m, domain }) {
  const [expanded, setExpanded] = useState(false)
  const results = m.scores.filter((r) => !domain || r.source + '/' + r.field === domain)
  const logo = brands[m.display.match(/^[a-z]+/i)?.[0].toLowerCase()]?.[0] || m.route
  const access = m.route === 'openrouter' ? 'Get model' : 'Open console'
  return (
    <article className="route-row">
      <div className="route-info">
        <div className="identity">
          <img
            src={'./icons/' + logo + '.svg'}
            width="28"
            height="28"
            className={logo.endsWith('color') ? '' : 'mono'}
            alt=""
          />
          <div>
            <strong>{m.display}</strong>
            <small>
              {provider[m.route]} ·{' '}
              {m.context ? m.context.toLocaleString('en-US') + ' tokens' : 'Context unknown'}
            </small>
            <ModelModalities modalities={m.modalities} />
          </div>
        </div>
        <div className="score-tags">
          {results.length ? (
            results.slice(0, 3).map((s) => <Score key={s.source + s.field} entry={s} />)
          ) : (
            <span className="unscored">
              {m.scores.length ? 'No score in this domain' : 'No matched benchmark'}
            </span>
          )}
          {results.length > 3 && (
            <button onClick={() => setExpanded(true)}>+{results.length - 3} more</button>
          )}
        </div>
        <div className="route-actions">
          <CopyID id={m.id} />
          <a className="btn primary" href={m.access} target="_blank" rel="noreferrer">
            {access}
            <ArrowUpRight />
          </a>
          <button
            className="add"
            aria-label={'Details for ' + m.display + ' on ' + provider[m.route]}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            <ChevronDown />
          </button>
        </div>
      </div>
      {expanded && (
        <div className="route-more">
          <code>{m.id}</code>
          <span>
            {m.route === 'openrouter' ? 'Listed' : 'Released'} {date(m.date)}
          </span>
          {m.scores.length > 0 ? (
            <>
              <h3>Tested configurations</h3>
              {m.scores.map((s) => (
                <div className="evidence" key={s.source + s.field}>
                  <Score entry={s} />
                  <span>
                    {s.runs.length === 1
                      ? s.tested
                      : s.runs.map(([value, name]) => (
                          <span key={name} className="run">
                            {name} <b>{value}</b>
                          </span>
                        ))}
                  </span>
                  <a href={s.url} target="_blank" rel="noreferrer">
                    {s.title} <ExternalLink size={14} />
                  </a>
                  <small>Checked {date(s.checked)}</small>
                </div>
              ))}
            </>
          ) : (
            <p>No published results match this model version. You can still try the listed route.</p>
          )}
        </div>
      )}
    </article>
  )
}

export default function Free({ data }) {
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('')
  const [domain, setDomain] = useState('')
  const [modality, setModality] = useState('')
  const [sort, setSort] = useState('coverage')
  const options = new Map()
  const all = data.models.map((m) => ({ ...m, scores: m.scores || [], display: m.display || m.name }))
  for (const m of all)
    for (const s of m.scores) options.set(s.source + '/' + s.field, s.domain + ' · ' + s.title)
  const score = (m) => m.scores.find((s) => s.source + '/' + s.field === domain)?.value
  const rows = all.filter(
    (m) =>
      (!group || group === m.route) &&
      matchesModality(m, modality) &&
      [m.name, m.display, m.id].join(' ').toLowerCase().includes(q.trim().toLowerCase()),
  )
  rows.sort((a, b) => {
    if (domain && score(a) !== score(b)) return (score(b) ?? -Infinity) - (score(a) ?? -Infinity)
    if (sort === 'coverage' && a.scores.length !== b.scores.length) return b.scores.length - a.scores.length
    if (sort === 'context') return (b.context || 0) - (a.context || 0)
    return (b.date || '').localeCompare(a.date || '')
  })
  const count = rows.filter((m) => (domain ? score(m) != null : m.scores.length)).length
  return (
    <>
      <div className="quick-links">
        <a href="https://opencode.ai/download">
          <Download />
          Install OpenCode
        </a>
        <a href="https://opencode.ai/console/signup">
          <KeyRound />
          OpenCode account
        </a>
        <a href="https://openrouter.ai/settings/keys">
          <KeyRound />
          OpenRouter keys
        </a>
        <a href="#setup">
          <BookOpen />
          Setup guide
        </a>
      </div>
      <section id="models" className="route-list">
        <div className="toolbar">
          <SearchBox value={q} change={setQ} />
          <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Provider">
            <option value="">All providers</option>
            {Object.entries(provider).map(([v, k]) => (
              <option key={v} value={v}>
                {k}
              </option>
            ))}
          </select>
          <ModalityFilter models={all} value={modality} onChange={setModality} />
          <select aria-label="Score domain" value={domain} onChange={(e) => setDomain(e.target.value)}>
            <option value="">All domains</option>
            {[...options]
              .sort((a, b) => a[1].localeCompare(b[1]))
              .map(([v, k]) => (
                <option key={v} value={v}>
                  {k}
                </option>
              ))}
          </select>
          {!domain && (
            <select aria-label="Sort routes" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="coverage">Most benchmarks</option>
              <option value="date">Newest first</option>
              <option value="context">Largest context</option>
            </select>
          )}
        </div>
        <div className="coverage" role="status">
          <b>
            {count} of {rows.length} routes with {domain ? 'this score' : 'scores'}
          </b>
          <span>
            {domain && 'Ranked by the low end of each range. '}Ranges show different test settings. Free
            routes may differ. Expand for sources.
          </span>
        </div>
        {data.checked_at && Date.now() - Date.parse(data.checked_at) > 172800000 && (
          <p className="warning">Catalog older than two days. Confirm availability with the provider.</p>
        )}
        {rows.map((m) => (
          <Route key={m.id} model={m} domain={domain} />
        ))}
        {!rows.length && (
          <div className="empty">
            {data.checked_at ? (
              <button
                onClick={() => {
                  setQ('')
                  setGroup('')
                  setModality('')
                }}
              >
                No matches. Clear filters
              </button>
            ) : (
              <a href="./catalog.html">No current free model scan. Browse the catalog</a>
            )}
          </div>
        )}
        {all.some((m) => m.scores.some((s) => s.source === 'aa')) && (
          <p className="note">
            Data from <a href="https://artificialanalysis.ai/">Artificial Analysis</a> for Intelligence,
            capability indexes and output speed.
          </p>
        )}
      </section>
      <Setup />
    </>
  )
}
