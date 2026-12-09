/** Static content for the About page (also used by /about.md). Edit freely. */
export const about = {
  statement: 'I build websites that move — calmly, precisely, with a little light leaking through.',
  bio: [
    'I am an independent design engineer working between design and code. For the past nine years I have partnered with studios, agencies and brands to turn ambitious design into fast, accessible, unmistakably alive websites.',
    'My work sits where WebGL, motion and editorial layout meet. I usually lead the front end — architecture, animation, interaction, CMS — and I care as much about the 60th frame as the first impression.',
  ],
  availability: 'Booking projects from February 2027',
  capabilities: [
    { title: 'Creative development', items: ['Concept prototypes', 'Interactive storytelling', 'Campaign microsites', 'Art-directed portfolios'] },
    { title: 'WebGL & shaders', items: ['Three.js / OGL / regl', 'Custom GLSL', 'DOM-mirrored WebGL', 'Post-processing'] },
    { title: 'Motion & interaction', items: ['GSAP choreography', 'Page transitions', 'Scroll & drag systems', 'Micro-interactions'] },
    { title: 'Front-end architecture', items: ['Nuxt / Vue / Astro', 'Headless CMS', 'Performance budgets', 'Accessibility'] },
  ],
  clients: [
    'Lumen Festival', 'Halcyon Records', 'Nordvik Type', 'Atelier Mori', 'Maison Ilse',
    'Tidewater', 'Helix Research', 'Ember & Ash', 'Studio Nattlys', 'Field & Form', 'Plain Sight', 'Atelier Verre',
  ],
  recognition: [
    { name: 'Awwwards — Site of the Day', count: 18 },
    { name: 'FWA — of the Day', count: 12 },
    { name: 'CSS Design Awards', count: 9 },
    { name: 'Awwwards — Developer Award', count: 7 },
    { name: 'Webby Awards', count: 2 },
    { name: 'Lovie Awards', count: 1 },
  ],
  process: [
    { title: 'Listen', body: 'Workshops with the design team to understand the idea behind the layouts, not just the layouts.' },
    { title: 'Prototype', body: 'Fast, rough prototypes of the riskiest interactions, so we decide with real motion, not mood boards.' },
    { title: 'Build', body: 'A production front end with a performance budget, a real CMS and progressive enhancement from day one.' },
    { title: 'Polish', body: 'Weeks of tuning curves, timings and edge cases — the part that makes a site feel inevitable.' },
  ],
} as const
