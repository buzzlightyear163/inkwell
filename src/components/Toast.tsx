import { useSyncExternalStore } from 'react'

type T = { id: number; text: string }
let toasts: T[] = []
const subs = new Set<() => void>()
let n = 0

export function toast(text: string) {
  const t = { id: ++n, text }
  toasts = [...toasts, t]
  subs.forEach((f) => f())
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== t.id)
    subs.forEach((f) => f())
  }, 4200)
}

export function Toasts() {
  const list = useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => toasts,
    () => toasts,
  )
  return (
    <div className="toasts" role="status" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className="toast">
          {t.text}
        </div>
      ))}
    </div>
  )
}
