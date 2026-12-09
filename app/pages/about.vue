<script setup lang="ts">
import { about } from '../../shared/about'

const site = useSite()
const portrait = {
  url: useAsset('images/about/portrait.webp'),
  width: 1200,
  height: 1500,
  alt: `Abstract light study — portrait of ${site.name}'s studio`,
}
const studio = {
  url: useAsset('images/about/studio.webp'),
  width: 2000,
  height: 1125,
  alt: 'Abstract light study',
}

const content = ref<HTMLElement>()
useGlScroll(content, { axis: 'y' })

usePageSeo(() => ({
  title: `About — ${site.name}`,
  description: about.bio[0],
  path: '/about',
}))
const pad = (n: number) => String(n).padStart(2, '0')
</script>

<template>
  <main data-page>
    <div ref="content" data-scroll>
      <!-- statement -->
      <section class="page-x pt-[calc(var(--header-h)+3rem)] md:pt-[calc(var(--header-h)+5rem)]">
        <Reveal :delay="0.1">
          <p class="label text-mute">(About)</p>
        </Reveal>
        <h1 class="mt-6 max-w-[18ch] text-display tracking-tighter">
          <RevealText text="I build websites that *move* — calmly, precisely, with a little *light* leaking through." :delay="0.2" :stagger="0.035" />
        </h1>
      </section>

      <!-- portrait + bio -->
      <section class="page-x mt-20 grid fluid-gap md:mt-32 md:grid-cols-12">
        <div class="md:col-span-5">
          <GlImage :media="portrait" ratio="4 / 5" :parallax="0.06" eager class="rounded-[clamp(12px,1.4vw,22px)]" />
        </div>
        <div class="flex flex-col justify-between gap-10 md:col-span-6 md:col-start-7">
          <div class="space-y-6">
            <Reveal v-for="(p, i) in about.bio" :key="i" :delay="i * 0.08">
              <p class="text-lead tracking-tight">{{ p }}</p>
            </Reveal>
          </div>
          <Reveal :delay="0.2">
            <div class="flex flex-wrap items-center gap-4 border-t border-line pt-6">
              <span class="relative flex size-2">
                <span class="absolute inline-flex size-full animate-ping rounded-full bg-ember opacity-60" />
                <span class="relative inline-flex size-2 rounded-full bg-ember" />
              </span>
              <span class="label">{{ about.availability }}</span>
              <Magnetic class="ml-auto" :strength="0.3">
                <a
                  :href="`mailto:${site.email}`"
                  class="label inline-flex items-center gap-2 rounded-full bg-bone px-5 py-3 text-ink transition-colors duration-500 hover:bg-ember"
                >Start a project <span aria-hidden="true">↗</span></a>
              </Magnetic>
            </div>
          </Reveal>
        </div>
      </section>

      <!-- capabilities -->
      <section class="page-x mt-32 md:mt-48">
        <div class="flex items-end justify-between border-b border-line pb-6">
          <h2 class="text-title tracking-tight"><RevealText text="Capabilities" /></h2>
          <span class="label text-mute">({{ pad(about.capabilities.length) }})</span>
        </div>
        <div class="grid fluid-gap pt-10 sm:grid-cols-2 lg:grid-cols-4">
          <Reveal v-for="(c, i) in about.capabilities" :key="c.title" :delay="i * 0.07">
            <p class="label text-faint">{{ pad(i + 1) }}</p>
            <h3 class="mt-4 text-lead tracking-tight">{{ c.title }}</h3>
            <ul class="mt-5 space-y-2 text-small text-mute">
              <li v-for="item in c.items" :key="item">{{ item }}</li>
            </ul>
          </Reveal>
        </div>
      </section>

      <!-- process -->
      <section class="page-x mt-32 md:mt-48">
        <GlImage :media="studio" ratio="21 / 9" :parallax="0.08" class="w-full rounded-[clamp(12px,1.4vw,22px)]" />
        <div class="mt-16 grid fluid-gap md:grid-cols-12">
          <h2 class="text-title tracking-tight md:col-span-4"><RevealText text="How I *work*" /></h2>
          <ol class="grid fluid-gap sm:grid-cols-2 md:col-span-8">
            <Reveal v-for="(s, i) in about.process" :key="s.title" as="li" class="border-t border-line pt-5" :delay="i * 0.07">
              <p class="flex items-baseline gap-3">
                <span class="label text-ember">{{ pad(i + 1) }}</span>
                <span class="text-lead tracking-tight">{{ s.title }}</span>
              </p>
              <p class="mt-3 text-small text-mute">{{ s.body }}</p>
            </Reveal>
          </ol>
        </div>
      </section>

      <!-- recognition -->
      <section class="page-x mt-32 md:mt-48">
        <div class="grid fluid-gap md:grid-cols-12">
          <h2 class="text-title tracking-tight md:col-span-4"><RevealText text="Recognition" /></h2>
          <ul class="md:col-span-8">
            <Reveal v-for="(r, i) in about.recognition" :key="r.name" as="li" :delay="i * 0.05">
              <div class="flex items-baseline justify-between border-b border-line py-5">
                <span class="text-lead tracking-tight">{{ r.name }}</span>
                <span class="label tabular-nums text-mute">×{{ pad(r.count) }}</span>
              </div>
            </Reveal>
          </ul>
        </div>
      </section>

      <!-- clients -->
      <section class="page-x mt-32 md:mt-48">
        <div class="grid fluid-gap md:grid-cols-12">
          <h2 class="text-title tracking-tight md:col-span-4"><RevealText text="Selected clients" /></h2>
          <ul class="grid grid-cols-2 gap-x-6 gap-y-4 text-lead tracking-tight text-mute sm:grid-cols-3 md:col-span-8">
            <Reveal v-for="(c, i) in about.clients" :key="c" as="li" :delay="(i % 6) * 0.04" class="transition-colors duration-500 hover:text-bone">
              {{ c }}
            </Reveal>
          </ul>
        </div>
      </section>

      <SiteFooter />
    </div>
  </main>
</template>
