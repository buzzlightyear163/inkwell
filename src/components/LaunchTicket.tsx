import { useRef } from 'react'
import { useDraft, setDraft, cleanTicker } from '../lib/draft'
import { usePrices, useInk } from '../lib/data'
import { dryRun, checkInkAddress } from '../lib/curve'
import { compact, usd, num } from '../lib/format'
import { navigate } from '../lib/router'

const PRESETS = [0, 0.1, 0.25, 0.5, 1]

export function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Pick an image file (PNG, JPG, GIF or WebP).'))
    if (file.size > 4 * 1024 * 1024) return reject(new Error('Keep the picture under 4 MB.'))
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      // square crop, 512px, keeps the draft small
      const s = Math.min(img.width, img.height)
      const c = document.createElement('canvas')
      c.width = c.height = 512
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 512, 512)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/webp', 0.86))
    }
    img.onerror = () => reject(new Error('That file could not be read as an image.'))
    img.src = url
  })
}

export function LaunchTicket() {
  const d = useDraft()
  const prices = usePrices().data
  const ink = useInk().data
  const file = useRef<HTMLInputElement>(null)
  const run = prices ? dryRun(d.openSol, prices.sol, prices.eth, ink?.gasPriceGwei ?? 0.001) : null
  const addr = d.inkAddress ? checkInkAddress(d.inkAddress) : null
  const t = d.ticker || 'TICKER'

  return (
    <form
      className="ticket"
      onSubmit={(e) => {
        e.preventDefault()
        navigate('/launch')
      }}
      aria-label="New launch"
    >
      <div className="ticket-head">
        <h2 className="ticket-title">New launch</h2>
        <span className="ticket-chain">
          <span className="dot dot-live" aria-hidden="true" /> Ink mainnet
        </span>
      </div>

      <div className="ticket-id">
        <button type="button" className="pic-drop" onClick={() => file.current?.click()} aria-label="Choose a picture">
          {d.image ? <img src={d.image} alt="" /> : <span>Picture</span>}
        </button>
        <input
          ref={file}
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (f) setDraft({ image: await readImage(f).catch(() => null) })
          }}
        />
        <div className="ticket-fields">
          <label className="field">
            <span className="field-label">Name</span>
            <input value={d.name} maxLength={32} placeholder="Ink Cat" onChange={(e) => setDraft({ name: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">Ticker</span>
            <span className="input-prefix">
              <span>$</span>
              <input
                value={d.ticker}
                placeholder="INKCAT"
                onChange={(e) => setDraft({ ticker: cleanTicker(e.target.value) })}
              />
            </span>
          </label>
        </div>
      </div>

      <div className="field">
        <div className="field-row">
          <span className="field-label" id="ob-label">
            Opening buy
          </span>
          <span className="field-value">{d.openSol.toFixed(2)} SOL</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={d.openSol}
          aria-labelledby="ob-label"
          onChange={(e) => setDraft({ openSol: Number(e.target.value) })}
          style={{ ['--fill' as string]: d.openSol * 100 + '%' }}
        />
        <div className="presets" role="group" aria-label="Opening buy presets">
          {PRESETS.map((p) => (
            <button type="button" key={p} className={'preset' + (d.openSol === p ? ' is-on' : '')} onClick={() => setDraft({ openSol: p })}>
              {p === 0 ? 'None' : p}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span className="field-label">Your Ink address</span>
        <input
          className={'mono' + (addr && !addr.ok ? ' is-bad' : addr?.ok ? ' is-good' : '')}
          value={d.inkAddress}
          placeholder="0x…"
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => setDraft({ inkAddress: e.target.value.trim() })}
        />
        {addr && !addr.ok && <span className="field-hint is-bad">{addr.reason}</span>}
      </label>

      <div className="ticket-estimate" aria-live="polite">
        <div className="est-main">
          <span className="est-label">Estimated bag</span>
          <span className="est-value">
            {run && d.openSol > 0 ? `${compact(run.tokens, 1)} $${t}` : 'No opening buy'}
          </span>
        </div>
        <div className="est-sub">
          {run && d.openSol > 0 ? (
            <>
              {num(run.pctSupply * 100, 2)}% of supply for {usd(run.usdIn)}. Market cap after your buy {usd(run.mcapAfterUsd)}.
            </>
          ) : (
            <>Your coin opens at {run ? usd(run.mcapAfterUsd) : '…'} market cap with nothing bought.</>
          )}
        </div>
        <div className="est-note">Estimate from live SOL, ETH and Ink gas prices.</div>
      </div>

      <button className="btn btn-primary btn-block btn-lg" type="submit">
        Review launch
      </button>
    </form>
  )
}
