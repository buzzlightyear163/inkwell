import { useEffect, useRef, useState } from 'react'
import { useDraft, setDraft, cleanTicker } from '../lib/draft'
import { usePrices, useInk, inkAddressInfo } from '../lib/data'
import { dryRun, checkInkAddress, MODEL } from '../lib/curve'
import { compact, usd, num } from '../lib/format'
import { readImage } from '../components/LaunchTicket'
import { useSession } from '../lib/wallet'
import { openSignIn } from '../components/SignIn'
import { openReview, VENUES, CostTable, launchRows } from '../components/Review'

const PRESETS = [0, 0.1, 0.25, 0.5, 1]

export function Launch() {
  const d = useDraft()
  const session = useSession()
  const prices = usePrices().data
  const ink = useInk().data
  const file = useRef<HTMLInputElement>(null)
  const [picErr, setPicErr] = useState<string | null>(null)
  const [drag, setDrag] = useState(false)
  const run = prices ? dryRun(d.openSol, prices.sol, prices.eth, ink?.gasPriceGwei ?? 0.001) : null
  const addr = d.inkAddress ? checkInkAddress(d.inkAddress) : null
  const T = '$' + (d.ticker || 'TICKER')

  const pick = async (f?: File | null) => {
    if (!f) return
    try {
      setPicErr(null)
      setDraft({ image: await readImage(f) })
    } catch (e: any) {
      setPicErr(e.message)
    }
  }

  const missing = [
    !d.image && 'a picture',
    !d.name.trim() && 'a name',
    d.ticker.length < 2 && 'a ticker',
    !addr?.ok && 'your Ink address',
  ].filter(Boolean) as string[]

  const review = () => {
    const go = () => openReview({ kind: 'launch' })
    session ? go() : openSignIn(go)
  }

  return (
    <div className="page">
      <header className="page-head">
        <h1>Launch a coin on Ink</h1>
        <p>Pay in SOL from your Solana wallet. Your coin opens on an Ink curve and the bag lands at your Ink address.</p>
      </header>

      <div className="launch-grid">
        <form
          className="launch-form"
          onSubmit={(e) => {
            e.preventDefault()
            review()
          }}
        >
          <fieldset className="step">
            <legend>
              <span className="step-n">1</span> The coin
            </legend>
            <div className="coin-fields">
              <div
                className={'pic-big' + (drag ? ' is-drag' : '')}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDrag(true)
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDrag(false)
                  pick(e.dataTransfer.files?.[0])
                }}
              >
                <button type="button" className="pic-big-btn" onClick={() => file.current?.click()}>
                  {d.image ? <img src={d.image} alt="Coin picture" /> : <span>Drop a picture or choose one</span>}
                </button>
                {d.image && (
                  <button type="button" className="link-btn" onClick={() => setDraft({ image: null })}>
                    Remove picture
                  </button>
                )}
                <input ref={file} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
                {picErr && <span className="field-hint is-bad">{picErr}</span>}
              </div>
              <div className="coin-text">
                <label className="field">
                  <span className="field-label">Name</span>
                  <input value={d.name} maxLength={32} placeholder="Ink Cat" onChange={(e) => setDraft({ name: e.target.value })} />
                </label>
                <label className="field">
                  <span className="field-label">Ticker</span>
                  <span className="input-prefix">
                    <span>$</span>
                    <input value={d.ticker} placeholder="INKCAT" onChange={(e) => setDraft({ ticker: cleanTicker(e.target.value) })} />
                  </span>
                  <span className="field-hint">2 to 10 letters or numbers.</span>
                </label>
                <label className="field">
                  <span className="field-label">Description</span>
                  <textarea
                    value={d.description}
                    maxLength={280}
                    placeholder="One or two lines buyers see on the coin page."
                    onChange={(e) => setDraft({ description: e.target.value })}
                  />
                </label>
              </div>
            </div>
          </fieldset>

          <fieldset className="step">
            <legend>
              <span className="step-n">2</span> Ink curve
            </legend>
            <div className="venue-grid" role="radiogroup" aria-label="Ink curve">
              {(Object.keys(VENUES) as (keyof typeof VENUES)[]).map((k) => (
                <button
                  type="button"
                  key={k}
                  role="radio"
                  aria-checked={d.venue === k}
                  className={'venue' + (d.venue === k ? ' is-on' : '')}
                  onClick={() => setDraft({ venue: k })}
                >
                  <span className="venue-name">{VENUES[k].name}</span>
                  <span className="venue-sub">
                    {k === 'inkypump'
                      ? 'Bonding curve with burned LP. Graduates to InkySwap at 4.2 ETH.'
                      : 'Uniswap v4 hook launch. Graduates to a Uniswap v4 pool at 4.2 ETH.'}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="step">
            <legend>
              <span className="step-n">3</span> Opening buy
            </legend>
            <div className="field">
              <div className="field-row">
                <span className="field-label" id="lb-ob">
                  First buy on your own curve, 0 to 1 SOL
                </span>
                <span className="field-value big">{d.openSol.toFixed(2)} SOL</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={d.openSol}
                aria-labelledby="lb-ob"
                onChange={(e) => setDraft({ openSol: Number(e.target.value) })}
                style={{ ['--fill' as string]: d.openSol * 100 + '%' }}
              />
              <div className="presets" role="group" aria-label="Opening buy presets">
                {PRESETS.map((p) => (
                  <button
                    type="button"
                    key={p}
                    className={'preset' + (d.openSol === p ? ' is-on' : '')}
                    onClick={() => setDraft({ openSol: p })}
                  >
                    {p === 0 ? 'None' : p + ' SOL'}
                  </button>
                ))}
              </div>
            </div>
          </fieldset>

          <fieldset className="step">
            <legend>
              <span className="step-n">4</span> Delivery on Ink
            </legend>
            <InkAddressField />
          </fieldset>

          <fieldset className="step">
            <legend>
              <span className="step-n">5</span> Links <span className="legend-opt">optional</span>
            </legend>
            <div className="links-grid">
              <label className="field">
                <span className="field-label">X</span>
                <input value={d.x} placeholder="https://x.com/…" onChange={(e) => setDraft({ x: e.target.value })} />
              </label>
              <label className="field">
                <span className="field-label">Telegram</span>
                <input value={d.telegram} placeholder="https://t.me/…" onChange={(e) => setDraft({ telegram: e.target.value })} />
              </label>
              <label className="field">
                <span className="field-label">Website</span>
                <input value={d.website} placeholder="https://…" onChange={(e) => setDraft({ website: e.target.value })} />
              </label>
            </div>
          </fieldset>
        </form>

        <aside className="dry" aria-label="Dry run" id="dry-run">
          <div className="dry-head">
            <h2>Dry run</h2>
            <span className="dry-tag">Estimate</span>
          </div>

          <div className="dry-preview">
            {d.image ? (
              <img className="avatar" src={d.image} alt="" width={44} height={44} />
            ) : (
              <span className="avatar avatar-gen" style={{ width: 44, height: 44, ['--h' as string]: 262, fontSize: 15 }}>
                {(d.ticker || '?').slice(0, 2)}
              </span>
            )}
            <div className="coin-id">
              <span className="coin-sym">{d.ticker || 'TICKER'}</span>
              <span className="coin-name">
                {d.name || 'Your coin'}, {VENUES[d.venue].name}
              </span>
            </div>
            <span className="coin-mcap tnum">{run ? usd(run.mcapAfterUsd) : '…'}</span>
          </div>

          <div className="dry-bag">
            <span className="est-label">Estimated bag</span>
            <span className="dry-bag-v tnum">{run && d.openSol > 0 ? compact(run.tokens, 2) : '0'}</span>
            <span className="dry-bag-s">
              {T}
              {run && d.openSol > 0 ? `, ${num(run.pctSupply * 100, 2)}% of supply` : ', no opening buy'}
            </span>
          </div>

          <div className="fill">
            <div className="fill-row">
              <span>Curve filled by your buy</span>
              <span className="tnum">{run ? num(run.curveFill * 100, 2) : '0'}% of 4.2 ETH</span>
            </div>
            <div className="fill-bar" aria-hidden="true">
              <span style={{ width: Math.max(run ? run.curveFill * 100 : 0, 0.6) + '%' }} />
            </div>
          </div>

          <dl className="dry-stats">
            <div>
              <dt>ETH reaching the curve</dt>
              <dd className="tnum">{run ? run.ethIn.toFixed(5) : '…'}</dd>
            </div>
            <div>
              <dt>Entry market cap</dt>
              <dd className="tnum">{run && prices ? usd(run.startMcapEth * prices.eth, { digits: 2 }) : '…'}</dd>
            </div>
            <div>
              <dt>Market cap after your buy</dt>
              <dd className="tnum">{run ? usd(run.mcapAfterUsd, { digits: 2 }) : '…'}</dd>
            </div>
            <div>
              <dt>Average price per token</dt>
              <dd className="tnum">{run && run.tokens > 0 ? usd(run.avgPriceUsd) : '–'}</dd>
            </div>
          </dl>

          {run && <CostTable rows={launchRows(run)} total={run.totalSol} />}

          <p className="dry-model">
            Curve model: pump-style constant product priced in ETH. {num(MODEL.supply)} supply, virtual reserves {MODEL.vEth} ETH and{' '}
            {num(MODEL.vTok)} tokens, {num(MODEL.curveTokens)} tokens on the curve, graduation at {MODEL.gradEth} ETH. Live SOL, ETH and Ink
            gas prices.
          </p>

          <button className="btn btn-primary btn-block btn-lg" onClick={review} disabled={missing.length > 0}>
            {session ? 'Review launch' : 'Sign in and review'}
          </button>
          {missing.length > 0 && <p className="field-hint">Add {listJoin(missing)} to review the launch.</p>}
          <p className="review-refund">If the buy on Ink fails, the SOL goes back to your wallet.</p>
        </aside>
      </div>
    </div>
  )
}

function listJoin(a: string[]) {
  if (a.length < 2) return a.join('')
  return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]
}

