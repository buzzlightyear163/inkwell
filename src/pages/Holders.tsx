import { useEffect, useState } from 'react'
import { useBoard, usePrices } from '../lib/data'
import { MODEL, SPLIT, checkInkAddress } from '../lib/curve'
import { usd, num } from '../lib/format'
import { useSession } from '../lib/wallet'
import { openSignIn } from '../components/SignIn'
import { getPayout, setPayout } from '../lib/launches'
import { toast } from '../components/Toast'
import { CONFIG } from '../config'

export function Holders() {
  const board = useBoard().data
  const prices = usePrices().data
  const session = useSession()
  const [share, setShare] = useState(5)
  const [bag, setBag] = useState('10000000')
  const vol = board?.boardVol24 ?? 0
  const routed = vol * (share / 100)
  const feeUsd = routed * MODEL.platformFee
  const holdersUsd = feeUsd * SPLIT.holders
  const holdersEth = prices ? holdersUsd / prices.eth : 0
  const bagN = Math.max(0, Math.min(Number(bag.replace(/[^0-9.]/g, '')) || 0, 1e9))
  const mine = holdersEth * (bagN / 1e9)

  return (
    <div className="page">
      <header className="page-head">
        <h1>Holder fees</h1>
        <p>
          Every buy and sell that INKWELL routes to Ink pays a 1% fee. Half of it goes to ${CONFIG.ticker} holders, paid in ETH on Ink. That
          counts every coin on the board, not one coin.
        </p>
      </header>

      <section className="split" aria-label="Where the 1% fee goes">
        <div className="split-bar" aria-hidden="true">
          <span style={{ flex: SPLIT.holders }} className="s-hold" />
          <span style={{ flex: SPLIT.creator }} className="s-crea" />
          <span style={{ flex: SPLIT.treasury }} className="s-tres" />
        </div>
        <div className="split-legend">
          <div>
            <span className="sw s-hold" />
            <strong>50% to ${CONFIG.ticker} holders</strong>
            <p>0.5% of every routed trade, paid in ETH to the Ink address each holder sets below.</p>
          </div>
          <div>
            <span className="sw s-crea" />
            <strong>30% to the coin's creator</strong>
            <p>0.3% of every trade in their coin, sent to the Ink address they launched with.</p>
          </div>
          <div>
            <span className="sw s-tres" />
            <strong>20% to the route</strong>
            <p>Relayer gas on Ink and refunds when a buy on Ink fails.</p>
          </div>
        </div>
      </section>

      <div className="two-col">
        <section className="panel">
          <h2 className="panel-title">Holder calculator</h2>
          <p className="panel-lead">
            Ink memecoins on the board traded <strong>{board ? usd(vol) : '…'}</strong> in the last 24 hours. Move the slider to see what
            holders split if part of that volume runs through INKWELL.
          </p>
          <div className="field">
            <div className="field-row">
              <span className="field-label" id="share-l">
                Share of Ink board volume through INKWELL
              </span>
              <span className="field-value">{share}%</span>
            </div>
            <input
              type="range"
              min={1}
              max={50}
              step={1}
              value={share}
              aria-labelledby="share-l"
              onChange={(e) => setShare(Number(e.target.value))}
              style={{ ['--fill' as string]: ((share - 1) / 49) * 100 + '%' }}
            />
          </div>
          <label className="field">
            <span className="field-label">Your ${CONFIG.ticker} bag, in tokens</span>
            <input inputMode="numeric" value={bag} onChange={(e) => setBag(e.target.value)} />
            <span className="field-hint">{num((bagN / 1e9) * 100, 3)}% of the 1,000,000,000 supply.</span>
          </label>
          <dl className="dry-stats">
            <div>
              <dt>Routed volume a day</dt>
              <dd className="tnum">{usd(routed)}</dd>
            </div>
            <div>
              <dt>Holder pot a day</dt>
              <dd className="tnum">{holdersEth ? holdersEth.toFixed(4) + ' ETH' : '…'}</dd>
            </div>
            <div>
              <dt>Your share a day</dt>
              <dd className="tnum accent">{mine ? (mine < 0.0001 ? mine.toExponential(2) : mine.toFixed(5)) + ' ETH' : '0 ETH'}</dd>
            </div>
            <div>
              <dt>Your share a month</dt>
              <dd className="tnum">{prices ? usd(mine * 30 * prices.eth) : '…'}</dd>
            </div>
          </dl>
          <p className="dry-model">
            Uses live 24h volume of {board?.top.length ?? '…'} Ink memecoins from GeckoTerminal and the live ETH price. Volume moves every
            day, and so does the pot.
          </p>
        </section>

        <section className="panel">
          <h2 className="panel-title">Your payout address on Ink</h2>
          {session ? (
            <PayoutForm wallet={session.address} />
          ) : (
            <>
              <p className="panel-lead">
                Sign in with the Solana wallet that holds ${CONFIG.ticker}, then set the Ink address where your ETH should arrive.
              </p>
              <button className="btn btn-primary" onClick={() => openSignIn()}>
                Sign in with Solana
              </button>
            </>
          )}
          <dl className="facts">
            <div>
              <dt>Paid in</dt>
              <dd>ETH on Ink</dd>
            </div>
            <div>
              <dt>Counted from</dt>
              <dd>Every coin launched or bought through INKWELL</dd>
            </div>
            <div>
              <dt>Your weight</dt>
              <dd>Your ${CONFIG.ticker} balance over total supply</dd>
            </div>
            <div>
              <dt>Fee on a 1 SOL buy</dt>
              <dd className="tnum">
                {prices
                  ? `${usd(prices.sol * MODEL.platformFee)}, of which ${usd(prices.sol * MODEL.platformFee * SPLIT.holders)} to holders`
                  : '…'}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  )
}

function PayoutForm({ wallet }: { wallet: string }) {
  const [addr, setAddr] = useState('')
  const [saved, setSaved] = useState('')
  useEffect(() => {
    const p = getPayout(wallet)
    setAddr(p)
    setSaved(p)
  }, [wallet])
  const check = addr ? checkInkAddress(addr) : null
  return (
    <form
      className="payout"
      onSubmit={(e) => {
        e.preventDefault()
        if (!check?.ok) return
        setPayout(wallet, check.checksummed!)
        setAddr(check.checksummed!)
        setSaved(check.checksummed!)
        toast('Payout address saved.')
      }}
    >
      <label className="field">
        <span className="field-label">Ink address for your ETH</span>
        <input
          className={'mono' + (check ? (check.ok ? ' is-good' : ' is-bad') : '')}
          value={addr}
          onChange={(e) => setAddr(e.target.value.trim())}
          placeholder="0x…"
          spellCheck={false}
        />
        {check && !check.ok && <span className="field-hint is-bad">{check.reason}</span>}
        {saved && saved === addr && <span className="field-hint is-good">Saved for this wallet.</span>}
      </label>
      <button className="btn btn-primary" type="submit" disabled={!check?.ok || saved === addr}>
        Save payout address
      </button>
    </form>
  )
}
