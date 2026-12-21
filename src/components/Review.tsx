import { useSyncExternalStore } from 'react'
import type { Coin } from '../lib/data'

export type ReviewReq = { kind: 'buy'; coin: Coin; sol: number } | { kind: 'launch' }

let req: ReviewReq | null = null
const subs = new Set<() => void>()
export function openReview(r: ReviewReq) {
  req = r
  subs.forEach((f) => f())
}
export function closeReview() {
  req = null
  subs.forEach((f) => f())
}
export function useReview() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => req,
    () => null,
  )
}

export function ReviewModal() {
  const r = useReview()
  if (!r) return null
  return null
}
