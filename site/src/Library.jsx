import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { MobileSort, SearchBox, SortColumn } from './Controls'
import { ModalityFilter, ModelModalities, matchesModality } from './Modalities'

const labels = {
  opencode_free: 'OpenCode',
  openrouter_free: 'OpenRouter',
  provider_free: 'Provider tier',
  plan_bundled: 'Paid plan',
}
export function CopyID({ id }) {
  const [message, setMessage] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(id)
      setMessage('Copied')
      setTimeout(() => setMessage(''), 1800)
    } catch {
      window.prompt('Copy model ID', id)
    }
  }
  return (
    <button className="btn" aria-label={'Copy ID ' + id} onClick={copy}>
      {message ? <Check /> : <Copy />}
      {message || 'Copy ID'}
    </button>
  )
}

export default function LibraryPage({ data }) {
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('')
  const [source, setSource] = useState('')
  const [tools, setTools] = useState('')
  const [modality, setModality] = useState('')
  const [sort, setSort] = useState({ key: 'score', asc: false })
  const groupKey = 'free_class'
  const cols = {
    name: 'Model',
    score: 'Catalog score',
    free_class: 'Access',
    context: 'Context',
    tool_call: 'Tools',
    source: 'Source',
  }
  const rows = data.models
    .filter(
      (m) =>
        (!group || m[groupKey] === group) &&
        (!source || m.source === source) &&
        (!tools || (m.tool_call === true) === (tools === 'yes')) &&
        matchesModality(m, modality) &&
        ((m.name || '') + ' ' + m.id).toLowerCase().includes(q.trim().toLowerCase()),
    )
    .sort((a, b) => {
      const x = a[sort.key],
        y = b[sort.key]
      if (x == null || y == null) return Number(x == null) - Number(y == null)
      return (sort.asc ? 1 : -1) * (typeof x === 'string' ? x.localeCompare(y) : x - y)
    })
  return (
    <>
      <div id="models" className="toolbar">
        <SearchBox value={q} change={setQ} />
        <select aria-label="Access" value={group} onChange={(e) => setGroup(e.target.value)}>
          <option value="">All access types</option>
          {[...new Set(data.models.map((m) => m[groupKey]))].map((k) => (
            <option key={k} value={k}>
              {labels[k]}
            </option>
          ))}
        </select>

        <select aria-label="Source" value={source} onChange={(e) => setSource(e.target.value)}>
          <option value="">All sources</option>
          {Object.keys(data.source_counts).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select aria-label="Tools" value={tools} onChange={(e) => setTools(e.target.value)}>
          <option value="">Any tool support</option>
          <option value="yes">Tool calls</option>
          <option value="no">No confirmed tools</option>
        </select>
        <ModalityFilter models={data.models} value={modality} onChange={setModality} />
        <span role="status">{rows.length} results</span>
      </div>
      {Date.now() - Date.parse(data.checked_at) > 172800000 && (
        <p className="warning">This catalog is over two days old. Check access with the provider.</p>
      )}
      <p className="note">
        Catalog score includes access and context. A name match does not verify route performance.
      </p>
      <MobileSort columns={cols} sort={sort} onSort={setSort} />
      <div className="sheet" tabIndex={0} role="region" aria-label="Model listings">
        <table className="library">
          <thead>
            <tr>
              {Object.entries(cols).map(([key, label]) => (
                <SortColumn key={key} name={key} label={label} sort={sort} onSort={setSort} />
              ))}
              <th scope="col">ID</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <th scope="row">
                  {m.name || m.id}
                  <code>{m.id}</code>
                  <ModelModalities modalities={m.modalities} />
                  {m.references?.map((key) => (
                    <a key={key} href={'./?board=' + key + '&q=' + encodeURIComponent(m.name)}>
                      Name match · {key}
                    </a>
                  ))}
                  {m.aa_match && <a href={m.aa_match.source_url}>Reference for {m.aa_match.model}</a>}
                </th>
                <td data-label="Catalog score">{m.score.toFixed(1)}</td>
                <td data-label="Access">{labels[m[groupKey]]}</td>
                <td data-label="Tokens">{m.context?.toLocaleString('en-US') || '—'}</td>
                <td data-label="Tools">{m.tool_call == null ? 'Unknown' : m.tool_call ? 'Yes' : 'No'}</td>
                <td data-label="Source">{m.source}</td>
                <td>
                  <CopyID id={m.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && (
        <p className="empty">
          No matches.{' '}
          <button
            onClick={() => {
              setGroup('')
              setQ('')
              setTools('')
              setSource('')
              setModality('')
            }}
          >
            Clear filters
          </button>
        </p>
      )}
    </>
  )
}
