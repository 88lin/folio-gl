import type { Media, Project } from '../../shared/types'

/**
 * Local content — used when NUXT_DATO_TOKEN is not set.
 * Image paths are relative to /public/images and resolved against app.baseURL in server/utils/cms.ts.
 */
const m = (path: string, width: number, height: number, alt: string): Media => ({ url: `images/${path}`, width, height, alt })

export const localProjects: Project[] = [
  (() => {
    const gallery = [m('lumen-atlas/01.webp', 2000, 1125, "Lumen Atlas — detail 1"), m('lumen-atlas/02.webp', 1200, 1500, "Lumen Atlas — detail 2"), m('lumen-atlas/03.webp', 1200, 1500, "Lumen Atlas — detail 3"), m('lumen-atlas/04.webp', 2000, 1250, "Lumen Atlas — detail 4")]
    return {
      slug: "lumen-atlas",
      title: "Lumen Atlas",
      subtitle: "光之图谱",
      year: "2026",
      client: "Lumen Festival Copenhagen",
      role: "Lead developer · WebGL",
      tags: ["WebGL", "Interactive", "Culture"],
      stack: ["Nuxt", "Three.js", "GSAP", "Sanity"],
      excerpt: "An interactive night map for a city-wide light festival — 42 installations, one living canvas.",
      accent: '#ff7a1a',
      cover: m('lumen-atlas/cover.webp', 2000, 1250, "Lumen Atlas — cover"),
      gallery,
      blocks: [
        { type: 'text', heading: 'The brief', body: "Lumen Festival turns Copenhagen into a gallery after dark: forty-two light installations spread across harbours, courtyards and rooftops. Printed maps couldn't keep up with a programme that changed every night, and visitors kept missing half the city." },
        { type: 'image', layout: 'full', images: [gallery[0]!] },
        { type: 'text', heading: 'Approach', body: "We built the map as a single WebGL surface. Each installation is a light source that bleeds into the streets around it, so the city literally glows where something is happening. Walking routes are drawn as threads of light, re-ranked live by distance, crowd and weather." },
        { type: 'image', layout: 'pair', images: [gallery[1]!, gallery[2]!] },
        { type: 'stats', items: [{ value: "42", label: "installations mapped" }, { value: "310k", label: "visits during festival week" }, { value: "4.8 min", label: "average session" }] },
        { type: 'quote', text: "It finally feels like the festival itself — not a brochure about it.", author: "Signe Holm, Artistic Director" },
        { type: 'image', layout: 'offset', images: [gallery[3]!], caption: "Lumen Atlas — production frames, 2026." },
      ],
      credits: [{ role: "Design", name: "Studio Nattlys" }, { role: "Development", name: "Alex Chen" }, { role: "3D & lighting", name: "Mika Lund" }],
      awards: ["Awwwards SOTD", "FWA of the Day", "CSSDA Best UI"],
      live: "https://example.com/lumen-atlas",
    } satisfies Project
  })(),
  (() => {
    const gallery = [m('halcyon-records/01.webp', 2000, 1125, "Halcyon Records — detail 1"), m('halcyon-records/02.webp', 1200, 1500, "Halcyon Records — detail 2"), m('halcyon-records/03.webp', 1200, 1500, "Halcyon Records — detail 3"), m('halcyon-records/04.webp', 2000, 1250, "Halcyon Records — detail 4")]
    return {
      slug: "halcyon-records",
      title: "Halcyon Records",
      subtitle: "宁静唱片",
      year: "2026",
      client: "Halcyon Records",
      role: "Front-end · Audio-reactive visuals",
      tags: ["Music", "WebGL", "E-commerce"],
      stack: ["Nuxt", "Web Audio", "GLSL", "Shopify"],
      excerpt: "An independent label's home, where every release cover breathes with its own soundtrack.",
      accent: '#56d6c8',
      cover: m('halcyon-records/cover.webp', 1600, 1600, "Halcyon Records — cover"),
      gallery,
      blocks: [
        { type: 'text', heading: 'The brief', body: "Halcyon is a small label with a big catalogue of ambient and electronic records. Their old shop treated every release like a product thumbnail; the brief was to make browsing feel like crate-digging again." },
        { type: 'image', layout: 'full', images: [gallery[0]!] },
        { type: 'text', heading: 'Approach', body: "Each cover is rendered as a living surface that reacts to the record's own audio analysis — bass swells the colour fields, hi-hats scatter light. Previews start instantly, and the cart sits inside the listening flow instead of interrupting it." },
        { type: 'image', layout: 'pair', images: [gallery[1]!, gallery[2]!] },
        { type: 'stats', items: [{ value: "+64%", label: "preview-to-cart rate" }, { value: "1,200", label: "releases migrated" }, { value: "0 ms", label: "gap between previews" }] },
        { type: 'quote', text: "People stay and listen now. That was the whole point.", author: "Jonas Varga, Label Founder" },
        { type: 'image', layout: 'offset', images: [gallery[3]!], caption: "Halcyon Records — production frames, 2026." },
      ],
      credits: [{ role: "Design", name: "Halcyon in-house" }, { role: "Development", name: "Alex Chen" }, { role: "Audio analysis", name: "Ruth Okafor" }],
      awards: ["Awwwards SOTD", "Webby Honoree"],
      live: "https://example.com/halcyon",
    } satisfies Project
  })(),
  (() => {
    const gallery = [m('nordvik-type/01.webp', 2000, 1125, "Nordvik Type — detail 1"), m('nordvik-type/02.webp', 1200, 1500, "Nordvik Type — detail 2"), m('nordvik-type/03.webp', 1200, 1500, "Nordvik Type — detail 3"), m('nordvik-type/04.webp', 2000, 1250, "Nordvik Type — detail 4")]
    return {
      slug: "nordvik-type",
      title: "Nordvik Type",
      subtitle: "北湾字体",
      year: "2025",
      client: "Nordvik Type Foundry",
      role: "Design engineering · Variable fonts",
      tags: ["Typography", "Interactive"],
      stack: ["Vue", "Canvas 2D", "OpenType.js"],
      excerpt: "A specimen site for a nine-axis variable typeface, tuned to be played like an instrument.",
      accent: '#e5402c',
      cover: m('nordvik-type/cover.webp', 2000, 1200, "Nordvik Type — cover"),
      gallery,
      blocks: [
        { type: 'text', heading: 'The brief', body: "Nordvik's new family has nine variable axes — weight, width, optical size, and six playful ones the foundry didn't want to hide in a dropdown. The specimen had to sell the typeface to designers within seconds." },
        { type: 'image', layout: 'full', images: [gallery[0]!] },
        { type: 'text', heading: 'Approach', body: "We treated the specimen like an instrument: every axis is mapped to a gesture — drag, scroll, tilt, even microphone input. Behind the playful surface there is a serious tester with OpenType feature toggles, glyph inspector and licensing." },
        { type: 'image', layout: 'pair', images: [gallery[1]!, gallery[2]!] },
        { type: 'stats', items: [{ value: "9", label: "variable axes" }, { value: "1,840", label: "glyphs" }, { value: "3x", label: "trial downloads vs. last release" }] },
        { type: 'quote', text: "Designers send us screen recordings of themselves playing with it.", author: "Ines Berg, Type Director" },
        { type: 'image', layout: 'offset', images: [gallery[3]!], caption: "Nordvik Type — production frames, 2025." },
      ],
      credits: [{ role: "Typeface", name: "Nordvik Type Foundry" }, { role: "Design", name: "Kollektiv Sør" }, { role: "Development", name: "Alex Chen" }],
      awards: ["Awwwards Developer Award", "Typewolf Site of the Day"],
      live: "https://example.com/nordvik",
    } satisfies Project
  })(),
  (() => {
    const gallery = [m('atelier-mori/01.webp', 2000, 1125, "Atelier Mori — detail 1"), m('atelier-mori/02.webp', 1200, 1500, "Atelier Mori — detail 2"), m('atelier-mori/03.webp', 1200, 1500, "Atelier Mori — detail 3"), m('atelier-mori/04.webp', 2000, 1250, "Atelier Mori — detail 4")]
    return {
      slug: "atelier-mori",
      title: "Atelier Mori",
      subtitle: "森建筑事务所",
      year: "2025",
      client: "Atelier Mori Architects",
      role: "Lead developer · CMS",
      tags: ["Architecture", "Editorial"],
      stack: ["Nuxt", "DatoCMS", "GSAP"],
      excerpt: "A quiet, slow-scrolling portfolio for a Kyoto architecture practice obsessed with arches and shadow.",
      accent: '#c8c1aa',
      cover: m('atelier-mori/cover.webp', 1500, 1875, "Atelier Mori — cover"),
      gallery,
      blocks: [
        { type: 'text', heading: 'The brief', body: "Atelier Mori designs houses around a single idea: the way light falls through an arch. They wanted a site as calm as their buildings — no carousels, no noise, just a slow walk through the work." },
        { type: 'image', layout: 'full', images: [gallery[0]!] },
        { type: 'text', heading: 'Approach', body: "The site scrolls at the pace of a walk. Photographs reveal through arch-shaped masks, and the time of day on the page follows the visitor's local sunset, tinting every image from morning grey to evening gold." },
        { type: 'image', layout: 'pair', images: [gallery[1]!, gallery[2]!] },
        { type: 'stats', items: [{ value: "26", label: "projects archived" }, { value: "2", label: "languages: EN / 日本語" }, { value: "98", label: "Lighthouse performance" }] },
        { type: 'quote', text: "It is the first website that feels like our architecture.", author: "Haruki Mori, Principal" },
        { type: 'image', layout: 'offset', images: [gallery[3]!], caption: "Atelier Mori — production frames, 2025." },
      ],
      credits: [{ role: "Design", name: "Office Hiraku" }, { role: "Development", name: "Alex Chen" }, { role: "Photography", name: "Yuna Sato" }],
      awards: ["FWA of the Day", "Awwwards Honorable Mention"],
      live: "https://example.com/mori",
    } satisfies Project
  })(),
  (() => {
    const gallery = [m('parallel-bloom/01.webp', 2000, 1125, "Parallel Bloom — detail 1"), m('parallel-bloom/02.webp', 1200, 1500, "Parallel Bloom — detail 2"), m('parallel-bloom/03.webp', 1200, 1500, "Parallel Bloom — detail 3"), m('parallel-bloom/04.webp', 2000, 1250, "Parallel Bloom — detail 4")]
    return {
      slug: "parallel-bloom",
      title: "Parallel Bloom",
      subtitle: "平行花开",
      year: "2025",
      client: "Maison Ilse Parfums",
      role: "Creative development · Campaign",
      tags: ["Campaign", "WebGL", "Branding"],
      stack: ["Three.js", "GLSL", "Astro"],
      excerpt: "A generative garden for a fragrance launch — every visitor grows a flower no one else will see.",
      accent: '#ff5fa2',
      cover: m('parallel-bloom/cover.webp', 2000, 1300, "Parallel Bloom — cover"),
      gallery,
      blocks: [
        { type: 'text', heading: 'The brief', body: "Maison Ilse launched a fragrance built on the idea that no two people smell it the same way. The campaign needed a digital piece that would make that idea tangible — and shareable." },
        { type: 'image', layout: 'full', images: [gallery[0]!] },
        { type: 'text', heading: 'Approach', body: "Visitors answer three wordless questions — a colour, a rhythm, a gesture — and grow a flower from them in real time. Each bloom is a unique shader seeded by their answers, exportable as a poster and a short loop for stories." },
        { type: 'image', layout: 'pair', images: [gallery[1]!, gallery[2]!] },
        { type: 'stats', items: [{ value: "1.2M", label: "flowers grown" }, { value: "38%", label: "shared to social" }, { value: "12", label: "markets launched" }] },
        { type: 'quote', text: "The campaign became something people made, not something they watched.", author: "Clara Ilse, Creative Director" },
        { type: 'image', layout: 'offset', images: [gallery[3]!], caption: "Parallel Bloom — production frames, 2025." },
      ],
      credits: [{ role: "Agency", name: "Atelier Verre" }, { role: "Creative development", name: "Alex Chen" }, { role: "Sound", name: "Noé Laurent" }],
      awards: ["Awwwards SOTD", "FWA of the Month", "Lovie Gold"],
      live: "https://example.com/bloom",
    } satisfies Project
  })(),
  (() => {
    const gallery = [m('tidewater/01.webp', 2000, 1125, "Tidewater — detail 1"), m('tidewater/02.webp', 1200, 1500, "Tidewater — detail 2"), m('tidewater/03.webp', 1200, 1500, "Tidewater — detail 3"), m('tidewater/04.webp', 2000, 1250, "Tidewater — detail 4")]
    return {
      slug: "tidewater",
      title: "Tidewater",
      subtitle: "潮汐居所",
      year: "2024",
      client: "Tidewater Residences",
      role: "Lead developer · Storytelling",
      tags: ["Real estate", "Interactive", "Editorial"],
      stack: ["Nuxt", "Three.js", "Storyblok"],
      excerpt: "A long-form scroll story connecting nine coastal residences along one continuous horizon line.",
      accent: '#c6a679',
      cover: m('tidewater/cover.webp', 2000, 1100, "Tidewater — cover"),
      gallery,
      blocks: [
        { type: 'text', heading: 'The brief', body: "Nine residences along a stretch of Atlantic coast, sold as one collection. The developer wanted buyers to feel the coastline as a single journey rather than nine separate listings." },
        { type: 'image', layout: 'full', images: [gallery[0]!] },
        { type: 'text', heading: 'Approach', body: "We drew one continuous horizon across the entire site. Scrolling moves you along the coast; each residence rises out of the horizon line when you reach it, with tide, light and weather driven by real data from the location." },
        { type: 'image', layout: 'pair', images: [gallery[1]!, gallery[2]!] },
        { type: 'stats', items: [{ value: "9", label: "residences, one horizon" }, { value: "+41%", label: "enquiries per visit" }, { value: "7 min", label: "median time on site" }] },
        { type: 'quote', text: "Buyers arrive already knowing which bay they want.", author: "Marta Ruiz, Sales Director" },
        { type: 'image', layout: 'offset', images: [gallery[3]!], caption: "Tidewater — production frames, 2024." },
      ],
      credits: [{ role: "Brand", name: "Field & Form" }, { role: "Development", name: "Alex Chen" }, { role: "3D", name: "Oskar Wren" }],
      awards: ["Awwwards SOTD", "CSSDA WOTD"],
      live: "https://example.com/tidewater",
    } satisfies Project
  })(),
  (() => {
    const gallery = [m('signal-noise/01.webp', 2000, 1125, "Signal / Noise — detail 1"), m('signal-noise/02.webp', 1200, 1500, "Signal / Noise — detail 2"), m('signal-noise/03.webp', 1200, 1500, "Signal / Noise — detail 3"), m('signal-noise/04.webp', 2000, 1250, "Signal / Noise — detail 4")]
    return {
      slug: "signal-noise",
      title: "Signal / Noise",
      subtitle: "信号与噪声",
      year: "2024",
      client: "Helix Research Lab",
      role: "Data visualisation · WebGL",
      tags: ["Data", "WebGL", "Editorial"],
      stack: ["Svelte", "regl", "D3"],
      excerpt: "An annual report that renders four million data points as a single, navigable field of light.",
      accent: '#86a6ff',
      cover: m('signal-noise/cover.webp', 1700, 1700, "Signal / Noise — cover"),
      gallery,
      blocks: [
        { type: 'text', heading: 'The brief', body: "Helix Research Lab publishes an annual report on four million measurements from its sensor network. Previous editions were PDFs nobody finished." },
        { type: 'image', layout: 'full', images: [gallery[0]!] },
        { type: 'text', heading: 'Approach', body: "We rendered every measurement as a point of light in a single navigable field, then wrote the report as a guided flight through it. Each chapter frames a region of the data; readers can leave the path at any time and explore on their own." },
        { type: 'image', layout: 'pair', images: [gallery[1]!, gallery[2]!] },
        { type: 'stats', items: [{ value: "4M", label: "data points rendered live" }, { value: "60 fps", label: "on mid-range laptops" }, { value: "5x", label: "report completion rate" }] },
        { type: 'quote', text: "For the first time, people outside the lab understand what we do.", author: "Dr. Amara Singh, Lab Director" },
        { type: 'image', layout: 'offset', images: [gallery[3]!], caption: "Signal / Noise — production frames, 2024." },
      ],
      credits: [{ role: "Editorial design", name: "Plain Sight" }, { role: "Development", name: "Alex Chen" }, { role: "Data", name: "Helix Research Lab" }],
      awards: ["Webby Winner", "Information is Beautiful Shortlist"],
      live: "https://example.com/signal-noise",
    } satisfies Project
  })(),
  (() => {
    const gallery = [m('ember-ash/01.webp', 2000, 1125, "Ember & Ash — detail 1"), m('ember-ash/02.webp', 1200, 1500, "Ember & Ash — detail 2"), m('ember-ash/03.webp', 1200, 1500, "Ember & Ash — detail 3"), m('ember-ash/04.webp', 2000, 1250, "Ember & Ash — detail 4")]
    return {
      slug: "ember-ash",
      title: "Ember & Ash",
      subtitle: "余烬陶器",
      year: "2024",
      client: "Ember & Ash Ceramics",
      role: "Front-end · E-commerce",
      tags: ["E-commerce", "Branding"],
      stack: ["Nuxt", "Shopify Hydrogen API", "GSAP"],
      excerpt: "A tactile online shop for a small-batch ceramics studio, where every glaze is lit like a still life.",
      accent: '#d97849',
      cover: m('ember-ash/cover.webp', 1500, 1800, "Ember & Ash — cover"),
      gallery,
      blocks: [
        { type: 'text', heading: 'The brief', body: "Ember & Ash makes ceramics in batches of twelve. Product photos on white backgrounds flattened everything that makes their glazes special: depth, texture, the way they catch light." },
        { type: 'image', layout: 'full', images: [gallery[0]!] },
        { type: 'text', heading: 'Approach', body: "Every product is shown as a lit still life you can turn with your cursor, with real-time specular highlights tuned per glaze. The shop is fully on Shopify; the WebGL layer sits on top of ordinary, accessible product pages." },
        { type: 'image', layout: 'pair', images: [gallery[1]!, gallery[2]!] },
        { type: 'stats', items: [{ value: "+52%", label: "conversion rate" }, { value: "−31%", label: "returns" }, { value: "12", label: "pieces per batch" }] },
        { type: 'quote', text: "Customers tell us the pieces look exactly like they did on screen.", author: "Lea Brandt, Founder" },
        { type: 'image', layout: 'offset', images: [gallery[3]!], caption: "Ember & Ash — production frames, 2024." },
      ],
      credits: [{ role: "Brand", name: "Ember & Ash" }, { role: "Design", name: "Studio Ovn" }, { role: "Development", name: "Alex Chen" }],
      awards: ["Awwwards Honorable Mention", "FWA of the Day"],
      live: "https://example.com/ember-ash",
    } satisfies Project
  })(),
]
