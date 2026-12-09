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
useBackdrop(() => project.value?.accent ?? null, 0.7, 1)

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
  ]
})
</script>

<template>
  <main v-if="project" data-page>
    <div ref="content" class="will-change-transform">
      <section class="gutter pt-[calc(var(--header-h)+3rem)] md:pt-[calc(var(--header-h)+5rem)]">
        <div class="rise label flex items-center justify-between text-mute" style="--d: 0.05s">
          <NuxtLink to="/work" class="link-line transition-colors hover:text-paper">← Index</NuxtLink>
          <span class="tabular-nums">{{ pad(index + 1) }} / {{ pad(list.length) }}</span>
        </div>

        <h1 class="rise mt-10 text-display tracking-[-0.045em] md:mt-14" style="--d: 0.12s">{{ project.title }}</h1>

        <div class="rise mt-8 grid gap-8 md:mt-10 md:grid-cols-12" style="--d: 0.2s">
          <p class="text-lead text-mute md:col-span-5">{{ project.subtitle }}</p>
          <dl class="grid grid-cols-3 gap-6 md:col-span-6 md:col-start-7">
            <div v-for="f in facts" :key="f.label">
              <dt class="label text-faint">{{ f.label }}</dt>
              <dd class="mt-2">{{ f.value }}</dd>
            </div>
          </dl>
        </div>

        <!-- the clicked card flies in and becomes this image -->
        <GlImage :media="project.cover" adopt eager class="mt-12 rounded-[var(--card-r)] md:mt-16" />
      </section>

      <section class="gutter mt-24 grid gap-6 md:mt-36 md:grid-cols-12">
        <p class="text-lead md:col-span-7 md:col-start-5">{{ project.excerpt }}</p>
      </section>

      <template v-for="(s, i) in project.sections" :key="s.heading">
        <section class="gutter mt-16 grid gap-3 md:mt-24 md:grid-cols-12">
          <h2 class="label text-mute md:col-span-3 md:col-start-2">{{ s.heading }}</h2>
          <p class="max-w-[36rem] text-paper/80 md:col-span-5 md:col-start-5">{{ s.body }}</p>
        </section>

        <section v-if="i === 0 && project.gallery[0]" class="gutter mt-16 md:mt-24">
          <GlImage :media="project.gallery[0]" class="rounded-[var(--card-r)]" />
        </section>

        <section v-if="i === 1 && project.gallery[1] && project.gallery[2]" class="gutter mt-16 grid gap-3 md:mt-24 md:grid-cols-2">
          <GlImage :media="project.gallery[1]" class="rounded-[var(--card-r)]" />
          <GlImage :media="project.gallery[2]" class="rounded-[var(--card-r)] md:mt-32" />
        </section>
      </template>

      <section v-if="project.services.length" class="gutter mt-16 grid gap-3 md:mt-24 md:grid-cols-12">
        <h2 class="label text-mute md:col-span-3 md:col-start-2">Services</h2>
        <p class="text-paper/80 md:col-span-5 md:col-start-5">{{ project.services.join(' · ') }}</p>
      </section>

      <NextProject v-if="next && next.slug !== project.slug" :project="next" />
      <SiteFooter />
    </div>
  </main>
</template>
