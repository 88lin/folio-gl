import type { Media, Project } from '../../shared/types'
import { localProjects } from '../data/projects'

/**
 * Content source.
 *  - No NUXT_DATO_TOKEN → local content in server/data/projects.ts (default).
 *  - With a token        → DatoCMS. Create a sortable model "project" with fields:
 *      slug, title, subtitle, year, client, role, excerpt (text), accent (string, hex),
 *      tags (JSON array), stack (JSON array), awards (JSON array), live (string),
 *      cover (single asset), gallery (asset gallery)
 *    Blocks and credits are generated from the gallery when the CMS has none.
 */
const QUERY = /* GraphQL */ `
  query Projects {
    allProjects(orderBy: position_ASC, first: 100) {
      slug title subtitle year client role excerpt accent tags stack awards live
      cover { url width height alt }
      gallery { url width height alt }
    }
  }
`

const resolveMedia = (m: Media): Media => ({ ...m, url: publicAsset(m.url) })

function resolveProject(p: Project): Project {
  const map = new Map<string, Media>()
  const r = (m: Media) => {
    let out = map.get(m.url)
    if (!out) {
      out = resolveMedia(m)
      map.set(m.url, out)
    }
    return out
  }
  return {
    ...p,
    cover: r(p.cover),
    gallery: p.gallery.map(r),
    blocks: p.blocks.map((b) => (b.type === 'image' ? { ...b, images: b.images.map(r) } : b)),
  }
}

type DatoProject = Omit<Project, 'blocks' | 'credits'> & Partial<Pick<Project, 'blocks' | 'credits'>>

function fromDato(p: DatoProject): Project {
  const img = (m: Media): Media => ({ ...m, url: `${m.url}?auto=format&w=2000` })
  const gallery = (p.gallery ?? []).map(img)
  const blocks: Project['blocks'] = p.blocks ?? [
    { type: 'text', heading: 'Overview', body: p.excerpt },
    ...(gallery[0] ? [{ type: 'image' as const, layout: 'full' as const, images: [gallery[0]] }] : []),
    ...(gallery[1] && gallery[2] ? [{ type: 'image' as const, layout: 'pair' as const, images: [gallery[1], gallery[2]] }] : []),
    ...(gallery[3] ? [{ type: 'image' as const, layout: 'offset' as const, images: [gallery[3]] }] : []),
  ]
  return {
    ...p,
    tags: p.tags ?? [],
    stack: p.stack ?? [],
    awards: p.awards ?? [],
    accent: p.accent || '#ff5a1f',
    cover: img(p.cover),
    gallery,
    blocks,
    credits: p.credits ?? [],
  }
}

async function fetchProjects(): Promise<Project[]> {
  const { datoToken } = useRuntimeConfig()
  if (!datoToken) return localProjects.map(resolveProject)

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
