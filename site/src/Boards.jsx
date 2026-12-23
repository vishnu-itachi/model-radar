import { useState } from 'react'
import {
  Terminal,
  Archive,
  CodeXml,
  Workflow,
  Brain,
  Eye,
  Feather,
  Activity,
  ExternalLink,
} from 'lucide-react'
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
const icons = {
  terminal: Terminal,
  swe: CodeXml,
  bfcl: Workflow,
  livebench: Brain,
  mmmu: Eye,
  arena: Feather,
  aa: Activity,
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
  aa: 'Choose a capability to rank by. Output speed uses the Performance v3 mean in tokens per second.',
}

function BoardPage({ data, compare = false }) {
  const params = new URLSearchParams(location.search)
  const daily = data.daily
  const options = Object.keys(daily?.boards || {}).sort((a, b) => Number(b === 'aa') - Number(a === 'aa'))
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
        {options.map((id) => {
          const Icon = icons[id] || Activity
          return (
            <button key={id} aria-pressed={id === key} onClick={() => change(id)}>
              <Icon />
              {sources[id]}
            </button>
          )
        })}
        <button aria-pressed={key === 'archive'} onClick={() => change('archive')}>
          <Archive />
          Archive
        </button>
      </div>
      <div className="board-options">
        {feed ? (
          <a className="board-title" href={feed.url} target="_blank" rel="noreferrer">
            {feed.title}
            <ExternalLink />
          </a>
        ) : (
          <h2>{key === 'archive' ? 'Archived blend' : 'Source unavailable'}</h2>
        )}
        {feed && (
          <span>
            {daily.status[key] === 'Updated' ? 'Checked' : 'Using results from'} {date(feed.checked)}
          </span>
        )}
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
