import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ChartNoAxesColumn,
  Columns2,
  Boxes,
  Library,
  BookOpen,
  Cable,
  ArrowUpRight,
  CalendarDays,
  Sun,
  Moon,
  Menu,
  X,
  CircleHelp,
  ExternalLink,
} from 'lucide-react'
import '@fontsource-variable/dm-sans/index.css'
import '@fontsource-variable/space-grotesk/index.css'
import './style.css'
import { date } from './data'
import Scope from './Scope'
import Free from './Free'
import { Boards as Rankings, BoardCompare as Compare } from './Boards'

import LibraryPage from './Library'
import Providers from './Providers'
import Methodology from './Methodology'

const root = document.getElementById('root')
const page = root.dataset.page
const repo = 'https://github.com/vishnu-itachi/model-radar'
const pages = {
  index: [
    ChartNoAxesColumn,
    'Rankings',
    'Model rankings',
    'Compare AI models by task and benchmark.',
    Rankings,
  ],
  compare: [
    Columns2,
    'Compare',
    'Compare models',
    'See where two models differ across the same tests.',
    Compare,
  ],
  free: [
    Boxes,
    'Free models',
    'Free models for T3 Code',
    'Explore domain scores and get started with OpenCode or OpenRouter.',
    Free,
  ],
  catalog: [
    Library,
    'Full catalog',
    'Full catalog',
    'Explore zero-price listings, including paid plan allowances.',
    LibraryPage,
  ],
  providers: [
    Cable,
    'Provider guide',
    'Provider guide',
    'Connect coding agents, model APIs and local tools to T3 Code.',
    Providers,
  ],
  methodology: [
    BookOpen,
    'Methodology',
    'Methodology',
    'What the rankings measure and how to read the results.',
    Methodology,
  ],
}
const [, , title, subtitle, Content] = pages[page]
const benchmark = ['index', 'compare', 'methodology'].includes(page)

function Navigation() {
  const [open, setOpen] = useState(false)
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])
  return (
    <div
      className="navigation wrap"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false)
      }}
    >
      <a className="brand" href="./">
        <img src="./icons/radar.svg" width="36" height="36" alt="" />
        Model Radar
      </a>
      <button
        className="mobile"
        aria-expanded={open}
        aria-controls="nav"
        aria-label="Navigation"
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav id="nav" className={open ? 'open' : ''} aria-label="Main">
        {Object.entries(pages).map(([key, [Icon, label]]) => (
          <a
            key={key}
            href={key === 'index' ? './' : './' + key + '.html'}
            aria-current={page === key ? 'page' : undefined}
          >
            <Icon />
            {label}
          </a>
        ))}
        <div className="bottom">
          <a href={repo}>
            <img className="mono" src="./icons/github.svg" alt="" width="19" />
            GitHub
            <ArrowUpRight size={15} />
          </a>
          <button onClick={() => setDark(!dark)}>
            {dark ? <Sun /> : <Moon />}
            {dark ? 'Light' : 'Dark'} mode
          </button>
        </div>
      </nav>
    </div>
  )
}

function App() {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (page === 'providers' || page === 'methodology') return
    fetch('./data/' + (page === 'free' ? 't3-models' : 'dashboard') + '.json', { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw Error(r.status)
        return r.json()
      })
      .then(setData)
      .catch(() => setFailed(true))
  }, [])
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [data])
  const stamp = benchmark ? (data?.daily?.attempted ?? data?.aa_as_of) : data?.checked_at
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="top">
        <Navigation />
      </div>
      <main id="main">
        <header>
          <Scope />
          <div className="wrap">
            <h1>{title}</h1>
            <p>{subtitle}</p>
            <div className="metadata">
              {stamp && (
                <span>
                  <CalendarDays /> {benchmark ? (data?.daily ? 'Last check' : 'Snapshot') : 'Checked'}{' '}
                  {date(stamp)}
                </span>
              )}
              {page === 'methodology' ? (
                <a href={repo + '/tree/main/data'}>
                  Source files <ExternalLink />
                </a>
              ) : page === 'providers' ? (
                <a href="#router">Failover setup</a>
              ) : page === 'free' ? (
                <a href="#setup">Set up T3 Code</a>
              ) : (
                <a href="./methodology.html">
                  <CircleHelp />
                  How scoring works
                </a>
              )}
            </div>
          </div>
        </header>
        <div className="wrap body">
          {failed ? (
            <div role="alert">
              Couldn’t load the data.{' '}
              <button className="btn" onClick={() => location.reload()}>
                Retry
              </button>
            </div>
          ) : data || ['providers', 'methodology'].includes(page) ? (
            <Content data={data} />
          ) : (
            <p role="status">Loading results…</p>
          )}
        </div>
      </main>
    </>
  )
}
if (page === 'index' && ['#setup', '#models'].includes(location.hash))
  location.replace('./free.html' + location.hash)
else createRoot(root).render(<App />)
