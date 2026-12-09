import type { SiteInfo } from '../../shared/types'

/**
 * Every page also answers as Markdown — `/projects/x.md` or `Accept: text/markdown`.
 * The visual site is a WebGL canvas; this is what crawlers and LLMs read.
 */
export default defineEventHandler(async (event) => {
  const reqUrl = getRequestURL(event)
  const base = ((useRuntimeConfig(event).app?.baseURL as string | undefined) || '/').replace(/\/+$/, '')
  let path = reqUrl.pathname
  if (base && path.startsWith(base)) path = path.slice(base.length) || '/'
  if (path.startsWith('/api') || path.startsWith('/_') || path.startsWith('/images')) return

  const accept = getHeader(event, 'accept') ?? ''
  const wantsMd = path.endsWith('.md') || /(^|,)\s*text\/markdown/.test(accept)
  if (!wantsMd) return

  path = path.replace(/\.md$/, '').replace(/\/index$/, '/').replace(/\/+$/, '') || '/'
  const site = useRuntimeConfig(event).public.site as SiteInfo

  let md: string | null = null
  if (path === '/') md = homeMarkdown(event, await getProjects(), site)
  else if (path === '/work') md = workMarkdown(event, await getProjects())
  else if (path === '/about') md = aboutMarkdown(site)
  else {
    const slug = path.match(/^\/projects\/([^/]+)$/)?.[1]
    const project = slug ? await getProject(slug) : null
    if (project) md = projectMarkdown(event, project)
  }
  if (!md) return

  setHeader(event, 'content-type', 'text/markdown; charset=utf-8')
  setHeader(event, 'vary', 'Accept')
  return md
})
