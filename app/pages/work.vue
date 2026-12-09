<script setup lang="ts">
import type { Project } from '../../shared/types'

const site = useSite()
const route = useRoute()
const router = useRouter()
const gl = useGl()
const { data: projects } = await useProjects()

const list = computed(() => projects.value ?? [])
const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const tags = computed(() => {
  const counts = new Map<string, number>()
  for (const p of list.value) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name, count]) => ({ name, slug: slugify(name), count }))
})
const activeTag = computed(() => (typeof route.query.tag === 'string' ? route.query.tag : ''))
const filtered = computed(() =>
  activeTag.value ? list.value.filter((p) => p.tags.some((t) => slugify(t) === activeTag.value)) : list.value,
)
const numberOf = (p: Project) => String(list.value.indexOf(p) + 1).padStart(2, '0')

function setTag(slug: string) {
  gl?.floating.hide()
  router.replace({ query: slug && slug !== activeTag.value ? { tag: slug } : {} })
}

const content = ref<HTMLElement>()
useGlScroll(content, { axis: 'y' })

function enter(p: Project, e?: PointerEvent) {
  if (!gl || (e && e.pointerType !== 'mouse')) return
  gl.floating.show(p.cover.url)
}
function leave() {
  gl?.floating.hide()
}
onBeforeUnmount(() => gl?.floating.hide())

usePageSeo(() => ({
  title: `Index — ${site.name}`,
  description: `Every project by ${site.name}: ${list.value.map((p) => p.title).join(', ')}.`,
  path: '/work',
}))
</script>

<template>
  <main data-page>
    <div ref="content" data-scroll>
      <header class="page-x grid items-end fluid-gap pt-[calc(var(--header-h)+3rem)] md:grid-cols-12 md:pt-[calc(var(--header-h)+5rem)]">
        <h1 class="flex items-start gap-3 text-giant tracking-tighter md:col-span-8">
          <RevealText text="Index" :delay="0.1" />
          <sup class="mt-[0.6em] label text-mute">({{ String(list.length).padStart(2, '0') }})</sup>
        </h1>
        <Reveal class="md:col-span-4" :delay="0.3">
          <p class="max-w-[34ch] text-body text-mute">
            Every project, 2024 — 2026. Hover a row to preview it, click to open the case study.
          </p>
        </Reveal>
      </header>

      <Reveal class="page-x mt-14 md:mt-20" :delay="0.4">
        <div class="flex flex-wrap gap-2" role="toolbar" aria-label="Filter by tag">
          <button
            class="label rounded-full border px-4 py-2 transition-colors duration-500"
            :class="!activeTag ? 'border-bone bg-bone text-ink' : 'border-line text-mute hover:border-bone/50 hover:text-bone'"
            :aria-pressed="!activeTag"
            @click="setTag('')"
          >
            All <sup>{{ list.length }}</sup>
          </button>
          <button
            v-for="t in tags"
            :key="t.slug"
            class="label rounded-full border px-4 py-2 transition-colors duration-500"
            :class="activeTag === t.slug ? 'border-bone bg-bone text-ink' : 'border-line text-mute hover:border-bone/50 hover:text-bone'"
            :aria-pressed="activeTag === t.slug"
            @click="setTag(t.slug)"
          >
            {{ t.name }} <sup>{{ t.count }}</sup>
          </button>
        </div>
      </Reveal>

      <section class="page-x mt-10">
        <div class="hidden grid-cols-12 fluid-gap border-b border-line pb-4 label text-faint md:grid">
          <span class="col-span-1">No.</span>
          <span class="col-span-5">Project</span>
          <span class="col-span-3">Client</span>
          <span class="col-span-2">Discipline</span>
          <span class="col-span-1 text-right">Year</span>
        </div>

        <TransitionGroup tag="ul" name="list" class="work-list relative" @pointerleave="leave">
          <li v-for="p in filtered" :key="p.slug" class="work-row border-b border-line">
            <NuxtLink
              :to="`/projects/${p.slug}`"
              class="grid grid-cols-12 items-center fluid-gap py-5 md:py-7"
              data-cursor="open"
              @pointerenter="enter(p, $event)"
              @focus="enter(p)"
              @blur="leave"
            >
              <span class="col-span-2 label tabular-nums text-mute md:col-span-1">{{ numberOf(p) }}</span>
              <span class="col-span-10 flex min-w-0 items-center gap-4 md:col-span-5">
                <img
                  :src="p.cover.url"
                  :alt="''"
                  class="h-16 w-12 flex-none rounded-md object-cover md:hidden"
                  loading="lazy"
                  decoding="async"
                >
                <span class="min-w-0">
                  <span class="work-row__title block truncate text-title tracking-tight">{{ p.title }}</span>
                  <span class="mt-1 block text-small text-mute md:hidden">{{ p.client }} · {{ p.year }}</span>
                </span>
                <span class="work-row__arrow hidden text-title text-ember md:inline" aria-hidden="true">→</span>
              </span>
              <span class="hidden truncate text-mute md:col-span-3 md:block">{{ p.client }}</span>
              <span class="hidden truncate label text-mute md:col-span-2 md:block">{{ p.tags.join(' · ') }}</span>
              <span class="hidden text-right label text-mute md:col-span-1 md:block">{{ p.year }}</span>
            </NuxtLink>
          </li>
        </TransitionGroup>
        <p v-if="!filtered.length" class="py-16 text-mute">Nothing tagged like that yet.</p>
      </section>

      <SiteFooter />
    </div>
  </main>
</template>
