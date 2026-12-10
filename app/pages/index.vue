<script setup lang="ts">
import type { Project } from '../../shared/types'

const site = useSite()
const gl = useGl()
const { data: projects } = await useProjects()

const list = computed(() => projects.value ?? [])
/** Three copies of the list: the rail wraps, so there is always a card on both sides. */
const rail = computed(() => [...list.value, ...list.value, ...list.value])
const track = ref<HTMLElement>()
const bar = ref<HTMLElement>()
const active = ref(0)
const pad = (n: number) => String(n).padStart(2, '0')

useGlScroll(track, { axis: 'auto', key: 'home' })

/**
 * Measure one period of the rail and give the scroller a snap point per card, so it
 * always comes to rest with a project in the middle — whichever way it was thrown.
 */
let lastAxis: string | null = null
function layoutRail() {
  const t = track.value
  const n = list.value.length
  if (!gl || !t || !n) return
  const cards = [...t.children] as HTMLElement[]
  if (cards.length < n * 2) return
  const horizontal = gl.scroll.axis === 'x'
  const size = horizontal ? window.innerWidth : window.innerHeight
  const off = gl.scroll.current // the track is translated by -current

  const edge = (c: HTMLElement) => {
    const r = c.getBoundingClientRect()
    return horizontal ? r.left : r.top
  }
  const period = Math.abs(edge(cards[n]!) - edge(cards[0]!))
  if (period < 1) return

  // snap positions, folded into one period
  const points = cards.slice(0, n).map((c) => {
    const r = c.getBoundingClientRect()
    const centre = (horizontal ? r.left + r.width / 2 : r.top + r.height / 2) + off - size / 2
    return ((centre % period) + period) % period
  })
  gl.scroll.setLoop(period)
  gl.scroll.setSnapPoints(points)

  // start on the first card rather than at the seam between two copies
  if (lastAxis !== gl.scroll.axis) {
    lastAxis = gl.scroll.axis
    gl.scroll.to(points[0]!, true)
  }
}

let offLayout: (() => void) | null = null
onMounted(() => {
  if (!gl) return
  offLayout = gl.scroll.onLayout(layoutRail)
  layoutRail()
})
onBeforeUnmount(() => {
  offLayout?.()
  offLayout = null
})

usePageSeo(() => ({
  title: `${site.name} — ${site.role}`,
  description: site.tagline,
  path: '/',
}))
useHead({
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: site.name,
      jobTitle: site.role,
      email: `mailto:${site.email}`,
      address: { '@type': 'PostalAddress', addressLocality: site.location },
      sameAs: site.socials.map((s) => s.url),
    }),
  }],
})

// Track the card nearest the centre: counter, progress line and the backdrop's colour.
let lastAccent = ''
useGlFrame((f) => {
  const t = track.value
  if (!gl || !t) return
  const cards = t.children
  const W = window.innerWidth
  const H = window.innerHeight
  let best = 0
  let bestD = Infinity
  for (let i = 0; i < cards.length; i++) {
    // the planes already measured these this frame — no layout read of our own
    const r = gl.planes.get(cards[i]!)?.rect
    if (!r) continue
    const d = f.axis === 'x' ? Math.abs(r.x + r.w / 2 - W / 2) : Math.abs(r.y + r.h / 2 - H / 2)
    if (d < bestD) {
      bestD = d
      best = i
    }
  }
  if (best !== active.value) active.value = best % list.value.length
  if (bar.value) bar.value.style.transform = `scaleX(${(0.04 + 0.96 * gl.scroll.progress).toFixed(4)})`
  const accent = list.value[active.value]?.accent ?? ''
  if (accent && accent !== lastAccent) {
    lastAccent = accent
    gl.backdrop.set(accent, 1, 0.5)
  }
})
onBeforeUnmount(() => gl?.backdrop.set(null))

let busy = false
async function open(p: Project, el: HTMLElement, label: HTMLElement | null) {
  if (busy) return
  busy = true
  try {
    if (gl) await gl.flyFrom(el, label)
    await navigateTo(`/projects/${p.slug}`)
  } finally {
    busy = false
  }
}
</script>

<template>
  <main data-page class="select-none">
    <h1 class="sr-only">{{ site.name }} — {{ site.role }}. {{ site.tagline }}</h1>

    <div class="rail">
      <div ref="track" class="rail__track will-change-transform">
        <RailCard
          v-for="(p, i) in rail"
          :key="`${p.slug}-${i}`"
          :project="p"
          :index="i"
          @open="open"
        />
      </div>
    </div>

    <div class="hud t-label" aria-hidden="true">
      <span class="rise mute" style="--d: 0.6s">Scroll or drag</span>
      <span class="rise hud__bar" style="--d: 0.7s"><span ref="bar" /></span>
      <span class="rise num" style="--d: 0.8s; justify-self: end">
        <span>{{ pad(active + 1) }}</span><span class="mute"> / {{ pad(list.length) }}</span>
      </span>
    </div>

    <SiteFooter class="home__footer" />
  </main>
</template>
