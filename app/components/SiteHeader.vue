<script setup lang="ts">
const site = useSite()
const route = useRoute()
const gl = useGl()
const { data: projects } = await useProjects()
const open = ref(false)

const links = computed(() => [
  { to: '/', label: 'Work', active: route.path === '/' },
  { to: '/work', label: 'Index', active: route.path.startsWith('/work') || route.path.startsWith('/projects'), count: projects.value?.length ?? 0 },
  { to: '/about', label: 'About', active: route.path.startsWith('/about') },
])
const mailto = computed(() => `mailto:${site.email}`)

watch(() => route.path, () => { open.value = false })
watch(open, (v) => {
  if (gl) gl.scroll.enabled = !v
})
</script>

<template>
  <div>
    <header class="pointer-events-none fixed inset-x-0 top-0 z-40 page-x flex h-[var(--header-h)] items-center justify-between gap-6 text-small">
      <Magnetic :strength="0.25">
        <NuxtLink to="/" class="pointer-events-auto flex items-center gap-2.5 py-2" aria-label="Home">
          <span class="size-2 rounded-full bg-ember" aria-hidden="true" />
          <span class="font-medium tracking-tight">{{ site.name }}</span>
          <span class="hidden text-mute lg:inline">— {{ site.role }}</span>
        </NuxtLink>
      </Magnetic>

      <nav class="pointer-events-auto hidden items-center gap-9 md:flex" aria-label="Primary">
        <NuxtLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="link-line label py-1 transition-colors"
          :class="l.active ? 'is-active text-bone' : 'text-mute hover:text-bone'"
        >
          {{ l.label }}<sup v-if="l.count" class="ml-0.5 text-faint">{{ l.count }}</sup>
        </NuxtLink>
      </nav>

      <div class="hidden items-center gap-6 md:flex">
        <span class="label text-mute">{{ site.location }} <LocalTime class="text-bone" /></span>
        <Magnetic :strength="0.3">
          <a
            :href="mailto"
            class="pointer-events-auto label inline-flex items-center gap-2 rounded-full border border-line px-4 py-2.5 transition-colors duration-500 hover:border-bone hover:bg-bone hover:text-ink"
          >Contact <span aria-hidden="true">↗</span></a>
        </Magnetic>
      </div>

      <button
        class="pointer-events-auto label rounded-full border border-line px-4 py-2.5 md:hidden"
        :aria-expanded="open"
        aria-controls="mobile-menu"
        @click="open = !open"
      >
        {{ open ? 'Close' : 'Menu' }}
      </button>
    </header>

    <Transition name="menu">
      <div v-if="open" id="mobile-menu" class="fixed inset-0 z-30 flex flex-col justify-between bg-ink page-x pb-8 pt-[calc(var(--header-h)+2rem)] md:hidden">
        <nav class="flex flex-col gap-2" aria-label="Mobile">
          <NuxtLink
            v-for="(l, i) in links"
            :key="l.to"
            :to="l.to"
            class="menu-item text-display tracking-tight"
            :class="l.active ? 'text-bone' : 'text-mute'"
            :style="{ transitionDelay: `${0.08 + i * 0.06}s` }"
          >{{ l.label }}</NuxtLink>
          <a :href="mailto" class="menu-item text-display tracking-tight text-mute" style="transition-delay: .26s">Contact</a>
        </nav>
        <div class="space-y-4 label text-mute">
          <a :href="mailto" class="block text-bone">{{ site.email }}</a>
          <div class="flex flex-wrap gap-x-5 gap-y-2">
            <a v-for="s in site.socials" :key="s.label" :href="s.url" target="_blank" rel="noopener">{{ s.label }}</a>
          </div>
          <p>{{ site.location }} — <LocalTime /></p>
        </div>
      </div>
    </Transition>
  </div>
</template>
