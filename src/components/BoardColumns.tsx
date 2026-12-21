import { useBoard, type Coin } from '../lib/data'
import { TokenAvatar } from './TokenAvatar'
import { usd, age, pct, sym } from '../lib/format'
import { linkProps } from '../lib/router'
import { useNow, tone } from './Live'
import { openCoin } from './CoinSheet'

type Col = { key: 'fresh' | 'trending' | 'top'; title: string; sub: string; metric: (c: Coin, now: number) => { v: string; cls?: string } }

const COLS: Col[] = [
  { key: 'fresh', title: 'New on Ink', sub: 'first pool opened', metric: (c, now) => ({ v: age(c.created, now) }) },
  { key: 'trending', title: 'Trending', sub: 'last hour', metric: (c) => ({ v: pct(c.ch1h), cls: tone(c.ch1h) }) },
  { key: 'top', title: 'Most traded', sub: '24 hours', metric: (c) => ({ v: usd(c.vol24) + ' vol' }) },
]

export function BoardColumns({ rows = 6, showOwn = true }: { rows?: number; showOwn?: boolean }) {
  const board = useBoard()
  const now = useNow(15_000)
  return (
    <div className={'board-cols' + (showOwn ? ' has-own' : '')}>
      {COLS.map((col) => {
        const list = board.data?.[col.key].slice(0, rows) ?? []
        return (
          <section key={col.key} className="board-col" aria-labelledby={`col-${col.key}`}>
            <header className="board-col-head">
              <h3 id={`col-${col.key}`}>{col.title}</h3>
              <span className="board-col-sub">{col.sub}</span>
            </header>
            <ol className="coin-list">
              {board.loading && !board.data
                ? Array.from({ length: rows }).map((_, i) => <li key={i} className="coin-row is-skeleton" />)
                : list.map((c) => {
                    const m = col.metric(c, now)
                    return (
                      <li key={c.pool}>
                        <button className="coin-row" onClick={() => openCoin(c)}>
                          <TokenAvatar src={c.image} symbol={c.symbol} seed={c.token} size={34} />
                          <span className="coin-id">
                            <span className="coin-sym">{sym(c.symbol)}</span>
                            <span className="coin-name">
                              {c.name !== c.symbol ? sym(c.name, 18) + ', ' : ''}
                              {c.dex}
                            </span>
                          </span>
                          <span className="coin-nums">
                            <span className="coin-mcap tnum">{usd(c.mcap)}</span>
                            <span className={'coin-metric tnum ' + (m.cls || '')}>{m.v}</span>
                          </span>
                        </button>
                      </li>
                    )
                  })}
              {board.error && !board.data && <li className="coin-empty">Ink board did not load: {board.error}. It retries on its own.</li>}
            </ol>
          </section>
        )
      })}
      {showOwn && (
        <section className="board-col board-col-own" aria-labelledby="col-own">
          <header className="board-col-head">
            <h3 id="col-own">Launched through INKWELL</h3>
            <span className="board-col-sub">from Solana wallets</span>
          </header>
          <div className="own-empty">
            <p>No coin has launched through INKWELL yet. The first one shows here with its picture as soon as Ink confirms it.</p>
            <a className="btn btn-secondary btn-sm" {...linkProps('/launch')}>
              Launch the first one
            </a>
          </div>
        </section>
      )}
    </div>
  )
}
