import type { GL } from '~/gl'

/** The WebGL singleton, or null on the server / when WebGL2 is unavailable. */
export function useGl(): GL | null {
  if (!import.meta.client) return null
  return (useNuxtApp().$gl as GL | null | undefined) ?? null
}
