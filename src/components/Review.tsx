import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Coin } from '../lib/data'
import { usePrices, useInk } from '../lib/data'
import { dryRun, quickBuy, checkInkAddress, MODEL } from '../lib/curve'
import { useDraft, setDraft } from '../lib/draft'
import { useSession } from '../lib/wallet'
import { addTicket, getPayout } from '../lib/launches'
import { navigate } from '../lib/router'
import { TokenAvatar } from './TokenAvatar'
import { compact, usd, short, sym, num } from '../lib/format'
import { toast } from './Toast'

export type ReviewReq = { kind: 'buy'; coin: Coin; sol: number } | { kind: 'launch' }

let req: ReviewReq | null = null
const subs = new Set<() => void>()
export function openReview(r: ReviewReq) {
  req = r
  subs.forEach((f) => f())
}
export function closeReview() {
  req = null
  subs.forEach((f) => f())
}
export function useReview() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => req,
    () => null,
  )
}

export const VENUES = {
  inkypump: { name: 'InkyPump', grad: 'InkySwap' },
  hookit: { name: 'Hookit', grad: 'Uniswap v4' },
} as const

function sol4(n: number) {
  if (n > 0 && n < 0.0001) return '<0.0001 SOL'
  return n.toLocaleString('en-US', { maximumFractionDigits: 4, minimumFractionDigits: n > 0 && n < 0.01 ? 4 : 2 }) + ' SOL'
}

