import { linkProps } from '../lib/router'
import { CONFIG } from '../config'

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-line">
        <strong>Launch on Ink. Pay in SOL.</strong>
        <span>INKWELL holds no keys. Your wallet signs every launch and every buy.</span>
      </div>
      <nav className="footer-nav" aria-label="Footer">
        <a {...linkProps('/launch')}>Launch</a>
        <a {...linkProps('/board')}>Ink board</a>
        <a {...linkProps('/holders')}>Holder fees</a>
        <a {...linkProps('/docs')}>Docs</a>
        <a href="https://explorer.inkonchain.com" target="_blank" rel="noreferrer">
          Ink explorer
        </a>
        {CONFIG.x && CONFIG.x !== 'https://x.com/' && (
          <a href={CONFIG.x} target="_blank" rel="noreferrer">
            X
          </a>
        )}
      </nav>
      <p className="footer-fine">
        Board data from GeckoTerminal and DexScreener. Chain data from Ink's public RPC. Prices from CoinGecko. © 2026 INKWELL
      </p>
    </footer>
  )
}
