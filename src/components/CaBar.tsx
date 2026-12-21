import { useState } from 'react'
import { CONFIG } from '../config'
import { useOwn } from '../lib/own'
import { usd, pct } from '../lib/format'
import { tone } from './Live'

/** Contract address bar for $INKWELL. Renders nothing until the CA is set in config.ts. */
export function CaBar() {
  const own = useOwn()
  const [copied, setCopied] = useState(false)
  if (!CONFIG.ca) return null
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONFIG.ca)
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {
      /* ignore */
    }
  }
  return (
    <div className="ca-bar">
      <span className="ca-bar-t">${CONFIG.ticker}</span>
      <button className="ca-bar-addr mono" onClick={copy} title="Copy contract address">
        {copied ? 'Copied' : CONFIG.ca}
      </button>
      {own?.mcap != null && (
        <span className="ca-bar-mc tnum">
          {usd(own.mcap)} <span className={tone(own.ch24)}>{pct(own.ch24)}</span>
        </span>
      )}
      <a className="ca-bar-link" href={CONFIG.pumpUrl || `https://pump.fun/coin/${CONFIG.ca}`} target="_blank" rel="noreferrer">
        pump.fun
      </a>
    </div>
  )
}
