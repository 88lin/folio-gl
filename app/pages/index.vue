<script setup lang="ts">
import type { Project } from '../../shared/types'

/** Positive modulo (kept local so the server bundle never pulls in three.js). */
const mod = (n: number, m: number) => ((n % m) + m) % m

const site = useSite()
const intro = useIntro()
const gl = useGl()
const { data: projects } = await useProjects()

const list = computed(() => projects.value ?? [])
/** The loop needs enough cards to cover the screen twice over — repeat short lists. */
const loopList = computed(() => {
  const l = list.value
  if (!l.length) return []
  const times = Math.max(1, Math.ceil(6 / l.length))
  return Array.from({ length: times }, (_, k) => l.map((p, i) => ({ p, i, key: `${p.slug}-${k}` }))).flat()
})

const scroller = ref<HTMLElement>()
const track = ref<HTMLElement>()
const bar = ref<HTMLElement>()
const active = ref(0)
const current = computed<Project | undefined>(() => list.value[active.value] ?? list.value[0])
const pad = (n: number) => String(n).padStart(2, '0')

useGlScroll(scroller, { axis: 'auto', loop: true })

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

// ── infinite rail layout (desktop) ──
let items: HTMLElement[] = []
let offsets: number[] = []
let widths: number[] = []
let period = 0
let startX = 0
let maxW = 0
let gap = 0

function measure() {
  const t = track.value
  if (!t) return
  items = Array.from(t.children) as HTMLElement[]
  for (const it of items) it.style.transform = ''
  const tr = t.getBoundingClientRect()
  startX = tr.left
  offsets = items.map((it) => it.getBoundingClientRect().left - tr.left)
  widths = items.map((it) => it.offsetWidth)
  gap = parseFloat(getComputedStyle(t).columnGap) || 0
  maxW = Math.max(0, ...widths)
  const last = items.length - 1
  period = last >= 0 ? offsets[last]! + widths[last]! + gap - offsets[0]! : 0
}

useGlFrame(() => {
  if (!gl || !items.length) return
  const s = gl.scroll.current
  const W = window.innerWidth
  const H = window.innerHeight
  let best = 0
  let bestD = Infinity

  if (gl.scroll.loop && period > 0) {
    const L = -maxW - gap // the window items wrap within: [L, L + period)
    for (let i = 0; i < items.length; i++) {
      const base = startX + offsets[i]!
      const x = mod(base - s - L, period) + L
      items[i]!.style.transform = `translate3d(${(x - base).toFixed(2)}px,0,0)`
      const d = Math.abs(x + widths[i]! / 2 - W / 2)
      if (d < bestD) { bestD = d; best = i }
    }
    if (bar.value) bar.value.style.transform = `scaleX(${mod(s, period) / period})`
  } else {
    for (let i = 0; i < items.length; i++) {
      const r = items[i]!.getBoundingClientRect()
      const d = Math.abs(r.top + r.height / 2 - H / 2)
      if (d < bestD) { bestD = d; best = i }
    }
    if (bar.value) bar.value.style.transform = `scaleX(${gl.scroll.progress})`
  }

  const n = list.value.length
  const idx = n ? best % n : 0
  if (idx !== active.value) active.value = idx
})

let offMeasure: (() => void) | null = null
onMounted(() => {
  measure()
  offMeasure = gl?.scroll.onMeasure(measure) ?? null
  if (document.fonts) document.fonts.ready.then(() => { measure() })
})
onBeforeUnmount(() => {
  offMeasure?.()
  // flying card keeps its plane; reset our per-item transforms for safety
  for (const it of items) it.style.transform = ''
})

async function open(p: Project, el: HTMLElement) {
  if (gl) await gl.flyFrom(el)
  await navigateTo(`/projects/${p.slug}`)
}
</script>

<template>
  <main data-page data-cursor="drag" class="select-none overflow-hidden">
    <h1 class="sr-only">{{ site.name }} — {{ site.role }}. {{ site.tagline }}</h1>

    <div ref="scroller" data-scroll class="relative md:h-full md:min-h-svh">
      <!-- intro -->
      <section class="page-x pt-[calc(var(--header-h)+1.5rem)] md:pt-[calc(var(--header-h)+2rem)]">
        <div class="grid fluid-gap md:grid-cols-12">
          <p class="text-lead tracking-tight md:col-span-6 lg:col-span-5">
            <RevealText :text="site.tagline.replace('luminous', '*luminous*')" :delay="0.15" :stagger="0.03" />
          </p>
          <Reveal class="hidden md:col-span-3 md:col-start-10 md:block" :delay="0.45">
            <p class="label text-mute">(Selected work)</p>
            <p class="mt-2 label text-mute">2024 — 2026</p>
          </Reveal>
        </div>
      </section>

      <!-- rail -->
      <div class="rail relative mt-12 md:absolute md:inset-x-0 md:top-[54%] md:mt-0 md:-translate-y-[45%]" :class="{ 'is-in': intro }">
        <div
          ref="track"
          class="rail-track flex flex-col gap-12 page-x pb-44 md:w-max md:flex-row md:items-end md:gap-[clamp(24px,3vw,56px)] md:pb-0"
        >
          <ProjectCard
            v-for="it in loopList"
            :key="it.key"
            :project="it.p"
            :index="it.i"
            :number="it.i + 1"
            @open="open"
          />
        </div>
      </div>
    </div>

    <!-- HUD -->
    <div class="pointer-events-none fixed inset-x-0 bottom-0 z-10 page-x bg-linear-to-t from-ink via-ink/70 to-transparent pb-5 pt-16 md:bg-none md:pb-8 md:pt-0">
      <div class="flex items-end justify-between gap-6">
        <div class="min-w-0">
          <p class="label text-mute">
            <span class="tabular-nums text-bone">{{ pad(active + 1) }}</span> / {{ pad(list.length) }}
          </p>
          <div class="relative mt-2 h-[1.4em] overflow-hidden text-lead tracking-tight">
            <Transition name="swap">
              <span v-if="current" :key="current.slug" class="absolute inset-x-0 truncate">{{ current.title }}</span>
            </Transition>
          </div>
          <div class="relative h-[1.5em] overflow-hidden text-small text-mute">
            <Transition name="swap">
              <span v-if="current" :key="current.slug" class="absolute inset-x-0 truncate">{{ current.client }}</span>
            </Transition>
          </div>
        </div>

        <div class="mb-2 hidden h-px max-w-[26rem] flex-1 overflow-hidden bg-line md:block">
          <span ref="bar" class="block h-full origin-left bg-bone" style="transform: scaleX(0)" />
        </div>

        <div class="flex flex-col items-end gap-2 label">
          <span class="hidden text-mute md:block">Scroll · Drag</span>
          <NuxtLink to="/work" class="pointer-events-auto link-line text-bone">All work ({{ list.length }}) →</NuxtLink>
        </div>
      </div>
    </div>
  </main>
</template>
