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
  <header class="hdr">
    <NuxtLink to="/" class="hdr__brand" aria-label="Home">
      <span>{{ site.name }}</span>
      <span class="hdr__role">{{ site.role }}</span>
    </NuxtLink>
    <nav class="hdr__nav" aria-label="Primary">
      <NuxtLink
        v-for="l in links"
        :key="l.to"
        :to="l.to"
        class="hdr__link"
        :class="{ 'is-active': l.active }"
        :aria-current="l.active ? 'page' : undefined"
      >{{ l.label }}</NuxtLink>
      <a :href="`mailto:${site.email}`" class="hdr__link hdr__contact">Contact</a>
    </nav>
  </header>
</template>
