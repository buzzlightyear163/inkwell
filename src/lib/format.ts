export function usd(n: number | null | undefined, opts: { digits?: number } = {}): string {
  if (n == null || !isFinite(n)) return '–'
  const abs = Math.abs(n)
  const d = opts.digits
  if (abs >= 1e9) return '$' + (n / 1e9).toFixed(d ?? 2) + 'B'
  if (abs >= 1e6) return '$' + (n / 1e6).toFixed(d ?? 2) + 'M'
  if (abs >= 1e3) return '$' + (n / 1e3).toFixed(d ?? 1) + 'K'
  if (abs >= 1) return '$' + n.toFixed(d ?? 2)
  if (abs === 0) return '$0'
  return '$' + n.toPrecision(3)
}

export function price(n: number | null | undefined): string {
  if (n == null || !isFinite(n)) return '–'
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function num(n: number | null | undefined, digits = 0): string {
  if (n == null || !isFinite(n)) return '–'
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function compact(n: number | null | undefined, digits = 1): string {
  if (n == null || !isFinite(n)) return '–'
  const abs = Math.abs(n)
  if (abs >= 1e9) return (n / 1e9).toFixed(digits) + 'B'
  if (abs >= 1e6) return (n / 1e6).toFixed(digits) + 'M'
  if (abs >= 1e3) return (n / 1e3).toFixed(digits) + 'K'
  return n.toFixed(abs < 10 ? 2 : 0)
}

export function pct(n: number | null | undefined, digits = 1): string {
  if (n == null || !isFinite(n)) return '–'
  const s = Math.abs(n) >= 1000 ? Math.round(n).toLocaleString('en-US') : n.toFixed(digits)
  return (n > 0 ? '+' : n < 0 ? '−' : '') + s.replace('-', '') + '%'
}

export function age(ts: number | null | undefined, now = Date.now()): string {
  if (!ts) return '–'
  const s = Math.max(0, Math.floor((now - ts) / 1000))
  if (s < 60) return s + 's'
  const m = Math.floor(s / 60)
  if (m < 60) return m + 'm'
  const h = Math.floor(m / 60)
  if (h < 48) return h + 'h'
  const d = Math.floor(h / 24)
  if (d < 60) return d + 'd'
  return Math.floor(d / 30) + 'mo'
}

export function short(addr: string, a = 4, b = 4): string {
  if (!addr) return ''
  if (addr.length <= a + b + 1) return addr
  return addr.slice(0, a) + '…' + addr.slice(-b)
}

export function eth(n: number | null | undefined, digits = 4): string {
  if (n == null || !isFinite(n)) return '–'
  return n.toFixed(digits) + ' ETH'
}

export function sym(s: string, max = 12): string {
  const clean = s.replace(/^\$+/, '')
  return clean.length > max ? clean.slice(0, max - 1) + '…' : clean
}
