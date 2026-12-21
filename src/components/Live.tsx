import { useEffect, useState } from 'react'
import { useInk, usePrices, useBoard } from '../lib/data'
import { num, price, pct } from '../lib/format'

export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

export function StatusStrip() {
  const ink = useInk()
  const prices = usePrices()
  const board = useBoard()
  const now = useNow(1000)
  const b = ink.data
  const p = prices.data
  const since = b ? Math.max(0, Math.round((now - b.blockTime) / 1000)) : null
  return (
    <section className="strip" aria-label="Live Ink and price status">
      <div className="strip-cell">
        <span className="strip-label">Ink block</span>
        <span className="strip-value tnum">{b ? num(b.block) : '…'}</span>
        <span className="strip-sub">{since == null ? (ink.error ? 'RPC unreachable' : 'connecting') : `${since}s ago, ${b!.txs} txs`}</span>
      </div>
      <div className="strip-cell">
        <span className="strip-label">Ink gas</span>
        <span className="strip-value tnum">{b ? gwei(b.gasPriceGwei) : '…'}</span>
        <span className="strip-sub">{b ? `RPC ${b.latencyMs} ms` : 'chain 57073'}</span>
      </div>
      <div className="strip-cell">
        <span className="strip-label">SOL</span>
        <span className="strip-value tnum">{p ? price(p.sol) : '…'}</span>
        <span className={'strip-sub ' + tone(p?.sol24)}>{p?.sol24 != null ? pct(p.sol24) + ' 24h' : p ? p.source : ''}</span>
      </div>
      <div className="strip-cell">
        <span className="strip-label">ETH</span>
        <span className="strip-value tnum">{p ? price(p.eth) : '…'}</span>
        <span className={'strip-sub ' + tone(p?.eth24)}>{p?.eth24 != null ? pct(p.eth24) + ' 24h' : p ? p.source : ''}</span>
      </div>
      <div className="strip-cell">
        <span className="strip-label">New Ink pools</span>
        <span className="strip-value tnum">
          {board.data ? board.data.newLastHour + (board.data.newCapped ? '+' : '') : '…'}
        </span>
        <span className="strip-sub">last hour</span>
      </div>
    </section>
  )
}

export function gwei(g: number) {
  if (g >= 1) return g.toFixed(2) + ' gwei'
  if (g >= 0.01) return g.toFixed(3) + ' gwei'
  return g.toFixed(4) + ' gwei'
}

export function tone(n: number | null | undefined) {
  if (n == null) return ''
  return n > 0 ? 'is-up' : n < 0 ? 'is-down' : ''
}

export function BlockReadout() {
  const ink = useInk().data
  return (
    <div className="readout look-only-abyss" aria-hidden="true">
      <span className="readout-label">Ink is at block</span>
      <span className="readout-digits">{ink ? num(ink.block) : '00,000,000'}</span>
    </div>
  )
}
