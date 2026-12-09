<script setup lang="ts">
const site = useSite()
const route = useRoute()

const links = computed(() => [
  { to: '/', label: 'Work', active: route.path === '/' },
  { to: '/work', label: 'Index', active: route.path.startsWith('/work') || route.path.startsWith('/projects') },
  { to: '/about', label: 'About', active: route.path.startsWith('/about') },
])
</script>

<template>
  <header class="site-header label">
    <NuxtLink to="/" class="flex items-center gap-2.5 py-2" aria-label="Home">
      <span class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
      <span class="text-paper">{{ site.name }}</span>
      <span class="hidden text-mute sm:inline">— {{ site.role }}</span>
    </NuxtLink>
    <nav class="flex items-center gap-6 md:gap-9" aria-label="Primary">
      <NuxtLink
        v-for="l in links"
        :key="l.to"
        :to="l.to"
        class="nav-link"
        :class="{ 'is-active': l.active }"
        :aria-current="l.active ? 'page' : undefined"
      >{{ l.label }}</NuxtLink>
    </nav>
  </header>
</template>
