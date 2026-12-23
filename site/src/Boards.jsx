import { useState } from 'react'
import { RefreshCw, Archive } from 'lucide-react'
import Rankings from './Rankings'
import Compare from './Compare'
import { date } from './data'

const sources = {
  terminal: 'Terminal tasks',
  swe: 'Repository repair',
  bfcl: 'Tool calling',
  livebench: 'Reasoning and math',
  mmmu: 'Visual reasoning',
  arena: 'Creative writing',
  aa: 'Artificial Analysis',
}
const descriptions = {
  terminal: 'Agent and reasoning settings are part of each result. Resolution measures completed tasks.',
  swe: 'Full split. Results include the agent and reasoning setting used for each run.',
  bfcl: 'Overall accuracy includes tool selection and argument generation. FC and prompted modes are separate.',
  livebench:
    'Each category uses an equal-weight mean of its published task scores. A missing task excludes that category.',
  mmmu: 'Overall accuracy uses the MMMU-Pro test. Only model entries with published scores are included.',
  arena:
    'Creative writing ratings from Arena’s leaderboard dataset, filtered by category. Ratings measure preference. Vote counts show sample size.',
  aa: 'Artificial Analysis API results. Only metrics returned by the configured tier are available.',
}

function BoardPage({ data, compare = false }) {
  const params = new URLSearchParams(location.search)
  const daily = data.daily
  const options = Object.keys(daily?.boards || {})
  const requested = params.get('board')
  const legacy = compare && params.has('model') && !requested
  const initial = legacy || requested === 'archive' ? 'archive' : requested || options[0] || 'archive'
  const [key, setKey] = useState(initial)
  const feed = options.includes(key) ? daily.boards[key] : null
  const change = (value) => {
    history.replaceState(null, '', '?board=' + value)
    setKey(value)
  }
  const View = compare ? Compare : Rankings
  return (
    <>
      <div className="feeds">
        <button
          aria-pressed={key !== 'archive'}
          onClick={() => change(options[0])}
          disabled={!options.length}
        >
          <RefreshCw />
          Daily rankings
        </button>
        <button aria-pressed={key === 'archive'} onClick={() => change('archive')}>
          <Archive />
          Archived blend
        </button>
        {daily && (
          <details>
            <summary>Source status</summary>
            {Object.entries(daily.status).map(([id, status]) => (
              <p key={id}>
                {sources[id]} · {status} {daily.boards[id] && ' (' + daily.boards[id].rows.length + ')'}
              </p>
            ))}
            <p>
              AA-LCR and GDPval-AA require API access with individual scores. OpenAI retired its hosted GDPval
              leaderboard.
            </p>
          </details>
        )}
      </div>
      {key === 'archive' ? (
        <p className="note">
          Artificial Analysis snapshot from {date(data.aa_as_of)}. These weights and results are separate from
          the daily boards.
        </p>
      ) : (
        <>
          <div className="board-options">
            <select aria-label="Leaderboard" value={key} onChange={(e) => change(e.target.value)}>
              {!feed && <option value={key}>Source unavailable</option>}
              {options.map((id) => (
                <option key={id} value={id}>
                  {sources[id]} · {daily.boards[id].title}
                </option>
              ))}
            </select>
            {feed && <a href={feed.url}>Source</a>}
            {feed && (
              <span className={daily.status[key] !== 'Updated' ? 'warning' : ''}>
                {daily.status[key] === 'Updated' ? 'Checked' : 'Using results from'} {date(feed.checked)}
              </span>
            )}
          </div>
          {feed && (
            <p className="note">
              {descriptions[key]}{' '}
              {key === 'arena' && <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>}
            </p>
          )}
        </>
      )}
      {feed || key === 'archive' ? (
        <View key={key} data={data} feed={feed} boardKey={key} />
      ) : (
        <p>This source has no available results. Choose another leaderboard.</p>
      )}
    </>
  )
}

export const Boards = ({ data }) => <BoardPage data={data} />
export const BoardCompare = ({ data }) => <BoardPage data={data} compare />
