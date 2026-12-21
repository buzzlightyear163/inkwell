import { useSyncExternalStore } from 'react'

export type Ticket = {
  id: string
  kind: 'launch' | 'buy'
  createdAt: number
  status: 'ready'
  wallet: string
  inkAddress: string
  sol: number
  totalSol: number
  ethIn: number
  tokens: number
  pctSupply: number | null
  mcapAfterUsd: number | null
  solUsd: number
  ethUsd: number
  launch?: {
    name: string
    ticker: string
    image: string | null
    description: string
    venue: 'hookit' | 'inkypump'
    x: string
    telegram: string
    website: string
  }
  coin?: { symbol: string; name: string; token: string; pool: string; image: string | null; dex: string }
}

const KEY = 'inkwell.tickets.v1'
let all: Ticket[] = load()
const subs = new Set<() => void>()

function load(): Ticket[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // storage full: drop pictures from older tickets and retry
    all = all.map((t, i) => (i > 2 && t.launch ? { ...t, launch: { ...t.launch, image: null } } : t))
    try {
      localStorage.setItem(KEY, JSON.stringify(all))
    } catch {
      /* give up quietly */
    }
  }
  subs.forEach((f) => f())
}

export function addTicket(t: Omit<Ticket, 'id' | 'createdAt' | 'status'>): Ticket {
  const ticket: Ticket = { ...t, id: Math.random().toString(36).slice(2, 10), createdAt: Date.now(), status: 'ready' }
  all = [ticket, ...all].slice(0, 40)
  save()
  return ticket
}

export function removeTicket(id: string) {
  all = all.filter((t) => t.id !== id)
  save()
}

export function useTickets(wallet?: string | null): Ticket[] {
  const list = useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => all,
    () => all,
  )
  return wallet ? list.filter((t) => t.wallet === wallet) : list
}

/* Ink payout address for $INKWELL holder fees, per Solana wallet */
const PKEY = 'inkwell.payout.v1'
export function getPayout(wallet: string): string {
  try {
    return JSON.parse(localStorage.getItem(PKEY) || '{}')[wallet] || ''
  } catch {
    return ''
  }
}
export function setPayout(wallet: string, addr: string) {
  try {
    const m = JSON.parse(localStorage.getItem(PKEY) || '{}')
    m[wallet] = addr
    localStorage.setItem(PKEY, JSON.stringify(m))
  } catch {
    /* ignore */
  }
}
