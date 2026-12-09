<script setup lang="ts">
const site = useSite()
const route = useRoute()
const { data: projects } = await useProjects()

const slug = computed(() => String(route.params.slug ?? ''))
const list = computed(() => projects.value ?? [])
const index = computed(() => list.value.findIndex((p) => p.slug === slug.value))
const project = computed(() => list.value[index.value] ?? null)
const next = computed(() => (list.value.length > 1 ? list.value[(index.value + 1) % list.value.length] : null))

if (!project.value) {
  throw createError({ statusCode: 404, statusMessage: 'Project not found', fatal: true })
}

const content = ref<HTMLElement>()
useGlScroll(content, { axis: 'y' })

usePageSeo(() => ({
  title: project.value ? `${project.value.title} — ${site.name}` : site.name,
  description: project.value?.excerpt ?? site.tagline,
  image: project.value?.cover.url,
  path: `/projects/${slug.value}`,
}))

const meta = computed(() => {
  const p = project.value
  if (!p) return []
  return [
    { label: 'Client', value: p.client },
    { label: 'Year', value: p.year },
    { label: 'Role', value: p.role },
    { label: 'Stack', value: p.stack.join(', ') },
  ]
})
const pad = (n: number) => String(n).padStart(2, '0')
</script>

<template>
  <main v-if="project" data-page :style="{ '--accent': project.accent }">
    <div ref="content" data-scroll>
      <!-- title -->
      <section class="page-x pt-[calc(var(--header-h)+2.5rem)] md:pt-[calc(var(--header-h)+4rem)]">
        <Reveal class="flex items-center justify-between label text-mute" :delay="0.2">
          <NuxtLink to="/work" class="link-line transition-colors hover:text-bone">← Index</NuxtLink>
          <span class="tabular-nums">{{ pad(index + 1) }} / {{ pad(list.length) }}</span>
        </Reveal>
        <div class="mt-8 grid items-end fluid-gap md:grid-cols-12">
          <h1 class="text-display tracking-tighter md:col-span-9">
            <RevealText :text="project.title" :delay="0.3" />
          </h1>
          <Reveal class="md:col-span-3 md:pb-3 md:text-right" :delay="0.55">
            <p v-if="project.subtitle" class="text-lead text-mute">{{ project.subtitle }}</p>
            <p class="mt-2 flex items-center gap-2 label text-mute md:justify-end">
              <span class="size-1.5 rounded-full" :style="{ background: project.accent }" aria-hidden="true" />
              {{ project.tags.join(' · ') }}
            </p>
          </Reveal>
        </div>
      </section>

      <!-- hero: the clicked card flies in and becomes this image -->
      <section class="page-x mt-10 md:mt-14">
        <GlImage
          :media="project.cover"
          ratio="16 / 9"
          adopt
          eager
          :parallax="0.05"
          class="w-full rounded-[clamp(12px,1.6vw,24px)]"
        />
      </section>

      <!-- facts -->
      <section class="page-x mt-10 md:mt-16">
        <div class="grid grid-cols-2 fluid-gap border-t border-line pt-6 md:grid-cols-12">
          <Reveal v-for="(m, i) in meta" :key="m.label" class="md:col-span-2" :delay="i * 0.06">
            <p class="label text-faint">{{ m.label }}</p>
            <p class="mt-2 text-small">{{ m.value }}</p>
          </Reveal>
          <Reveal class="col-span-2 md:col-span-4 md:text-right" :delay="0.24">
            <p class="label text-faint">Recognition</p>
            <p class="mt-2 text-small">{{ project.awards.join(' · ') || '—' }}</p>
            <Magnetic v-if="project.live" class="mt-4" :strength="0.25">
              <a
                :href="project.live"
                target="_blank"
                rel="noopener"
                class="label inline-flex items-center gap-2 rounded-full border border-line px-4 py-2.5 transition-colors duration-500 hover:border-bone hover:bg-bone hover:text-ink"
              >Visit site <span aria-hidden="true">↗</span></a>
            </Magnetic>
          </Reveal>
        </div>
      </section>

      <!-- intro -->
      <section class="page-x mt-24 grid fluid-gap md:mt-40 md:grid-cols-12">
        <p class="text-title tracking-tight md:col-span-9 md:col-start-3">
          <RevealText :text="project.excerpt" :stagger="0.02" />
        </p>
      </section>

      <div class="mt-24 md:mt-40">
        <ProjectBlocks :blocks="project.blocks" />
      </div>

      <!-- credits -->
      <section v-if="project.credits.length" class="page-x mt-24 md:mt-40">
        <div class="grid fluid-gap border-t border-line pt-6 md:grid-cols-12">
          <p class="label text-mute md:col-span-3">(Credits)</p>
          <dl class="grid grid-cols-2 fluid-gap md:col-span-7 md:col-start-5 md:grid-cols-3">
            <Reveal v-for="(c, i) in project.credits" :key="c.role" :delay="i * 0.06">
              <dt class="label text-faint">{{ c.role }}</dt>
              <dd class="mt-2 text-small">{{ c.name }}</dd>
            </Reveal>
          </dl>
        </div>
      </section>

      <NextProject v-if="next && next.slug !== project.slug" :project="next" />
      <SiteFooter />
    </div>
  </main>
</template>
