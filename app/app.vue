<script setup lang="ts">
import type { RouteLocationNormalizedLoaded } from 'vue-router'

const site = useSite()
/** One page instance per path, so /projects/a → /projects/b remounts (and adopts the flying card). */
const pageKey = (r: RouteLocationNormalizedLoaded) => r.path

useHead({
  titleTemplate: (t?: string) => t || `${site.name} — ${site.role}`,
  link: [{ rel: 'icon', type: 'image/svg+xml', href: useAsset('favicon.svg') }],
})
</script>

<template>
  <div>
    <TheLoader />
    <TheCursor />
    <SiteHeader />
    <NuxtPage :page-key="pageKey" />
  </div>
</template>