export function ReviewModal() {
  const r = useReview()
  const d = useDraft()
  const session = useSession()
  const prices = usePrices().data
  const ink = useInk().data
  const [addr, setAddr] = useState('')

  useEffect(() => {
    if (!r) return
    setAddr(d.inkAddress || (session ? getPayout(session.address) : ''))
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeReview()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r])

  if (!r || !session) return null
  const gas = ink?.gasPriceGwei ?? 0.001
  const check = checkInkAddress(addr)

  let body: JSX.Element
  let canSave = check.ok && !!prices
  let save = () => {}

  if (r.kind === 'launch') {
    const run = prices ? dryRun(d.openSol, prices.sol, prices.eth, gas) : null
    const v = VENUES[d.venue]
    const T = '$' + d.ticker
    canSave = canSave && !!d.name.trim() && d.ticker.length >= 2 && !!d.image
    save = () => {
      if (!run || !prices || !check.ok) return
      setDraft({ inkAddress: check.checksummed! })
      addTicket({
        kind: 'launch',
        wallet: session.address,
        inkAddress: check.checksummed!,
        sol: d.openSol,
        totalSol: run.totalSol,
        ethIn: run.ethIn,
        tokens: run.tokens,
        pctSupply: run.pctSupply,
        mcapAfterUsd: run.mcapAfterUsd,
        solUsd: prices.sol,
        ethUsd: prices.eth,
        launch: {
          name: d.name.trim(),
          ticker: d.ticker,
          image: d.image,
          description: d.description.trim(),
          venue: d.venue,
          x: d.x.trim(),
          telegram: d.telegram.trim(),
          website: d.website.trim(),
        },
      })
      closeReview()
      toast(`${T} saved to Your launches, ready to sign.`)
      navigate('/launches')
    }
    body = (
      <>
        <div className="review-coin">
          {d.image ? (
            <img className="avatar" src={d.image} alt="" width={56} height={56} />
          ) : (
            <span className="avatar avatar-gen" style={{ width: 56, height: 56 }} />
          )}
          <div>
            <div className="review-name">{d.name || 'Unnamed coin'}</div>
            <div className="review-sub">
              {T}, on the {v.name} curve, graduates to {v.grad}
            </div>
          </div>
        </div>
        {run && (
          <ol className="review-route">
            <li>
              <strong>Your wallet sends {sol4(run.totalSol)}</strong> in one Solana transaction.
            </li>
            <li>
              INKWELL swaps {sol4(run.netSol)} to <strong>{run.ethIn.toFixed(5)} ETH</strong> and relays it to Ink.
            </li>
            <li>
              {v.name} creates {T} on Ink{d.openSol > 0 ? <> and buys with {run.ethIn.toFixed(5)} ETH on its curve</> : null}.
            </li>
            <li>
              {d.openSol > 0 ? (
                <>
                  About{' '}
                  <strong>
                    {compact(run.tokens)} {T}
                  </strong>{' '}
                  land at {short(check.checksummed || addr, 6, 4)}.
                </>
              ) : (
                <>Your coin opens with no bag bought.</>
              )}{' '}
              Creator fees from {T} go to the same address.
            </li>
          </ol>
        )}
        {run && <CostTable rows={launchRows(run)} total={run.totalSol} />}
        <p className="review-refund">If the buy on Ink fails, the SOL goes back to your wallet.</p>
      </>
    )
  } else {
    const c = r.coin
    const q = prices ? quickBuy(r.sol, prices.sol, c.priceUsd, c.liq) : null
    const total = r.sol + MODEL.solNetworkFee
    const S = sym(c.symbol, 12)
    save = () => {
      if (!q || !prices || !check.ok) return
      setDraft({ inkAddress: check.checksummed! })
      addTicket({
        kind: 'buy',
        wallet: session.address,
        inkAddress: check.checksummed!,
        sol: r.sol,
        totalSol: total,
        ethIn: q.usdNet / prices.eth,
        tokens: q.tokens,
        pctSupply: null,
        mcapAfterUsd: c.mcap,
        solUsd: prices.sol,
        ethUsd: prices.eth,
        coin: { symbol: c.symbol, name: c.name, token: c.token, pool: c.pool, image: c.image, dex: c.dex },
      })
      closeReview()
      toast(`Buy of ${S} saved to Your launches, ready to sign.`)
      navigate('/launches')
    }
    body = (
      <>
        <div className="review-coin">
          <TokenAvatar src={c.image} symbol={c.symbol} seed={c.token} size={56} />
          <div>
            <div className="review-name">{S}</div>
            <div className="review-sub">
              {sym(c.name, 24)}, trades on {c.dex}, {usd(c.mcap)} market cap
            </div>
          </div>
        </div>
        {q && prices && (
          <ol className="review-route">
            <li>
              <strong>Your wallet sends {sol4(total)}</strong> in one Solana transaction.
            </li>
            <li>
              INKWELL swaps it to <strong>{(q.usdNet / prices.eth).toFixed(5)} ETH</strong> and relays it to Ink.
            </li>
            <li>
              The route buys {S} on {c.dex}.
            </li>
            <li>
              About{' '}
              <strong>
                {compact(q.tokens)} {S}
              </strong>{' '}
              land at {short(check.checksummed || addr, 6, 4)}, after about {(q.impact * 100).toFixed(2)}% price impact.
            </li>
          </ol>
        )}
        {q && prices && (
          <CostTable
            rows={[
              ['Buy, reaches the pool', sol4(r.sol * (1 - MODEL.platformFee - MODEL.routeFee))],
              ['INKWELL fee, 1%', sol4(r.sol * MODEL.platformFee)],
              ['Swap and relay to Ink, 0.3%', sol4(r.sol * MODEL.routeFee)],
              ['Solana network fee', sol4(MODEL.solNetworkFee)],
            ]}
            total={total}
          />
        )}
        <p className="review-refund">If the buy on Ink fails, the SOL goes back to your wallet.</p>
      </>
    )
  }

  return (
    <div className="modal-wrap" role="dialog" aria-modal="true" aria-labelledby="review-title">
      <div className="scrim" onClick={closeReview} />
      <div className="modal modal-wide">
        <div className="modal-head">
          <h2 id="review-title">{r.kind === 'launch' ? 'Review launch' : 'Review buy'}</h2>
          <button className="icon-btn" onClick={closeReview} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {body}
        <label className="field">
          <span className="field-label">Ink address that receives the bag</span>
          <input
            className={'mono' + (addr ? (check.ok ? ' is-good' : ' is-bad') : '')}
            value={addr}
            onChange={(e) => setAddr(e.target.value.trim())}
            placeholder="0x…"
            spellCheck={false}
          />
          {addr && !check.ok && <span className="field-hint is-bad">{check.reason}</span>}
        </label>
        {r.kind === 'launch' && !canSave && check.ok && (
          <p className="field-hint is-bad">
            {!d.image ? 'Add a picture. ' : ''}
            {!d.name.trim() ? 'Add a name. ' : ''}
            {d.ticker.length < 2 ? 'Use a ticker of 2 to 10 letters.' : ''}
          </p>
        )}
        <div className="review-actions">
          <button className="btn btn-ghost btn-lg" onClick={closeReview}>
            Edit
          </button>
          <button className="btn btn-primary btn-lg" disabled={!canSave} onClick={save}>
            {r.kind === 'launch' ? 'Save launch' : 'Save buy'}
          </button>
        </div>
        <p className="review-fine">
          Saved launches and buys wait in Your launches, ready to sign. Prices are live at{' '}
          {prices ? `SOL ${usd(prices.sol)}, ETH ${usd(prices.eth)}` : '…'}
          {ink ? `, Ink gas ${num(ink.gasPriceGwei, 4)} gwei` : ''}.
        </p>
      </div>
    </div>
  )
}

export function launchRows(run: ReturnType<typeof dryRun>): [string, string][] {
  return [
    ['Opening buy, reaches the curve', sol4(run.netSol)],
    ['INKWELL fee, 1%', sol4(run.platformSol)],
    ['Swap and relay to Ink, 0.3%', sol4(run.routeSol)],
    [`Ink create fee, ${MODEL.launchFeeEth} ETH`, sol4(run.launchFeeSol)],
    ['Ink gas', sol4(run.gasSol)],
    ['Solana network fee', sol4(MODEL.solNetworkFee)],
  ]
}

export function CostTable({ rows, total }: { rows: [string, string][]; total: number }) {
  return (
    <table className="cost">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <th scope="row">{k}</th>
            <td className="tnum">{v}</td>
          </tr>
        ))}
        <tr className="cost-total">
          <th scope="row">You pay</th>
          <td className="tnum">{sol4(total)}</td>
        </tr>
      </tbody>
    </table>
  )
}
