export default defineEventHandler(async (event) => {
  const projects = await getProjects()
  const paths = ['/', '/work', '/about', ...projects.map((p) => `/projects/${p.slug}`)]
  const today = new Date().toISOString().slice(0, 10)
  const body = paths
    .map((p) => `  <url><loc>${absoluteUrl(event, p)}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')
  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`
})
