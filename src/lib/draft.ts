import { useSyncExternalStore } from 'react'

export type Draft = {
  name: string
  ticker: string
  description: string
  image: string | null // data URL, stays in this browser
  openSol: number
  inkAddress: string
  venue: 'hookit' | 'inkypump'
  x: string
  telegram: string
  website: string
}

const KEY = 'inkwell.draft.v1'
const EMPTY: Draft = {
  name: '',
  ticker: '',
  description: '',
  image: null,
  openSol: 0.25,
  inkAddress: '',
  venue: 'inkypump',
  x: '',
  telegram: '',
  website: '',
}

function load(): Draft {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY
  } catch {
    return EMPTY
  }
}

let draft: Draft = load()
const subs = new Set<() => void>()

export function setDraft(patch: Partial<Draft>) {
  draft = { ...draft, ...patch }
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    /* image too large for storage: keep in memory */
  }
  subs.forEach((f) => f())
}

export function resetDraft() {
  setDraft({ ...EMPTY })
}

export function useDraft(): Draft {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => draft,
    () => draft,
  )
}

export function cleanTicker(v: string) {
  return v
    .replace(/[^a-z0-9]/gi, '')
    .toUpperCase()
    .slice(0, 10)
}
