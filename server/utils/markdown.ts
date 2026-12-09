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
    '| Project | Client | Year | Tags |',
    '| --- | --- | --- | --- |',
    ...projects.map((p) => `| [${p.title}](${url(event, `/projects/${p.slug}.md`)}) | ${p.client} | ${p.year} | ${p.tags.join(', ')} |`),
  ].join('\n')
}

export function projectMarkdown(event: H3Event, p: Project) {
  const lines: string[] = [`# ${p.title}${p.subtitle ? ` — ${p.subtitle}` : ''}`, '', p.excerpt, '']
  lines.push(`- Client: ${p.client}`, `- Year: ${p.year}`, `- Role: ${p.role}`)
  if (p.stack.length) lines.push(`- Stack: ${p.stack.join(', ')}`)
  if (p.awards.length) lines.push(`- Recognition: ${p.awards.join(', ')}`)
  if (p.live) lines.push(`- Live: ${p.live}`)
  lines.push('', `![${p.cover.alt || p.title}](${url(event, p.cover.url)})`, '')

  for (const b of p.blocks) {
    if (b.type === 'text') {
      if (b.heading) lines.push(`## ${b.heading}`, '')
      lines.push(b.body, '')
    } else if (b.type === 'image') {
      for (const m of b.images) lines.push(`![${m.alt || ''}](${url(event, m.url)})`)
      if (b.caption) lines.push(`*${b.caption}*`)
      lines.push('')
    } else if (b.type === 'stats') {
      lines.push(...b.items.map((i) => `- **${i.value}** ${i.label}`), '')
    } else if (b.type === 'quote') {
      lines.push(`> ${b.text}`, `> — ${b.author}`, '')
    }
  }
  if (p.credits.length) lines.push('## Credits', '', ...p.credits.map((c) => `- ${c.role}: ${c.name}`), '')
  lines.push(`[← All work](${url(event, '/work.md')})`)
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
    '## Capabilities',
    '',
    ...about.capabilities.map((c) => `- **${c.title}**: ${c.items.join(', ')}`),
    '',
    '## Recognition',
    '',
    ...about.recognition.map((r) => `- ${r.name} ×${r.count}`),
    '',
    '## Clients',
    '',
    about.clients.join(', '),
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