export function InkAddressField() {
  const d = useDraft()
  const check = d.inkAddress ? checkInkAddress(d.inkAddress) : null
  const [info, setInfo] = useState<{ isContract: boolean; balanceEth: number; nonce: number } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setInfo(null)
    if (!check?.ok) return
    let live = true
    setBusy(true)
    const t = setTimeout(async () => {
      try {
        const i = await inkAddressInfo(check.checksummed!)
        if (live) setInfo(i)
      } catch {
        /* RPC hiccup: format check still stands */
      } finally {
        if (live) setBusy(false)
      }
    }, 350)
    return () => {
      live = false
      clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [check?.checksummed])

  return (
    <label className="field">
      <span className="field-label">Your Ink address</span>
      <input
        className={'mono' + (check ? (check.ok ? ' is-good' : ' is-bad') : '')}
        value={d.inkAddress}
        placeholder="0x… from MetaMask, Rabby, Kraken Wallet or any EVM wallet"
        spellCheck={false}
        autoComplete="off"
        onChange={(e) => setDraft({ inkAddress: e.target.value.trim() })}
        onBlur={() => check?.ok && check.checksummed !== d.inkAddress && setDraft({ inkAddress: check.checksummed! })}
      />
      {!check && <span className="field-hint">The opening buy and your creator fees arrive here, on Ink.</span>}
      {check && !check.ok && <span className="field-hint is-bad">{check.reason}</span>}
      {check?.ok && busy && <span className="field-hint">Checking the address on Ink…</span>}
      {check?.ok && info && !info.isContract && (
        <span className="field-hint is-good">
          Valid Ink address.{' '}
          {info.nonce > 0
            ? `${info.nonce} transactions on Ink, ${info.balanceEth.toFixed(4)} ETH.`
            : 'New on Ink, which is fine: tokens can still arrive.'}
        </span>
      )}
      {check?.ok && info?.isContract && (
        <span className="field-hint is-warn">
          This address is a contract on Ink. Use it only if that contract can hold and send tokens.
        </span>
      )}
    </label>
  )
}
