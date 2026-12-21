import { keccak_256 } from '@noble/hashes/sha3.js'
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js'

/* ------------------------------------------------------------------ */
/* Curve model used by the dry run                                     */
/* Pump-style constant-product curve, priced in ETH on Ink:            */
/*   1,000,000,000 supply, virtual reserves 1.4818 ETH / 1.073B tokens */
/*   793.1M tokens on the curve, graduates at 4.2 ETH raised           */
/*   start market cap ≈ 1.381 ETH                                       */
/* ------------------------------------------------------------------ */

export const MODEL = {
  supply: 1_000_000_000,
  vEth: 1.4818,
  vTok: 1_073_000_000,
  curveTokens: 793_100_000,
  gradEth: 4.2,
  platformFee: 0.01, // INKWELL fee on every buy and sell it routes
  routeFee: 0.003, // SOL → ETH swap and relay to Ink
  launchFeeEth: 0.0005, // Ink curve's create fee
  createGas: 420_000, // create + first buy on Ink
  solNetworkFee: 0.00001,
}

export const SPLIT = { holders: 0.5, creator: 0.3, treasury: 0.2 }

export type DryRun = {
  solIn: number
  usdIn: number
  platformSol: number
  routeSol: number
  netSol: number
  ethIn: number
  tokens: number
  pctSupply: number
  startMcapEth: number
  mcapAfterEth: number
  mcapAfterUsd: number
  avgPriceUsd: number
  curveFill: number
  launchFeeSol: number
  gasEth: number
  gasSol: number
  totalSol: number
}

export function dryRun(solIn: number, sol: number, eth: number, gasGwei: number): DryRun {
  const k = MODEL.vEth * MODEL.vTok
  const platformSol = solIn * MODEL.platformFee
  const routeSol = solIn * MODEL.routeFee
  const netSol = Math.max(0, solIn - platformSol - routeSol)
  const ethIn = (netSol * sol) / eth
  const tokens = MODEL.vTok - k / (MODEL.vEth + ethIn)
  const v = MODEL.vEth + ethIn
  const priceAfterEth = (v * v) / k
  const gasEth = (MODEL.createGas * gasGwei) / 1e9
  const launchFeeSol = (MODEL.launchFeeEth * eth) / sol
  const gasSol = (gasEth * eth) / sol
  return {
    solIn,
    usdIn: solIn * sol,
    platformSol,
    routeSol,
    netSol,
    ethIn,
    tokens,
    pctSupply: tokens / MODEL.supply,
    startMcapEth: (MODEL.vEth / MODEL.vTok) * MODEL.supply,
    mcapAfterEth: priceAfterEth * MODEL.supply,
    mcapAfterUsd: priceAfterEth * MODEL.supply * eth,
    avgPriceUsd: tokens > 0 ? (ethIn * eth) / tokens : 0,
    curveFill: ethIn / MODEL.gradEth,
    launchFeeSol,
    gasEth,
    gasSol,
    totalSol: solIn + launchFeeSol + gasSol + MODEL.solNetworkFee,
  }
}

/** Buy into a coin that already trades on an Ink pool (estimate from price and pool depth). */
export function quickBuy(solIn: number, sol: number, priceUsd: number, liqUsd: number | null) {
  const usdNet = solIn * sol * (1 - MODEL.platformFee - MODEL.routeFee)
  const side = liqUsd && liqUsd > 0 ? liqUsd / 2 : null
  const impact = side ? usdNet / (side + usdNet) : 0
  const tokens = priceUsd > 0 ? (usdNet / priceUsd) * (1 - impact) : 0
  return { usdNet, tokens, impact }
}

/* ---------------------------- Ink address ------------------------- */

export function toChecksum(addr: string): string {
  const a = addr.toLowerCase().replace(/^0x/, '')
  const hash = bytesToHex(keccak_256(utf8ToBytes(a)))
  let out = '0x'
  for (let i = 0; i < a.length; i++) out += parseInt(hash[i], 16) >= 8 ? a[i].toUpperCase() : a[i]
  return out
}

export type AddrCheck = { ok: boolean; reason?: string; checksummed?: string }

export function checkInkAddress(input: string): AddrCheck {
  const v = input.trim()
  if (!v) return { ok: false, reason: 'Enter the Ink address that should receive your bag.' }
  if (!/^0x/i.test(v)) return { ok: false, reason: 'Ink addresses start with 0x. A Solana address will not work here.' }
  if (!/^0x[0-9a-fA-F]{40}$/.test(v)) return { ok: false, reason: 'An Ink address is 0x followed by 40 characters (0–9, a–f).' }
  if (/^0x0{40}$/i.test(v)) return { ok: false, reason: 'That is the zero address. Tokens sent there are lost.' }
  const lower = v.slice(2) === v.slice(2).toLowerCase()
  const upper = v.slice(2) === v.slice(2).toUpperCase()
  const cs = toChecksum(v)
  if (!lower && !upper && cs !== v)
    return { ok: false, reason: 'The capital letters do not match the checksum. Copy the address again from your wallet.' }
  return { ok: true, checksummed: cs }
}
