import type { Media, Project } from '../../shared/types'
import { localProjects } from '../data/projects'

/**
 * Content source.
 *  - No NUXT_DATO_TOKEN → local content in server/data/projects.ts (default).
 *  - With a token        → DatoCMS. Create a sortable model "project" with fields:
 *      slug, title, subtitle, year, client, role, excerpt (text), accent (hex string),
 *      services (JSON array), sections (JSON array of { heading, body }), live (string),
 *      cover (single asset), gallery (asset gallery: 1 wide + 1 tall)
 */
const QUERY = /* GraphQL */ `
  query Projects {
    allProjects(orderBy: position_ASC, first: 100) {
      slug title subtitle year client role excerpt accent services sections live
      cover { url width height alt }
      gallery { url width height alt }
    }
  }
`

const local = (m: Media): Media => ({ ...m, url: publicAsset(m.url), video: m.video ? publicAsset(m.video) : undefined })
const remote = (m: Media): Media => ({ ...m, url: `${m.url}?auto=format&w=1800` })

type DatoProject = Partial<Project> & Pick<Project, 'slug' | 'title' | 'cover'>

function fromDato(p: DatoProject): Project {
  return {
    slug: p.slug,
    title: p.title,
    subtitle: p.subtitle ?? '',
    year: p.year ?? '',
    client: p.client ?? '',
    role: p.role ?? '',
    services: Array.isArray(p.services) ? p.services : [],
    excerpt: p.excerpt ?? '',
    accent: p.accent || '#9aa3b5',
    cover: remote(p.cover),
    gallery: (p.gallery ?? []).map(remote),
    sections: Array.isArray(p.sections) ? p.sections : [],
    live: p.live || undefined,
  }
}

async function fetchProjects(): Promise<Project[]> {
  const { datoToken } = useRuntimeConfig()
  if (!datoToken) {
    return localProjects.map((p) => ({ ...p, cover: local(p.cover), gallery: p.gallery.map(local) }))
  }
  const res = await $fetch<{ data: { allProjects: DatoProject[] } }>('https://graphql.datocms.com/', {
    method: 'POST',
    headers: { Authorization: `Bearer ${datoToken}` },
    body: { query: QUERY },
  })
  return res.data.allProjects.map(fromDato)
}

export const getProjects = defineCachedFunction(fetchProjects, {
  name: 'projects',
  maxAge: 60,
  getKey: () => 'all',
})

export async function getProject(slug: string) {
  return (await getProjects()).find((p) => p.slug === slug) ?? null
}
