<script setup lang="ts">
import type { Media } from '../../shared/types'
import { about } from '../../shared/about'

const site = useSite()
const content = ref<HTMLElement>()
useGlScroll(content, { axis: 'y', key: 'about' })

const portrait: Media = {
  url: useAsset('images/about/portrait.webp'),
  width: 1000,
  height: 1250,
  alt: `${site.name} — studio light study`,
}

usePageSeo(() => ({
  title: `About — ${site.name}`,
  description: about.bio[0],
  path: '/about',
}))

const columns = [
  { title: 'Services', items: about.services },
  { title: 'Clients', items: about.clients },
  { title: 'Recognition', items: about.recognition },
]
</script>

<template>
  <main data-page>
    <div ref="content" class="will-change-transform">
      <section class="gutter pt-[calc(var(--header-h)+3rem)] md:pt-[calc(var(--header-h)+5rem)]">
        <p class="rise label text-mute" style="--d: 0.05s">About</p>
        <h1 class="rise mt-10 max-w-[13ch] text-display tracking-[-0.045em] md:mt-14" style="--d: 0.12s">{{ about.statement }}</h1>
      </section>

      <section class="gutter mt-20 grid gap-10 md:mt-32 md:grid-cols-12">
        <div class="md:col-span-4">
          <GlImage :media="portrait" class="rounded-[var(--card-r)]" />
        </div>
        <div class="space-y-6 md:col-span-6 md:col-start-6">
          <p class="text-lead">{{ about.bio[0] }}</p>
          <p class="max-w-[36rem] text-paper/70">{{ about.bio[1] }}</p>
          <p class="label flex items-center gap-2 pt-4 text-mute">
            <span class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            {{ about.availability }}
          </p>
          <a :href="`mailto:${site.email}`" class="link-line inline-block text-lead tracking-tight">{{ site.email }}</a>
        </div>
      </section>

      <section class="gutter mt-24 md:mt-36">
        <div class="grid gap-10 border-t border-line pt-8 md:grid-cols-12">
          <div v-for="c in columns" :key="c.title" class="md:col-span-4">
            <h2 class="label text-mute">{{ c.title }}</h2>
            <ul class="mt-4 space-y-1.5">
              <li v-for="item in c.items" :key="item">{{ item }}</li>
            </ul>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  </main>
</template>
