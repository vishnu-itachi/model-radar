import { Search, ArrowDown, ArrowUp, ChevronsUpDown, X, ArrowUpRight } from 'lucide-react'
import { brands } from './data'

export function SearchBox({ value, change }) {
  return (
    <div className="search">
      <Search />
      <input
        aria-label="Search models"
        value={value}
        placeholder="Search models..."
        onChange={(e) => change(e.target.value)}
      />
      {value && (
        <button aria-label="Clear search" onClick={() => change('')}>
          <X />
        </button>
      )}
    </div>
  )
}

export function SortColumn({ label, name, sort, onSort }) {
  const active = sort.key === name
  const Icon = active ? (sort.asc ? ArrowUp : ArrowDown) : ChevronsUpDown
  return (
    <th scope="col" aria-sort={active ? (sort.asc ? 'ascending' : 'descending') : undefined}>
      <button onClick={() => onSort({ key: name, asc: active ? !sort.asc : false })}>
        {label}
        <Icon />
      </button>
    </th>
  )
}

export function Identity({ model }) {
  const [logo, company] = brands[model.model.match(/^[a-z]+/i)?.[0].toLowerCase()] || []
  return (
    <a className="identity" href={model.source_url} title="View the benchmark source">
      {logo && (
        <img
          width="29"
          height="29"
          className={logo.endsWith('-color') ? '' : 'mono'}
          src={'./icons/' + logo + '.svg'}
          alt=""
        />
      )}
      <div>
        {model.model}
        <ArrowUpRight size={14} />
        <small>{model.detail || company}</small>
      </div>
    </a>
  )
}

export function Notes() {
  return (
    <p className="note">
      Results from <a href="https://artificialanalysis.ai/">Artificial Analysis</a> include paid
      configurations. Free routes may perform differently.
    </p>
  )
}

export function MobileSort({ columns, sort, onSort }) {
  return (
    <div className="mobile sort">
      <label>
        Sort by
        <select value={sort.key} onChange={(e) => onSort({ key: e.target.value, asc: false })}>
          {Object.entries(columns).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <button className="btn" aria-label="Reverse order" onClick={() => onSort({ ...sort, asc: !sort.asc })}>
        {sort.asc ? <ArrowUp /> : <ArrowDown />}
      </button>
    </div>
  )
}
