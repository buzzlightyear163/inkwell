import { useMemo, useState } from 'react'
import { useBoard, boardStore, type Coin } from '../lib/data'
import { TokenAvatar } from '../components/TokenAvatar'
import { usd, pct, age, sym, price as fmtPrice } from '../lib/format'
import { tone, useNow } from '../components/Live'
import { openCoin } from '../components/CoinSheet'

type Tab = 'fresh' | 'trending' | 'top'
const TABS: { id: Tab; label: string; sub: string }[] = [
  { id: 'fresh', label: 'New on Ink', sub: 'Newest pools first' },
  { id: 'trending', label: 'Trending', sub: 'GeckoTerminal trending, last hour' },
  { id: 'top', label: 'Most traded', sub: 'By volume, last 24 hours' },
]

type SortKey = 'mcap' | 'vol24' | 'ch1h' | 'created' | 'liq'

function tinyPrice(n: number) {
  if (!n) return '–'
  if (n >= 0.01) return fmtPrice(n)
  const s = n.toExponential(2).split('e-')
  return `$0.0${'₀₁₂₃₄₅₆₇₈₉'[Number(s[1]) - 1] ?? ''}${s[0].replace('.', '').slice(0, 3)}`
}

export function BoardPage() {
  const board = useBoard()
  const now = useNow(15_000)
  const [tab, setTab] = useState<Tab>('trending')
  const [q, setQ] = useState('')
  const [dex, setDex] = useState('all')
  const [sort, setSort] = useState<{ k: SortKey | null; dir: 1 | -1 }>({ k: null, dir: -1 })

  const list = board.data?.[tab] ?? []
  const dexes = useMemo(() => {
    const m = new Map<string, number>()
    for (const c of list) m.set(c.dex, (m.get(c.dex) || 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [list])

  const rows = useMemo(() => {
    let r = list
    if (dex !== 'all') r = r.filter((c) => c.dex === dex)
    if (q.trim()) {
      const s = q.trim().toLowerCase()
      r = r.filter((c) => c.symbol.toLowerCase().includes(s) || c.name.toLowerCase().includes(s) || c.token.includes(s))
    }
    if (sort.k) {
      const k = sort.k
      r = [...r].sort((a, b) => ((Number(a[k] ?? -Infinity) - Number(b[k] ?? -Infinity)) * sort.dir) as number)
    }
    return r
  }, [list, dex, q, sort])

  const head = (k: SortKey, label: string) => (
    <th scope="col" aria-sort={sort.k === k ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button className="th-btn" onClick={() => setSort((s) => ({ k, dir: s.k === k ? (s.dir === 1 ? -1 : 1) : -1 }))}>
        {label}
        {sort.k === k ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}
      </button>
    </th>
  )

  return (
    <div className="page">
      <header className="page-head">
        <h1>Ink board</h1>
        <p>
          Every coin here trades on Ink right now. Data from GeckoTerminal and DexScreener, refreshed every 45 seconds.{' '}
          {board.updated && <span className="muted">Updated {age(board.updated, now)} ago.</span>}
        </p>
      </header>

      <div className="board-bar">
        <div className="tabs" role="tablist" aria-label="Board view">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={'tab' + (tab === t.id ? ' is-on' : '')}
              onClick={() => {
                setTab(t.id)
                setDex('all')
                setSort({ k: null, dir: -1 })
              }}
            >
              {t.label}
              <span className="tab-count">{board.data?.[t.id].length ?? ''}</span>
            </button>
          ))}
        </div>
        <input
          className="search"
          type="search"
          placeholder="Search ticker, name or 0x address"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search the board"
        />
        <button className="btn btn-ghost btn-sm" onClick={() => boardStore.refresh()}>
          Refresh
        </button>
      </div>

      <div className="chips" role="group" aria-label="Filter by DEX">
        <button className={'chip' + (dex === 'all' ? ' is-on' : '')} onClick={() => setDex('all')}>
          All DEXes
        </button>
        {dexes.map(([name, n]) => (
          <button key={name} className={'chip' + (dex === name ? ' is-on' : '')} onClick={() => setDex(name)}>
            {name} <span className="muted">{n}</span>
          </button>
        ))}
        <span className="chips-note">{TABS.find((t) => t.id === tab)!.sub}</span>
      </div>

      <div className="table-wrap">
        <table className="board-table">
          <thead>
            <tr>
              <th scope="col">Coin</th>
              <th scope="col" className="hide-sm">
                Price
              </th>
              {head('mcap', 'Market cap')}
              {head('liq', 'Liquidity')}
              {head('vol24', 'Volume 24h')}
              {head('ch1h', '1h')}
              <th scope="col" className="hide-sm">
                24h
              </th>
              <th scope="col" className="hide-sm">
                Buys / sells
              </th>
              {head('created', 'Pool age')}
              <th scope="col">
                <span className="sr-only">Buy</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {board.loading &&
              !board.data &&
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i}>
                  <td colSpan={10}>
                    <div className="coin-row is-skeleton" />
                  </td>
                </tr>
              ))}
            {rows.map((c: Coin) => (
              <tr key={c.pool} onClick={() => openCoin(c)} className="row-click">
                <td>
                  <div className="cell-coin">
                    <TokenAvatar src={c.image} symbol={c.symbol} seed={c.token} size={32} />
                    <div className="coin-id">
                      <span className="coin-sym">{sym(c.symbol, 14)}</span>
                      <span className="coin-name">
                        {sym(c.name, 20)}, {c.dex}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="tnum hide-sm">{tinyPrice(c.priceUsd)}</td>
                <td className="tnum">{usd(c.mcap)}</td>
                <td className="tnum">{usd(c.liq)}</td>
                <td className="tnum">{usd(c.vol24)}</td>
                <td className={'tnum ' + tone(c.ch1h)}>{pct(c.ch1h)}</td>
                <td className={'tnum hide-sm ' + tone(c.ch24)}>{pct(c.ch24)}</td>
                <td className="tnum hide-sm">
                  {c.buys24} / {c.sells24}
                </td>
                <td className="tnum">{age(c.created, now)}</td>
                <td>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      openCoin(c)
                    }}
                  >
                    Buy
                  </button>
                </td>
              </tr>
            ))}
            {board.data && rows.length === 0 && (
              <tr>
                <td colSpan={10} className="coin-empty">
                  No coin on this view matches “{q}”. Clear the search or pick another DEX.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {board.error && <p className="field-hint is-bad">The board did not refresh: {board.error}. Showing the last data.</p>}
    </div>
  )
}
