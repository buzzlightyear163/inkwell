import { useSyncExternalStore } from 'react'
import nacl from 'tweetnacl'
import bs58 from 'bs58'

/* ------------------------------------------------------------------ */
/* Sign-in with a Solana wallet.                                       */
/* INKWELL only ever asks the wallet to sign a plain text message.     */
/* This file never builds, requests or sends a transaction.            */
/* ------------------------------------------------------------------ */

export type WalletId = 'phantom' | 'solflare'

type Provider = {
  isPhantom?: boolean
  isSolflare?: boolean
  publicKey?: { toString(): string; toBytes?(): Uint8Array } | null
  connect(opts?: unknown): Promise<unknown>
  disconnect?(): Promise<void>
  signMessage(msg: Uint8Array, display?: 'utf8'): Promise<{ signature: Uint8Array } | Uint8Array>
}

declare global {
  interface Window {
    phantom?: { solana?: Provider }
    solana?: Provider
    solflare?: Provider
  }
}

export function getProvider(id: WalletId): Provider | null {
  if (typeof window === 'undefined') return null
  if (id === 'phantom') {
    const p = window.phantom?.solana ?? (window.solana?.isPhantom ? window.solana : undefined)
    return p ?? null
  }
  return window.solflare?.isSolflare ? window.solflare : null
}

export const WALLETS: { id: WalletId; name: string; install: string; deeplink: (url: string) => string }[] = [
  {
    id: 'phantom',
    name: 'Phantom',
    install: 'https://phantom.app/download',
    deeplink: (u) => `https://phantom.app/ul/browse/${encodeURIComponent(u)}?ref=${encodeURIComponent(u)}`,
  },
  {
    id: 'solflare',
    name: 'Solflare',
    install: 'https://solflare.com/download',
    deeplink: (u) => `https://solflare.com/ul/v1/browse/${encodeURIComponent(u)}?ref=${encodeURIComponent(u)}`,
  },
]

export type Session = {
  address: string
  wallet: WalletId
  message: string
  signature: string
  signedAt: number
}

const KEY = 'inkwell.session.v1'
let session: Session | null = load()
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

function verify(s: Session): boolean {
  try {
    return nacl.sign.detached.verify(new TextEncoder().encode(s.message), bs58.decode(s.signature), bs58.decode(s.address))
  } catch {
    return false
  }
}

function load(): Session | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as Session
    if (Date.now() - s.signedAt > 7 * 864e5) return null
    return verify(s) ? s : null
  } catch {
    return null
  }
}

export function signInMessage(address: string, nonce: string, issuedAt: string): string {
  const host = typeof location !== 'undefined' ? location.host : 'inkwell'
  return [
    `${host} wants you to sign in with your Solana account:`,
    address,
    '',
    'Sign in to INKWELL.',
    'This is a signature, not a transaction. It costs nothing and moves no funds.',
    '',
    `URI: https://${host}`,
    'Version: 1',
    `Nonce: ${nonce}`,
    `Issued At: ${issuedAt}`,
  ].join('\n')
}

export async function signIn(id: WalletId): Promise<Session> {
  const p = getProvider(id)
  if (!p) throw new Error(`${id === 'phantom' ? 'Phantom' : 'Solflare'} was not found in this browser.`)
  const res: any = await p.connect()
  const pk = res?.publicKey ?? p.publicKey
  if (!pk) throw new Error('The wallet did not share an address.')
  const address = pk.toString()
  const nonce = bs58.encode(nacl.randomBytes(12))
  const message = signInMessage(address, nonce, new Date().toISOString())
  const signed = await p.signMessage(new TextEncoder().encode(message), 'utf8')
  const sigBytes = signed instanceof Uint8Array ? signed : signed.signature
  const s: Session = { address, wallet: id, message, signature: bs58.encode(sigBytes), signedAt: Date.now() }
  if (!verify(s)) throw new Error('The signature did not verify. Try again.')
  session = s
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* private mode */
  }
  emit()
  return s
}

export async function signOut() {
  const id = session?.wallet
  session = null
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
  emit()
  try {
    if (id) await getProvider(id)?.disconnect?.()
  } catch {
    /* ignore */
  }
}

export function useSession(): Session | null {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => session,
    () => session,
  )
}

export function getSession() {
  return session
}
