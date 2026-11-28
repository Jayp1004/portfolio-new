import { useSyncExternalStore } from 'react'
import { isSplashDone, subscribeSplash } from '../splash'

/**
 * False while the splash is up. Hydration-safe: the server snapshot, which the hydrating render also
 * uses, is false, so the prerendered markup always matches; React then re-renders with the real value.
 */
export function useSplashDone(): boolean {
  return useSyncExternalStore(subscribeSplash, isSplashDone, () => false)
}
