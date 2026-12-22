import { useEffect, useRef } from 'react'
import { useTape, INK_EXPLORER, useBoard } from '../lib/data'
import { TokenAvatar } from './TokenAvatar'
import { usd, age, short, sym, compact } from '../lib/format'
import { useNow } from './Live'
import { openCoin } from './CoinSheet'

export function Tape({ rows = 12 }: { rows?: number }) {
  const tape = useTape()
  const board = useBoard().data
  const now = useNow(1000)
  const seen = useRef<Set<string>>(new Set())
  const first = useRef(true)
  const list = (tape.data ?? []).slice(0, rows)

  const fresh = new Set<string>()
  for (const t of list) if (!first.current && !seen.current.has(t.id)) fresh.add(t.id)
  useEffect(() => {
    for (const t of list) seen.current.add(t.id)
    if (list.length) first.current = false
  })

  // no trades and the source is down: leave the section out instead of showing an empty table
  if (!list.length && tape.error) return null

  const buys = list.filter((t) => t.kind === 'buy').reduce((a, t) => a + t.usd, 0)
  const sells = list.filter((t) => t.kind === 'sell').reduce((a, t) => a + t.usd, 0)

  return (
    <section className="section" aria-labelledby="tape-title">
      <div className="section-head">
        <h2 id="tape-title">Ink tape</h2>
        <p>Real buys and sells on the trending Ink coins, straight from the chain.</p>
        {list.length > 0 && (
          <span className="tape-sum">
            <span className="is-up tnum">{usd(buys)} bought</span>
            <span className="is-down tnum">{usd(sells)} sold</span>
          </span>
        )}
      </div>
      <div className="table-wrap">
        <table className="board-table tape">
          <thead>
            <tr>
              <th scope="col">Side</th>
              <th scope="col">Coin</th>
              <th scope="col">Size</th>
              <th scope="col" className="hide-sm">
                Tokens
              </th>
              <th scope="col" className="hide-sm">
                Wallet
              </th>
              <th scope="col">Age</th>
              <th scope="col">
                <span className="sr-only">Transaction</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {list.map((t) => {
              const coin = board && [...board.trending, ...board.top].find((c) => c.pool === t.pool)
              return (
                <tr key={t.id} className={fresh.has(t.id) ? 'is-new' : ''}>
                  <td>
                    <span className={'side side-' + t.kind}>{t.kind === 'buy' ? 'Buy' : 'Sell'}</span>
                  </td>
                  <td>
                    <button className="tape-coin" onClick={() => coin && openCoin(coin)} disabled={!coin}>
                      <TokenAvatar src={t.image} symbol={t.symbol} seed={t.token} size={24} />
                      {sym(t.symbol, 12)}
                    </button>
                  </td>
                  <td className={'tnum ' + (t.kind === 'buy' ? 'is-up' : 'is-down')}>{usd(t.usd, { digits: t.usd < 1000 ? 0 : 1 })}</td>
                  <td className="tnum hide-sm">{compact(t.tokens)}</td>
                  <td className="mono hide-sm">{short(t.from, 6, 4)}</td>
                  <td className="tnum">{age(t.ts, now)}</td>
                  <td>
                    <a href={`${INK_EXPLORER}/tx/${t.tx}`} target="_blank" rel="noreferrer">
                      Tx
                    </a>
                  </td>
                </tr>
              )
            })}
            {!list.length && (
              <tr>
                <td colSpan={7} className="coin-empty">
                  {tape.error ? 'The tape is catching its breath. It retries on its own.' : 'Reading trades from Ink…'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
