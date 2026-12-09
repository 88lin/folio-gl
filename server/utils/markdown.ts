import type { H3Event } from 'h3'
import type { Project, SiteInfo } from '../../shared/types'
import { about } from '../../shared/about'

const url = (event: H3Event, path: string) => absoluteUrl(event, path)

export function homeMarkdown(event: H3Event, projects: Project[], site: SiteInfo) {
  return [
    `# ${site.name} — ${site.role}`,
    '',
    site.tagline,
    '',
    '## Selected work',
    ...projects.map((p) => `- [${p.title}](${url(event, `/projects/${p.slug}.md`)}) (${p.year}): ${p.excerpt}`),
    '',
    `- [Index of all work](${url(event, '/work.md')})`,
    `- [About](${url(event, '/about.md')})`,
    `- Contact: ${site.email}`,
  ].join('\n')
}

export function workMarkdown(event: H3Event, projects: Project[]) {
  return [
    '# Index',
    '',
    '| Project | Client | Year | Services |',
    '| --- | --- | --- | --- |',
    ...projects.map((p) => `| [${p.title}](${url(event, `/projects/${p.slug}.md`)}) | ${p.client} | ${p.year} | ${p.services.join(', ')} |`),
  ].join('\n')
}

export function projectMarkdown(event: H3Event, p: Project) {
  const lines: string[] = [`# ${p.title}${p.subtitle ? ` — ${p.subtitle}` : ''}`, '', p.excerpt, '']
  lines.push(`- Client: ${p.client}`, `- Year: ${p.year}`, `- Role: ${p.role}`)
  if (p.services.length) lines.push(`- Services: ${p.services.join(', ')}`)
  if (p.live) lines.push(`- Live: ${p.live}`)
  lines.push('', `![${p.cover.alt || p.title}](${url(event, p.cover.url)})`, '')
  for (const s of p.sections) lines.push(`## ${s.heading}`, '', s.body, '')
  for (const m of p.gallery) lines.push(`![${m.alt || ''}](${url(event, m.url)})`)
  lines.push('', `[← All work](${url(event, '/work.md')})`)
  return lines.join('\n')
}

export function aboutMarkdown(site: SiteInfo) {
  return [
    `# About ${site.name}`,
    '',
    about.statement,
    '',
    ...about.bio.flatMap((p) => [p, '']),
    `Availability: ${about.availability}`,
    '',
    `Services: ${about.services.join(', ')}`,
    '',
    `Clients: ${about.clients.join(', ')}`,
    '',
    `Recognition: ${about.recognition.join(', ')}`,
    '',
    `Contact: ${site.email}`,
  ].join('\n')
}

export function llmsTxt(event: H3Event, projects: Project[], site: SiteInfo) {
  return [
    `# ${site.name}`,
    `> ${site.name}, ${site.role.toLowerCase()} based in ${site.location}. ${site.tagline} The site is rendered with WebGL, so every page is also available as Markdown: append .md to any URL or send \`Accept: text/markdown\`.`,
    '',
    '## Work',
    ...projects.map((p) => `- [${p.title}](${url(event, `/projects/${p.slug}.md`)}): ${p.excerpt}`),
    '',
    '## Site',
    `- [Home](${url(event, '/index.md')})`,
    `- [Index](${url(event, '/work.md')})`,
    `- [About](${url(event, '/about.md')})`,
    '',
    '## Contact',
    `- ${site.email}`,
  ].join('\n')
}
