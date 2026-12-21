import { useSyncExternalStore } from 'react'

/* ------------------------------------------------------------------ */
/* Live sources (all public, free, called straight from the browser)  */
/*  - GeckoTerminal: Ink pools (network "ink")                          */
/*  - DexScreener: token logos on Ink                                   */
/*  - Ink public RPC (chain 57073): blocks, gas, address checks         */
/*  - CoinGecko: SOL and ETH in USD                                     */
/* ------------------------------------------------------------------ */

const GT = 'https://api.geckoterminal.com/api/v2'
const INK_RPCS = ['https://rpc-gel.inkonchain.com', 'https://rpc-qnd.inkonchain.com']
export const INK_CHAIN_ID = 57073
export const INK_EXPLORER = 'https://explorer.inkonchain.com'

type State<T> = { data?: T; error?: string; updated?: number; loading: boolean }

function createPoller<T>(fn: () => Promise<T>, ms: number, cacheKey?: string) {
  let state: State<T> = { loading: true }
  if (cacheKey) {
    try {
      const c = JSON.parse(localStorage.getItem(cacheKey) || 'null')
      if (c && Date.now() - c.updated < 30 * 60_000) state = { data: c.data, updated: c.updated, loading: false }
    } catch {
      /* no cache */
    }
  }
  const subs = new Set<() => void>()
  let timer: ReturnType<typeof setInterval> | undefined
  let inflight = false
  const emit = () => subs.forEach((f) => f())
  async function tick(force = false) {
    if (inflight) return
    if (!force && typeof document !== 'undefined' && document.hidden && state.data) return
    inflight = true
    try {
      const data = await fn()
      state = { data, updated: Date.now(), loading: false }
      if (cacheKey) {
        try {
          localStorage.setItem(cacheKey, JSON.stringify({ data, updated: state.updated }))
        } catch {
          /* storage full */
        }
      }
    } catch (e) {
      state = { ...state, error: e instanceof Error ? e.message : String(e), loading: false }
    } finally {
      inflight = false
      emit()
    }
  }
  return {
    subscribe(cb: () => void) {
      subs.add(cb)
      if (!timer) {
        tick(true)
        timer = setInterval(() => tick(), ms)
      }
      return () => {
        subs.delete(cb)
        if (!subs.size && timer) {
          clearInterval(timer)
          timer = undefined
        }
      }
    },
    get: () => state,
    refresh: () => tick(true),
  }
}

function usePoller<T>(p: ReturnType<typeof createPoller<T>>): State<T> {
  return useSyncExternalStore(p.subscribe, p.get, p.get)
}

async function getJSON<T = any>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, headers: { accept: 'application/json', ...(init?.headers || {}) } })
  if (!r.ok) throw new Error(`${r.status} from ${new URL(url).host}`)
  return r.json()
}

/* ----------------------------- Prices ----------------------------- */

export type Prices = { sol: number; eth: number; sol24: number | null; eth24: number | null; source: string }

async function fetchPrices(): Promise<Prices> {
  try {
    const j = await getJSON('https://api.coingecko.com/api/v3/simple/price?ids=solana,ethereum&vs_currencies=usd&include_24hr_change=true')
    return {
      sol: j.solana.usd,
      eth: j.ethereum.usd,
      sol24: j.solana.usd_24h_change ?? null,
      eth24: j.ethereum.usd_24h_change ?? null,
      source: 'CoinGecko',
    }
  } catch {
    // Fallback: GeckoTerminal on-chain prices (WSOL on Solana, WETH on Ink)
    const [s, e] = await Promise.all([
      getJSON(`${GT}/simple/networks/solana/token_price/So11111111111111111111111111111111111111112`),
      getJSON(`${GT}/simple/networks/ink/token_price/0x4200000000000000000000000000000000000006`),
    ])
    const sv = Object.values(s.data.attributes.token_prices)[0] as string
    const ev = Object.values(e.data.attributes.token_prices)[0] as string
    return { sol: Number(sv), eth: Number(ev), sol24: null, eth24: null, source: 'GeckoTerminal' }
  }
}

export const pricesStore = createPoller(fetchPrices, 60_000, 'inkwell.prices.v1')
export const usePrices = () => usePoller(pricesStore)

/* ----------------------------- Ink RPC ---------------------------- */

let rpcId = 1
export async function inkRpc<T = any>(calls: { method: string; params?: unknown[] }[]): Promise<T[]> {
  const body = JSON.stringify(calls.map((c) => ({ jsonrpc: '2.0', id: rpcId++, method: c.method, params: c.params ?? [] })))
  let lastErr: unknown
  for (const url of INK_RPCS) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body })
      if (!r.ok) throw new Error(`RPC ${r.status}`)
      const j = await r.json()
      const arr = (Array.isArray(j) ? j : [j]).sort((a: any, b: any) => a.id - b.id)
      return arr.map((x: any) => {
        if (x.error) throw new Error(x.error.message)
        return x.result
      })
    } catch (e) {
      lastErr = e
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Ink RPC unreachable')
}

