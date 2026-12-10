import type { Project } from '../../shared/types'

/**
 * Local content. Image paths are relative to /public and get the app base URL
 * prepended in server/utils/cms.ts. Order here = order on the site.
 * Every project has: cover (1800×1232) + cover.mp4 (6 s loop, 1200×822, a light sweeping
 * over the still), gallery[0] wide (1920×1097), gallery[1] tall (1100×1336).
 */
const cover = (slug: string, alt: string) => ({ url: `images/${slug}/cover.webp`, width: 1800, height: 1232, alt, video: `images/${slug}/cover.mp4` })
const wide = (slug: string, alt: string) => ({ url: `images/${slug}/01.webp`, width: 1920, height: 1097, alt })
const tall = (slug: string, alt: string) => ({ url: `images/${slug}/02.webp`, width: 1100, height: 1336, alt })

export const localProjects: Project[] = [
  {
    slug: 'lumen-atlas',
    title: 'Lumen Atlas',
    subtitle: '城市灯光节夜间地图',
    year: '2026',
    client: 'Lumen Festival',
    role: 'Lead developer',
    services: ['WebGL', 'Interactive map', 'Nuxt'],
    excerpt: 'A night map for a city-wide light festival — forty-two installations, one quiet field of light.',
    accent: '#e4a35c',
    cardRatio: 1,
    focus: { x: 0.68, y: 0.5 },
    cover: cover('lumen-atlas', 'An amber glass sphere resting on a slab of slate'),
    gallery: [
      wide('lumen-atlas', 'The amber sphere on a long slate plinth'),
      tall('lumen-atlas', 'Three small amber spheres on stepped stone'),
    ],
    sections: [
      { heading: 'Brief', body: 'Visitors needed one place to plan an evening across forty-two installations — on a crowded street, at night, on a phone held in one hand.' },
      { heading: 'Approach', body: 'The city is drawn as a dark field and every installation glows on it. Light gathers where you pan, so the map becomes a preview of the night ahead.' },
      { heading: 'Result', body: '380,000 visitors used the map during festival week. Sessions ran three times longer than with the previous year’s printed guide.' },
    ],
  },
  {
    slug: 'halcyon-records',
    title: 'Halcyon Records',
    subtitle: '独立唱片厂牌官网',
    year: '2026',
    client: 'Halcyon Records',
    role: 'Front-end & motion',
    services: ['Audio-reactive', 'GSAP', 'Headless CMS'],
    excerpt: 'Home for an independent label whose records are patient and quiet — and a site that waits for you.',
    accent: '#4f7dff',
    cardRatio: 1.6,
    focus: { x: 0.5, y: 0.55 },
    cover: cover('halcyon-records', 'A dark stone disc floating on a ring of blue light'),
    gallery: [
      wide('halcyon-records', 'An eclipse-like ring catching a single blue highlight'),
      tall('halcyon-records', 'A stack of black stones above a blue glow'),
    ],
    sections: [
      { heading: 'Brief', body: 'No autoplay, no noise. The label wanted a catalogue that feels like the moment before the needle drops.' },
      { heading: 'Approach', body: 'Each release is lit from below and wakes as the cursor comes close. The whole catalogue is a single scroll, with the eclipse ring as the label’s recurring mark.' },
      { heading: 'Result', body: 'Pre-saves for the spring release grew by 64%. The team now publishes every record through the CMS without a developer.' },
    ],
  },
  {
    slug: 'nordvik-type',
    title: 'Nordvik Type',
    subtitle: '可变字体发布站',
    year: '2025',
    client: 'Nordvik Type Foundry',
    role: 'Creative developer',
    services: ['Variable fonts', 'Canvas', 'Astro'],
    excerpt: 'A specimen for a variable display family, where every axis is a thread you can pull.',
    accent: '#3aa486',
    cardRatio: 1.9,
    cover: cover('nordvik-type', 'A ribbon of emerald silk falling through darkness'),
    gallery: [
      wide('nordvik-type', 'Folds of emerald silk under soft light'),
      tall('nordvik-type', 'A single twisted ribbon of green silk'),
    ],
    sections: [
      { heading: 'Brief', body: 'Three axes and a lot of personality. Static specimens flattened the family; the foundry wanted people to feel the letters move.' },
      { heading: 'Approach', body: 'Every specimen line is live text bound to the axes. Pulling the ribbon bends weight and width together, so the full range reads in one gesture.' },
      { heading: 'Result', body: 'Licence sales in the launch month beat the foundry’s previous three releases combined.' },
    ],
  },
  {
    slug: 'atelier-mori',
    title: 'Atelier Mori',
    subtitle: '建筑工作室作品集',
    year: '2025',
    client: 'Atelier Mori',
    role: 'Lead developer',
    services: ['Editorial layout', 'WebGL', 'Sanity'],
    excerpt: 'A slow, editorial portfolio for an architecture studio that builds with timber and daylight.',
    accent: '#d8b084',
    cardRatio: 0.85,
    cover: cover('atelier-mori', 'Timber slats and a concrete step in low light'),
    gallery: [
      wide('atelier-mori', 'Late sun pouring into a timber hall'),
      tall('atelier-mori', 'A narrow doorway of light between concrete walls'),
    ],
    sections: [
      { heading: 'Brief', body: 'Mori’s buildings are about one beam of light entering a quiet room. The portfolio had to feel like walking into one.' },
      { heading: 'Approach', body: 'Projects open from narrow slits as you scroll, like a door easing ajar. Type is set small and generous so the photographs carry the weight.' },
      { heading: 'Result', body: 'Two international competition shortlists within months — both juries mentioned the site in their first contact.' },
    ],
  },
  {
    slug: 'tidewater',
    title: 'Tidewater',
    subtitle: '海岸度假品牌体验',
    year: '2025',
    client: 'Tidewater Coastal',
    role: 'Front-end lead',
    services: ['3D', 'Storytelling', 'Nuxt'],
    excerpt: 'Twelve coastal retreats, one tide. A brand experience that moves like still water.',
    accent: '#3fb0a6',
    cover: cover('tidewater', 'A smooth black stone on dark water with teal reflections'),
    gallery: [
      wide('tidewater', 'A calm teal horizon at dusk'),
      tall('tidewater', 'Balanced stones mirrored in still water'),
    ],
    sections: [
      { heading: 'Brief', body: 'Twelve properties, twelve coastlines, one brand. Guests needed to move between places without losing the thread.' },
      { heading: 'Approach', body: 'The horizon is both navigation and transition: choosing a retreat lets the next coastline rise slowly out of the water.' },
      { heading: 'Result', body: 'Direct bookings rose 41% year on year, and time to first booking fell by a third.' },
    ],
  },
  {
    slug: 'ember-ash',
    title: 'Ember & Ash',
    subtitle: '手工陶瓷品牌电商',
    year: '2024',
    client: 'Ember & Ash',
    role: 'Developer',
    services: ['E-commerce', 'Shopify Hydrogen', 'Motion'],
    excerpt: 'A storefront for a ceramics studio — every piece fired once, sold once, lit like the end of a long firing.',
    accent: '#c96a45',
    cardRatio: 1,
    focus: { x: 0.42, y: 0.5 },
    cover: cover('ember-ash', 'A terracotta bowl on a block of black stone'),
    gallery: [
      wide('ember-ash', 'Five terracotta cups in a row on slate'),
      tall('ember-ash', 'Terracotta and black vases on a stone plinth'),
    ],
    sections: [
      { heading: 'Brief', body: 'The shop had to feel as considered as the work, without ever getting in the way of buying it.' },
      { heading: 'Approach', body: 'One image, one paragraph, one button per piece — and nothing that moves without a reason. Sold pieces dim, but stay.' },
      { heading: 'Result', body: 'The spring collection sold out in eleven hours, with a 6.8% conversion rate on mobile.' },
    ],
  },
  {
    slug: 'signal-noise',
    title: 'Signal / Noise',
    subtitle: '科技播客品牌站',
    year: '2024',
    client: 'Signal/Noise Media',
    role: 'Creative developer',
    services: ['Audio', 'WebGL', 'Next.js'],
    excerpt: 'Home of a long-form technology podcast — a few clean lines, and a lot of listening.',
    accent: '#cda450',
    cardRatio: 2.1,
    cover: cover('signal-noise', 'Parallel brass rods catching a warm light'),
    gallery: [
      wide('signal-noise', 'A single brass rod in close-up'),
      tall('signal-noise', 'Two brass rods standing on marble bases'),
    ],
    sections: [
      { heading: 'Brief', body: 'The show separates what matters from what doesn’t. The site had to do the same — and keep the player within reach.' },
      { heading: 'Approach', body: 'Episodes sit on a few parallel lines you can scrub across the whole archive. They bend gently with playback, so you always know where you are.' },
      { heading: 'Result', body: 'Average listening time on the web player went from 9 to 31 minutes per visit.' },
    ],
  },
  {
    slug: 'parallel-bloom',
    title: 'Parallel Bloom',
    subtitle: '设计研究机构年鉴',
    year: '2024',
    client: 'Parallel Bloom Institute',
    role: 'Lead developer',
    services: ['Editorial', 'Accessibility', 'Astro'],
    excerpt: 'The yearly review of a design research institute — a year of work, refracted into chapters.',
    accent: '#aeb2e6',
    cardRatio: 0.72,
    cover: cover('parallel-bloom', 'A tall crystal prism standing in the dark'),
    gallery: [
      wide('parallel-bloom', 'A crystal blade lying across black stone'),
      tall('parallel-bloom', 'Three crystal prisms of different heights'),
    ],
    sections: [
      { heading: 'Brief', body: 'The institute publishes everything it learns each year. The annual had always been a PDF that nobody finished.' },
      { heading: 'Approach', body: 'Chapters rise into a calm reading layout with real typography, full keyboard support and nothing between the reader and the text.' },
      { heading: 'Result', body: 'Readers spend fourteen minutes with the annual on average. It now ships in four languages from a single CMS.' },
    ],
  },
]
