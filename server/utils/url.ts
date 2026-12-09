import type { H3Event } from 'h3'

/** Join app.baseURL with a public-folder path, e.g. "images/a.webp" → "/base/images/a.webp". */
export function publicAsset(path: string) {
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path
  const base = (useRuntimeConfig().app?.baseURL as string | undefined) || '/'
  return `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
}

/** Absolute site origin, without trailing slash. Config wins, the request origin is the fallback. */
export function siteOrigin(event: H3Event) {
  const configured = (useRuntimeConfig(event).public.site?.url as string | undefined) || ''
  const origin = configured || getRequestURL(event).origin
  return origin.replace(/\/+$/, '')
}

/** Absolute URL for a site path ("/projects/x") or an already-based media URL ("/images/a.webp"). */
export function absoluteUrl(event: H3Event, path: string) {
  if (/^https?:\/\//.test(path)) return path
  const origin = siteOrigin(event)
  const base = ((useRuntimeConfig(event).app?.baseURL as string | undefined) || '/').replace(/\/+$/, '')
  const p = path.startsWith('/') ? path : `/${path}`
  // media URLs from the content layer already carry the base
  return base && p.startsWith(`${base}/`) ? `${origin}${p}` : `${origin}${base}${p}`
}
