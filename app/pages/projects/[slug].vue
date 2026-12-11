<script setup lang="ts">
const site = useSite()
const route = useRoute()
const gl = useGl()
const { data: projects } = await useProjects()

const slug = computed(() => String(route.params.slug ?? ''))
const list = computed(() => projects.value ?? [])
const index = computed(() => list.value.findIndex((p) => p.slug === slug.value))
const project = computed(() => (index.value >= 0 ? list.value[index.value] ?? null : null))
const neighbour = (step: number) =>
  computed(() => (list.value.length > 1 && index.value >= 0 ? list.value[(index.value + step + list.value.length) % list.value.length] ?? null : null))
const prev = neighbour(-1)
const next = neighbour(1)

if (!project.value) {
  throw createError({ statusCode: 404, statusMessage: 'Project not found', fatal: true })
}

const sheet = ref<HTMLElement>()
const content = ref<HTMLElement>()
useGlScroll(content, { axis: 'y', key: route.path })
useBackdrop(() => project.value?.accent ?? null, 0.8, 1)

// the panel is painted by the WebGL layer; it also clips the pictures inside it
onMounted(() => {
  gl?.setSheet(sheet.value ?? null)
  gl?.backdrop.setFloor(false)
})
onBeforeUnmount(() => gl?.setSheet(null))

usePageSeo(() => ({
  title: project.value ? `${project.value.title} — ${site.name}` : site.name,
  description: project.value?.excerpt ?? site.tagline,
  image: project.value?.cover.url,
  path: `/projects/${slug.value}`,
}))

const pad = (n: number) => String(n).padStart(2, '0')
const sections = computed(() => project.value?.sections ?? [])
</script>

<template>
  <main v-if="project" data-page class="sheet-page" :style="{ '--tone': project.accent }">
    <div ref="sheet" class="sheet" data-gl="sheet">
      <div ref="content" class="sheet__scroll will-change-transform">
        <div class="sheet__grid">
          <div class="sheet__side">
            <p class="rise bar-row t-label" style="--d: 0.05s">
              <span>{{ pad(index + 1) }} / {{ pad(list.length) }}</span>
            </p>
            <h1 class="rise sheet__title" style="--d: 0.1s">{{ project.title }}</h1>
            <p class="rise sheet__excerpt" style="--d: 0.16s">{{ project.excerpt }}</p>

            <div class="rise sheet__pills" style="--d: 0.22s">
              <a
                v-if="project.live"
                :href="project.live"
                target="_blank"
                rel="noopener"
                class="pill pill--icon"
                :aria-label="`Visit ${project.title}`"
              >↗</a>
              <span class="pill">{{ project.year }}</span>
              <span class="pill">{{ project.client }}</span>
              <span v-for="s in project.services" :key="s" class="pill pill--quiet">{{ s }}</span>
            </div>

            <div class="sheet__story">
              <section v-for="s in sections" :key="s.heading">
                <h2 class="t-label">{{ s.heading }}</h2>
                <p class="t-copy">{{ s.body }}</p>
              </section>
            </div>
          </div>

          <div class="sheet__media">
            <!-- the clicked card flies in and becomes this first picture -->
            <GlImage :media="project.cover" adopt eager clip class="sheet__img sheet__img--lead" />
            <GlImage v-for="m in project.gallery" :key="m.url" :media="m" clip class="sheet__img" />
          </div>
        </div>
      </div>

      <button type="button" class="sheet__close" aria-label="Close project" @click="navigateTo('/')">
        <span aria-hidden="true">×</span>
      </button>
    </div>

    <!-- the neighbours wait just outside the panel -->
    <NuxtLink
      v-if="prev && prev.slug !== project.slug"
      :to="`/projects/${prev.slug}`"
      class="peek peek--prev"
      :aria-label="`Previous project: ${prev.title}`"
    >
      <GlImage :media="prev.cover" :parallax="0" class="peek__img" />
    </NuxtLink>
    <NuxtLink
      v-if="next && next.slug !== project.slug"
      :to="`/projects/${next.slug}`"
      class="peek peek--next"
      :aria-label="`Next project: ${next.title}`"
    >
      <GlImage :media="next.cover" :parallax="0" class="peek__img" />
    </NuxtLink>
  </main>
</template>