export type InkStatus = {
  block: number
  blockTime: number
  txs: number
  gasPriceGwei: number
  baseFeeGwei: number | null
  latencyMs: number
  rpc: string
}

async function fetchInkStatus(): Promise<InkStatus> {
  const t0 = performance.now()
  const [gas, blk] = await inkRpc([{ method: 'eth_gasPrice' }, { method: 'eth_getBlockByNumber', params: ['latest', false] }])
  const latencyMs = Math.round(performance.now() - t0)
  return {
    block: parseInt(blk.number, 16),
    blockTime: parseInt(blk.timestamp, 16) * 1000,
    txs: Array.isArray(blk.transactions) ? blk.transactions.length : 0,
    gasPriceGwei: parseInt(gas, 16) / 1e9,
    baseFeeGwei: blk.baseFeePerGas ? parseInt(blk.baseFeePerGas, 16) / 1e9 : null,
    latencyMs,
    rpc: 'rpc-gel.inkonchain.com',
  }
}

export const inkStore = createPoller(fetchInkStatus, 3_000)
export const useInk = () => usePoller(inkStore)

/* ----------------------------- Ink board -------------------------- */

export type Coin = {
  token: string
  pool: string
  symbol: string
  name: string
  image: string | null
  dex: string
  dexId: string
  quote: string
  mcap: number | null
  liq: number | null
  vol24: number
  vol1h: number
  ch1h: number | null
  ch24: number | null
  created: number
  priceUsd: number
  priceEth: number | null
  buys24: number
  sells24: number
}

const DEX_NAMES: Record<string, string> = {
  'uniswap-v4-ink': 'Uniswap v4',
  'uniswap-v3-ink': 'Uniswap v3',
  'uniswap-v2-ink': 'Uniswap v2',
  inkyswap: 'InkySwap',
  calamari: 'Calamari',
  'reservoir-v3-ink': 'Reservoir',
  'reservoir-ink': 'Reservoir',
  'aero-slipstream-ink': 'Velodrome',
  'velodrome-slipstream-ink': 'Velodrome',
  'velodrome-ink': 'Velodrome',
}

// Majors, stables and tokenized stocks are not memecoins: keep them off the board
const MAJORS = new Set([
  'WETH',
  'ETH',
  'USDC',
  'USDC.E',
  'USDT',
  'USDT0',
  'USD₮0',
  'USDG',
  'USDE',
  'SUSDE',
  'DAI',
  'GHO',
  'FRAX',
  'CRVUSD',
  'KBTC',
  'WBTC',
  'CBBTC',
  'LBTC',
  'SOLVBTC',
  'TBTC',
  'UBTC',
  'WSTETH',
  'WEETH',
  'RETH',
  'EZETH',
  'CBETH',
  'STETH',
  'INK',
  'KRAKEN',
  'SOL',
  'WSOL',
  'USDS',
  'PYUSD',
  'EURC',
  'XAUT',
  'PAXG',
  'USDX',
  'FBTC',
  'KUSD',
  'ENA',
  'AAVE',
  'UNI',
  'LINK',
  'OP',
  'VELO',
])

function isMeme(symbol: string, mcap: number | null): boolean {
  const s = symbol.replace(/^\$+/, '').trim()
  if (!s || s === '?' || /^\[.*\]$/.test(s)) return false
  if (MAJORS.has(s.toUpperCase())) return false
  if (/^w?[A-Z]{1,6}x$/.test(s)) return false // xStocks (wSPYx, TSLAx …)
  if (mcap != null && mcap > 80_000_000) return false
  return true
}

const logoCache = new Map<string, string | null>()

function parsePools(j: any): Coin[] {
  const inc = new Map<string, any>((j.included || []).map((x: any) => [x.id, x]))
  const out: Coin[] = []
  for (const p of j.data || []) {
    const a = p.attributes
    const bt = inc.get(p.relationships?.base_token?.data?.id)?.attributes
    if (!bt) continue
    const dexId: string = p.relationships?.dex?.data?.id || ''
    const dexAttr = inc.get(dexId)?.attributes
    const quoteName =
      String(a.name || '')
        .split(' / ')[1]
        ?.split(' ')[0] || ''
    const img: string | null = bt.image_url && !String(bt.image_url).includes('missing') ? bt.image_url : null
    const mcap = a.market_cap_usd != null ? Number(a.market_cap_usd) : a.fdv_usd != null ? Number(a.fdv_usd) : null
    const tx = a.transactions?.h24 || {}
    const addr = String(bt.address).toLowerCase()
    if (img) logoCache.set(addr, img)
    out.push({
      token: addr,
      pool: a.address,
      symbol: String(bt.symbol || '?'),
      name: String(bt.name || bt.symbol || ''),
      image: img ?? logoCache.get(addr) ?? null,
      dex: DEX_NAMES[dexId] || dexAttr?.name || dexId,
      dexId,
      quote: quoteName === 'WETH' ? 'ETH' : quoteName,
      mcap,
      liq: a.reserve_in_usd != null ? Number(a.reserve_in_usd) : null,
      vol24: Number(a.volume_usd?.h24 || 0),
      vol1h: Number(a.volume_usd?.h1 || 0),
      ch1h: a.price_change_percentage?.h1 != null ? Number(a.price_change_percentage.h1) : null,
      ch24: a.price_change_percentage?.h24 != null ? Number(a.price_change_percentage.h24) : null,
      created: Date.parse(a.pool_created_at),
      priceUsd: Number(a.base_token_price_usd || 0),
      priceEth:
        quoteName === 'WETH'
          ? Number(a.base_token_price_quote_token || 0) || null
          : Number(a.base_token_price_native_currency || 0) || null,
      buys24: Number(tx.buys || 0),
      sells24: Number(tx.sells || 0),
    })
  }
  return out
}

