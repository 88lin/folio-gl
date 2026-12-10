<script setup lang="ts">
import type { Media } from '../../shared/types'
import { about } from '../../shared/about'

const site = useSite()
const content = ref<HTMLElement>()
useGlScroll(content, { axis: 'y', key: 'about' })

const image: Media = { ...about.image, url: useAsset(about.image.url) }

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
      <section class="page-top gutter">
        <p class="rise t-label mute" style="--d: 0.05s">About</p>
        <h1 class="rise about__statement t-display" style="--d: 0.12s">{{ about.statement }}</h1>
      </section>

      <section class="section grid12 gutter">
        <GlImage :media="image" class="about__media" />
        <div class="about__text">
          <p class="t-lead">{{ about.bio[0] }}</p>
          <p class="about__bio t-copy">{{ about.bio[1] }}</p>
          <p class="t-label mute" style="display: flex; align-items: center; gap: 1rem">
            <span class="dot" aria-hidden="true" />{{ about.availability }}
          </p>
        </div>
      </section>

      <section class="section gutter">
        <div class="grid12 about__lists">
          <div v-for="c in columns" :key="c.title" class="about__col">
            <h2 class="t-label mute">{{ c.title }}</h2>
            <ul>
              <li v-for="item in c.items" :key="item">{{ item }}</li>
            </ul>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  </main>
</template>
