export interface Media {
  url: string
  width: number
  height: number
  alt?: string
}

export interface Section {
  heading: string
  body: string
}

export interface Project {
  slug: string
  title: string
  subtitle: string
  year: string
  client: string
  role: string
  services: string[]
  excerpt: string
  /** Hex colour of the project's light — tints the backdrop and small details. */
  accent: string
  cover: Media
  /** [0] full width, [1] + [2] side by side. */
  gallery: Media[]
  sections: Section[]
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
  email: string
  url: string
  year: string
  socials: SocialLink[]
}
