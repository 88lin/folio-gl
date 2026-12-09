import type { SiteInfo } from '../../shared/types'

export function useSite() {
  return useRuntimeConfig().public.site as SiteInfo
}

/** A public-folder path ("images/a.webp") prefixed with app.baseURL. */
export function useAsset(path: string) {
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path
  const base = useRuntimeConfig().app.baseURL || '/'
  return `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
}

/** Absolute origin (+ base) for SEO tags. Config wins, the request origin is the fallback. */
export function useSiteUrl() {
  const site = useSite()
  const origin = (site.url || useRequestURL().origin).replace(/\/+$/, '')
  const base = (useRuntimeConfig().app.baseURL || '/').replace(/\/+$/, '')
  return (path = '/') => {
    if (/^https?:\/\//.test(path)) return path
    const p = path.startsWith('/') ? path : `/${path}`
    return base && p.startsWith(`${base}/`) ? `${origin}${p}` : `${origin}${base}${p}`
  }
}

/** Standard SEO + social tags for a page. */
export function usePageSeo(input: () => { title: string; description: string; image?: string; path?: string }) {
  const abs = useSiteUrl()
  const site = useSite()
  const route = useRoute()
  const fallbackImage = useAsset('og.jpg')
  useHead(() => {
    const i = input()
    return {
      link: [{ rel: 'canonical', href: abs(i.path ?? route.path) }],
    }
  })
  useSeoMeta({
    title: () => input().title,
    description: () => input().description,
    ogTitle: () => input().title,
    ogDescription: () => input().description,
    ogType: 'website',
    ogSiteName: site.name,
    ogUrl: () => abs(input().path ?? route.path),
    ogImage: () => abs(input().image ?? fallbackImage),
    ogImageWidth: 1200,
    ogImageHeight: 630,
    twitterCard: 'summary_large_image',
    twitterTitle: () => input().title,
    twitterDescription: () => input().description,
    twitterImage: () => abs(input().image ?? fallbackImage),
  })
}
