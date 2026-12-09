import type { SiteInfo } from '../../shared/types'

export default defineEventHandler(async (event) => {
  const site = useRuntimeConfig(event).public.site as SiteInfo
  setHeader(event, 'content-type', 'text/plain; charset=utf-8')
  return llmsTxt(event, await getProjects(), site)
})
