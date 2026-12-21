import { makeOwnTokenStore, usePoller } from './data'
import { CONFIG } from '../config'

export const ownStore = makeOwnTokenStore(CONFIG.ca)
export function useOwn() {
  const s = usePoller(ownStore)
  return CONFIG.ca ? (s.data ?? null) : null
}
