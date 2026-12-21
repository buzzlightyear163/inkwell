import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Coin } from '../lib/data'
import { usePrices, INK_EXPLORER } from '../lib/data'
import { quickBuy } from '../lib/curve'
import { TokenAvatar } from './TokenAvatar'
import { usd, pct, age, compact, short, sym } from '../lib/format'
import { tone } from './Live'
import { useSession } from '../lib/wallet'
import { openSignIn } from './SignIn'
import { openReview } from './Review'

let current: Coin | null = null
const subs = new Set<() => void>()
export function openCoin(c: Coin) {
  current = c
  subs.forEach((f) => f())
}
function close() {
  current = null
  subs.forEach((f) => f())
}

const AMOUNTS = [0.05, 0.1, 0.25, 0.5]

export function CoinSheet() {
  const c = useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => current,
    () => null,
  )
  const prices = usePrices().data
  const session = useSession()
  const [amt, setAmt] = useState(0.1)

  useEffect(() => {
    if (!c) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [c])

  if (!c) return null
  const est = prices ? quickBuy(amt, prices.sol, c.priceUsd, c.liq) : null
  const ds = `https://dexscreener.com/ink/${c.pool}`

  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label={`${c.symbol} on Ink`}>
      <div className="scrim" onClick={close} />
      <aside className="sheet">
        <div className="sheet-head">
          <TokenAvatar src={c.image} symbol={c.symbol} seed={c.token} size={52} />
          <div className="sheet-id">
            <h2>{sym(c.symbol, 18)}</h2>
            <span>
              {sym(c.name, 28)}, {c.dex}
            </span>
          </div>
          <button className="icon-btn" onClick={close} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="sheet-chart">
          <iframe
            key={c.pool}
            title={`${c.symbol} chart`}
            src={`https://dexscreener.com/ink/${c.pool}?embed=1&loadChartSettings=0&trades=0&tabs=0&info=0&chartLeftToolbar=0&chartTheme=dark&theme=dark&chartStyle=1&chartType=usd&interval=15`}
            loading="lazy"
          />
        </div>

        <dl className="sheet-stats">
          <div>
            <dt>Market cap</dt>
            <dd className="tnum">{usd(c.mcap)}</dd>
          </div>
          <div>
            <dt>Liquidity</dt>
            <dd className="tnum">{usd(c.liq)}</dd>
          </div>
          <div>
            <dt>Volume 24h</dt>
            <dd className="tnum">{usd(c.vol24)}</dd>
          </div>
          <div>
            <dt>Change 1h</dt>
            <dd className={'tnum ' + tone(c.ch1h)}>{pct(c.ch1h)}</dd>
          </div>
          <div>
            <dt>Buys and sells 24h</dt>
            <dd className="tnum">
              {c.buys24} / {c.sells24}
            </dd>
          </div>
          <div>
            <dt>Pool age</dt>
            <dd className="tnum">{age(c.created)}</dd>
          </div>
        </dl>

        <div className="sheet-buy">
          <h3>Buy with SOL</h3>
          <div className="presets" role="group" aria-label="Amount in SOL">
            {AMOUNTS.map((a) => (
              <button key={a} className={'preset' + (amt === a ? ' is-on' : '')} onClick={() => setAmt(a)}>
                {a} SOL
              </button>
            ))}
          </div>
          <div className="ticket-estimate">
            <div className="est-main">
              <span className="est-label">Estimated bag</span>
              <span className="est-value">{est ? `${compact(est.tokens)} ${sym(c.symbol, 10)}` : '…'}</span>
            </div>
            <div className="est-sub">
              {est
                ? `${usd(est.usdNet)} reaches the pool after fees. Price impact about ${(est.impact * 100).toFixed(2)}%.`
                : 'Loading prices'}
            </div>
            <div className="est-note">Estimate from live price and pool depth. The bag is sent to your Ink address.</div>
          </div>
          <button
            className="btn btn-primary btn-block btn-lg"
            onClick={() => {
              const go = () => {
                close()
                openReview({ kind: 'buy', coin: c, sol: amt })
              }
              session ? go() : openSignIn(go)
            }}
          >
            {session ? `Review buy of ${amt} SOL` : 'Sign in to buy'}
          </button>
        </div>

        <div className="sheet-links">
          <a href={ds} target="_blank" rel="noreferrer">
            Chart on DexScreener
          </a>
          <a href={`${INK_EXPLORER}/token/${c.token}`} target="_blank" rel="noreferrer">
            Token on Ink explorer
          </a>
          <span className="mono">{short(c.token, 6, 4)}</span>
        </div>
      </aside>
    </div>
  )
}
