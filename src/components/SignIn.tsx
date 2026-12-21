import { useEffect, useState, useSyncExternalStore } from 'react'
import { WALLETS, getProvider, signIn, type WalletId } from '../lib/wallet'

let isOpen = false
let after: (() => void) | null = null
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

export function openSignIn(then?: () => void) {
  isOpen = true
  after = then ?? null
  emit()
}
function close() {
  isOpen = false
  emit()
}

export function SignInModal() {
  const open = useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => isOpen,
    () => false,
  )
  const [busy, setBusy] = useState<WalletId | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [, force] = useState(0)

  useEffect(() => {
    if (!open) return
    setError(null)
    // wallets inject late on some browsers
    const t = setTimeout(() => force((n) => n + 1), 400)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!open) return null

  const go = async (id: WalletId) => {
    setBusy(id)
    setError(null)
    try {
      await signIn(id)
      close()
      after?.()
    } catch (e: any) {
      const msg = String(e?.message || e)
      setError(/reject|denied|cancel/i.test(msg) ? 'You closed the request in your wallet. Nothing was signed.' : msg)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="modal-wrap" role="dialog" aria-modal="true" aria-labelledby="signin-title">
      <div className="scrim" onClick={close} />
      <div className="modal">
        <div className="modal-head">
          <h2 id="signin-title">Sign in with Solana</h2>
          <button className="icon-btn" onClick={close} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <p className="modal-lead">
          Your wallet will show a short sign-in text. Signing it proves the address is yours. It is not a transaction: it costs nothing and
          moves no funds.
        </p>
        <div className="wallet-list">
          {WALLETS.map((w) => {
            const installed = !!getProvider(w.id)
            if (!installed) {
              const mobile = /android|iphone|ipad/i.test(navigator.userAgent)
              return (
                <a
                  key={w.id}
                  className="wallet-row"
                  href={mobile ? w.deeplink(location.href) : w.install}
                  target={mobile ? undefined : '_blank'}
                  rel="noreferrer"
                >
                  <WalletGlyph id={w.id} />
                  <span className="wallet-name">{w.name}</span>
                  <span className="wallet-meta">{mobile ? 'Open in app' : 'Install'}</span>
                </a>
              )
            }
            return (
              <button key={w.id} className="wallet-row" onClick={() => go(w.id)} disabled={!!busy}>
                <WalletGlyph id={w.id} />
                <span className="wallet-name">{w.name}</span>
                <span className="wallet-meta">{busy === w.id ? 'Check your wallet' : 'Detected'}</span>
              </button>
            )
          })}
        </div>
        {error && <p className="form-error">{error}</p>}
        <details className="sign-preview">
          <summary>What you will sign</summary>
          <pre>{`<this site> wants you to sign in with your Solana account:
<your address>

Sign in to INKWELL.
This is a signature, not a transaction. It costs nothing and moves no funds.`}</pre>
        </details>
      </div>
    </div>
  )
}

function WalletGlyph({ id }: { id: WalletId }) {
  if (id === 'phantom')
    return (
      <svg className="wallet-glyph" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <rect width="28" height="28" rx="7" fill="#AB9FF2" />
        <path
          d="M7 17.2c0-4.6 3.2-8.4 7.6-8.4 4 0 6.4 2.9 6.4 6.3 0 3.8-2.5 6.1-4.4 6.1-1 0-1.3-.7-1.3-.7s-.8 1-2.1 1c-1 0-1.4-.7-1.4-.7s-.9 1-2.2 1C8 21.8 7 19.8 7 17.2Z"
          fill="#fff"
        />
        <circle cx="13.2" cy="14.4" r="1.1" fill="#AB9FF2" />
        <circle cx="16.9" cy="14.4" r="1.1" fill="#AB9FF2" />
      </svg>
    )
  return (
    <svg className="wallet-glyph" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="7" fill="#FC7227" />
      <circle cx="14" cy="14" r="6.5" fill="none" stroke="#FFEF46" strokeWidth="2.6" />
      <circle cx="14" cy="14" r="2.4" fill="#FFEF46" />
    </svg>
  )
}
