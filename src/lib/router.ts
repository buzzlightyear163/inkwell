import { useSyncExternalStore } from 'react'

const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
if (typeof window !== 'undefined') window.addEventListener('popstate', emit)

export function navigate(to: string) {
  if (to === location.pathname + location.search + location.hash) return
  const keep = new URLSearchParams(location.search).get('look')
  const url = new URL(to, location.origin)
  if (keep && !url.searchParams.has('look')) url.searchParams.set('look', keep)
  history.pushState(null, '', url.pathname + url.search + url.hash)
  emit()
  if (!url.hash) window.scrollTo({ top: 0 })
  else requestAnimationFrame(() => document.querySelector(url.hash)?.scrollIntoView({ block: 'start' }))
}

export function usePath(): string {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => location.pathname,
    () => '/',
  )
}

export function linkProps(to: string) {
  return {
    href: to,
    onClick: (e: React.MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      e.preventDefault()
      navigate(to)
    },
  }
}