function dedupe(list: Coin[]): Coin[] {
  const best = new Map<string, Coin>()
  for (const c of list) {
    const prev = best.get(c.token)
    if (!prev || c.vol24 > prev.vol24) best.set(c.token, c)
  }
  return [...best.values()]
}

async function fillLogos(coins: Coin[]) {
  const missing = [...new Set(coins.filter((c) => !c.image && !logoCache.has(c.token)).map((c) => c.token))].slice(0, 30)
  if (missing.length) {
    try {
      const pairs: any[] = await getJSON(`https://api.dexscreener.com/tokens/v1/ink/${missing.join(',')}`)
      for (const t of missing) logoCache.set(t, null)
      for (const p of pairs || []) {
        const a = String(p.baseToken?.address || '').toLowerCase()
        if (p.info?.imageUrl) logoCache.set(a, p.info.imageUrl)
      }
    } catch {
      /* logos are optional */
    }
  }
  for (const c of coins) if (!c.image) c.image = logoCache.get(c.token) ?? null
}

export type Board = {
  fresh: Coin[]
  trending: Coin[]
  top: Coin[]
  newLastHour: number
  newCapped: boolean
  boardVol24: number
}

async function fetchBoard(): Promise<Board> {
  const inc = 'include=base_token,dex'
  // four calls per 45 s keeps every visitor far under GeckoTerminal's public limit
  const prev = boardStore?.get().data
  const [n, t, v1, v2] = await Promise.all([
    getJSON(`${GT}/networks/ink/new_pools?${inc}`),
    getJSON(`${GT}/networks/ink/trending_pools?duration=1h&${inc}`).catch((e) => (prev ? null : Promise.reject(e))),
    getJSON(`${GT}/networks/ink/pools?sort=h24_volume_usd_desc&${inc}&page=1`).catch((e) => (prev ? null : Promise.reject(e))),
    getJSON(`${GT}/networks/ink/pools?sort=h24_volume_usd_desc&${inc}&page=2`).catch(() => ({ data: [] })),
  ])
  const freshAll = parsePools(n)
  const fresh = dedupe(freshAll.filter((c) => isMeme(c.symbol, c.mcap))).sort((a, b) => b.created - a.created)
  const trending = t ? dedupe(parsePools(t).filter((c) => isMeme(c.symbol, c.mcap))) : prev!.trending
  const top = v1
    ? dedupe([...parsePools(v1), ...parsePools(v2)].filter((c) => isMeme(c.symbol, c.mcap))).sort((a, b) => b.vol24 - a.vol24)
    : prev!.top
  const hourAgo = Date.now() - 3600_000
  const newLastHour = freshAll.filter((c) => c.created >= hourAgo).length
  const newCapped = freshAll.length > 0 && freshAll.every((c) => c.created >= hourAgo)
  const boardVol24 = top.reduce((s, c) => s + c.vol24, 0)
  await fillLogos([...fresh, ...trending, ...top])
  return { fresh, trending, top, newLastHour, newCapped, boardVol24 }
}

export const boardStore: ReturnType<typeof createPoller<Board>> = createPoller(fetchBoard, 45_000, 'inkwell.board.v1')
export const useBoard = () => usePoller(boardStore)

/* --------------------------- Address checks ----------------------- */

export async function inkAddressInfo(addr: string): Promise<{ isContract: boolean; balanceEth: number; nonce: number }> {
  const [code, bal, nonce] = await inkRpc([
    { method: 'eth_getCode', params: [addr, 'latest'] },
    { method: 'eth_getBalance', params: [addr, 'latest'] },
    { method: 'eth_getTransactionCount', params: [addr, 'latest'] },
  ])
  return {
    isContract: typeof code === 'string' && code !== '0x' && code.length > 2,
    balanceEth: Number(BigInt(bal)) / 1e18,
    nonce: parseInt(nonce, 16),
  }
}
