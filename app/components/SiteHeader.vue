<script setup lang="ts">
const site = useSite()
const route = useRoute()

/** A project opens into a sheet that fills the screen — the corner labels step aside. */
const hidden = computed(() => route.path.startsWith('/projects/'))
</script>

<template>
  <header class="chrome" :class="{ 'is-hidden': hidden }">
    <NuxtLink to="/" class="chrome__brand" aria-label="Home">{{ site.name }}</NuxtLink>
    <NuxtLink to="/about" class="chrome__tr">About</NuxtLink>
    <nav class="chrome__bl" aria-label="Project views">
      <NuxtLink to="/">Featured</NuxtLink>
      <span aria-hidden="true">/</span>
      <NuxtLink to="/work">Index</NuxtLink>
    </nav>
    <a :href="`mailto:${site.email}`" class="chrome__br">Contact</a>
  </header>
</template>
