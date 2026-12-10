<script setup lang="ts">
const site = useSite()
const route = useRoute()
const { data: projects } = await useProjects()

const slug = computed(() => String(route.params.slug ?? ''))
const list = computed(() => projects.value ?? [])
const index = computed(() => list.value.findIndex((p) => p.slug === slug.value))
const project = computed(() => (index.value >= 0 ? list.value[index.value] ?? null : null))
const next = computed(() => (list.value.length > 1 && index.value >= 0 ? list.value[(index.value + 1) % list.value.length] ?? null : null))

if (!project.value) {
  throw createError({ statusCode: 404, statusMessage: 'Project not found', fatal: true })
}

const content = ref<HTMLElement>()
useGlScroll(content, { axis: 'y', key: route.path })
useBackdrop(() => project.value?.accent ?? null, 0.8, 1)

usePageSeo(() => ({
  title: project.value ? `${project.value.title} — ${site.name}` : site.name,
  description: project.value?.excerpt ?? site.tagline,
  image: project.value?.cover.url,
  path: `/projects/${slug.value}`,
}))

const pad = (n: number) => String(n).padStart(2, '0')
const facts = computed(() => {
  const p = project.value
  if (!p) return []
  return [
    { label: 'Client', value: p.client },
    { label: 'Role', value: p.role },
    { label: 'Year', value: p.year },
    { label: 'Services', value: p.services.join(', ') },
  ]
})
const sections = computed(() => project.value?.sections ?? [])
const wide = computed(() => project.value?.gallery[0] ?? null)
const tall = computed(() => project.value?.gallery[1] ?? null)
</script>

<template>
  <main v-if="project" data-page :style="{ '--tone': project.accent }">
    <div ref="content" class="will-change-transform">
      <section class="page-top gutter">
        <div class="rise bar-row t-label" style="--d: 0.05s">
          <NuxtLink to="/work" class="link-fade">← Index</NuxtLink>
          <span class="num">{{ pad(index + 1) }} / {{ pad(list.length) }}</span>
        </div>

        <p class="rise detail__sub t-label" style="--d: 0.1s">
          <span class="dot" aria-hidden="true" /> &nbsp;{{ project.subtitle }}
        </p>
        <h1 class="rise detail__title t-display" style="--d: 0.14s">{{ project.title }}</h1>

        <div class="rise grid12 detail__intro" style="--d: 0.22s">
          <p class="detail__excerpt t-lead">{{ project.excerpt }}</p>
          <dl class="facts">
            <div v-for="f in facts" :key="f.label">
              <dt class="t-label">{{ f.label }}</dt>
              <dd>{{ f.value }}</dd>
            </div>
          </dl>
        </div>

        <!-- the clicked card flies in and becomes this image -->
        <GlImage :media="project.cover" ratio="16 / 9" :focus="project.focus" :tone="project.accent" adopt eager class="detail__hero" />
      </section>

      <section v-if="sections[0]" class="section grid12 gutter">
        <h2 class="story__h t-label">{{ sections[0].heading }}</h2>
        <p class="story__p t-copy">{{ sections[0].body }}</p>
      </section>

      <section v-if="wide" class="section gutter">
        <GlImage :media="wide" class="media-wide" />
      </section>

      <section v-if="sections[1]" class="section grid12 gutter">
        <h2 class="story__h t-label">{{ sections[1].heading }}</h2>
        <p class="story__p t-copy">{{ sections[1].body }}</p>
      </section>

      <section v-if="tall" class="section grid12 pair gutter">
        <p class="pair__note t-label">{{ tall.alt }}</p>
        <div class="pair__media">
          <GlImage :media="tall" class="media-tall" />
        </div>
      </section>

      <section v-for="s in sections.slice(2)" :key="s.heading" class="section grid12 gutter">
        <h2 class="story__h t-label">{{ s.heading }}</h2>
        <p class="story__p t-copy">{{ s.body }}</p>
      </section>

      <NextProject v-if="next && next.slug !== project.slug" :project="next" />
      <SiteFooter />
    </div>
  </main>
</template>
