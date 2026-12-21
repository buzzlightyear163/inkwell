import { useState } from 'react'
import { Wordmark } from './Logo'
import { linkProps, usePath } from '../lib/router'
import { useSession } from '../lib/wallet'
import { short } from '../lib/format'
import { CONFIG } from '../config'
import { openSignIn } from './SignIn'
import { useOwn } from '../lib/own'
import { usd as fmtUsd } from '../lib/format'

type Item = { to: string; label: string; icon: string }

const GROUPS: { label: string; items: Item[] }[] = [
  {
    label: 'Launch',
    items: [
      { to: '/launch', label: 'Launch a coin', icon: 'M4 12h10M10 6l6 6-6 6' },
      { to: '/launches', label: 'Your launches', icon: 'M5 5h14v14H5zM5 10h14' },
    ],
  },
  {
    label: 'Ink',
    items: [
      { to: '/board', label: 'Ink board', icon: 'M4 6h16M4 12h16M4 18h10' },
      { to: '/status', label: 'Ink status', icon: 'M4 16l4-5 4 3 6-8' },
    ],
  },
  {
    label: 'INKWELL',
    items: [
      { to: '/holders', label: 'Holder fees', icon: 'M12 3v18M7 8h7a3 3 0 010 6H8' },
      { to: '/docs', label: 'Docs', icon: 'M6 4h9l3 3v13H6zM9 10h6M9 14h6' },
    ],
  },
]

export function Sidebar() {
  const path = usePath()
  const session = useSession()
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const own = useOwn()

  const copy = async () => {
    if (!CONFIG.ca) return
    try {
      await navigator.clipboard.writeText(CONFIG.ca)
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {
      /* ignore */
    }
  }

  return (
    <>
      <header className="topbar">
        <a {...linkProps('/')} className="topbar-home" aria-label="INKWELL home">
          <Wordmark size={24} />
        </a>
        <button className="btn btn-ghost btn-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="sidebar">
          {open ? 'Close' : 'Menu'}
        </button>
      </header>
      <aside
        id="sidebar"
        className={'sidebar' + (open ? ' is-open' : '')}
        onClick={(e) => (e.target as HTMLElement).closest('a') && setOpen(false)}
      >
        <a {...linkProps('/')} className="sidebar-home" aria-label="INKWELL home">
          <Wordmark size={30} />
        </a>
        <a {...linkProps('/launch')} className="btn btn-primary btn-block">
          New launch
        </a>
        <nav className="sidebar-nav" aria-label="Main">
          <a {...linkProps('/')} className={'nav-item' + (path === '/' ? ' is-active' : '')}>
            <NavIcon d="M4 11l8-7 8 7v9H4z" />
            Home
          </a>
          {GROUPS.map((g) => (
            <div key={g.label} className="nav-group">
              <div className="nav-group-label">{g.label}</div>
              {g.items.map((it) => (
                <a key={it.to} {...linkProps(it.to)} className={'nav-item' + (path === it.to ? ' is-active' : '')}>
                  <NavIcon d={it.icon} />
                  {it.label}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <button className="ca-chip" onClick={copy} disabled={!CONFIG.ca} title={CONFIG.ca ? 'Copy contract address' : undefined}>
            <span className="ca-ticker">${CONFIG.ticker}</span>
            <span className="ca-addr">
              {CONFIG.ca ? (copied ? 'Copied' : own?.mcap != null ? fmtUsd(own.mcap) + ' mc' : short(CONFIG.ca, 4, 4)) : 'on pump.fun'}
            </span>
          </button>
          {CONFIG.x && (
            <a className="side-x" href={CONFIG.x} target="_blank" rel="noreferrer">
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M17.8 3h3.1l-6.8 7.7 8 10.3h-6.2l-4.9-6.3L5.4 21H2.3l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"
                />
              </svg>
              {CONFIG.x.replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//, '@')}
            </a>
          )}
          {session ? (
            <a {...linkProps('/launches')} className="btn btn-ghost btn-block session-btn">
              <span className="dot dot-live" aria-hidden="true" />
              {short(session.address, 4, 4)}
            </a>
          ) : (
            <button className="btn btn-secondary btn-block" onClick={() => openSignIn()}>
              Sign in with Solana
            </button>
          )}
          <p className="sidebar-note">INKWELL only ever asks your wallet to sign a text to sign in.</p>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
    </>
  )
}

function NavIcon({ d }: { d: string }) {
  return (
    <svg className="nav-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
