export interface Media {
  url: string
  width: number
  height: number
  alt?: string
}

export type Block =
  | { type: 'text'; heading?: string; body: string }
  | { type: 'image'; layout: 'full' | 'pair' | 'offset'; images: Media[]; caption?: string }
  | { type: 'stats'; items: { value: string; label: string }[] }
  | { type: 'quote'; text: string; author: string }

export interface Credit {
  role: string
  name: string
}

export interface Project {
  slug: string
  title: string
  subtitle?: string
  year: string
  client: string
  role: string
  tags: string[]
  stack: string[]
  excerpt: string
  /** Hex colour used for small details on the project page. */
  accent: string
  cover: Media
  gallery: Media[]
  blocks: Block[]
  credits: Credit[]
  awards: string[]
  live?: string
}

export interface SocialLink {
  label: string
  url: string
}

export interface SiteInfo {
  name: string
  role: string
  tagline: string
  location: string
  timezone: string
  email: string
  url: string
  socials: SocialLink[]
}
