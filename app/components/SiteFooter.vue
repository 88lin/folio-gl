<script setup lang="ts">
const site = useSite()
const gl = useGl()
const year = new Date().getFullYear()

function toTop() {
  if (gl) gl.scroll.to(0)
  else window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <footer class="page-x pb-8 pt-32 md:pt-48">
    <Reveal>
      <p class="label text-mute">(Get in touch)</p>
    </Reveal>
    <h2 class="mt-6 max-w-[15ch] text-display tracking-tight">
      <RevealText text="Let's make something *luminous.*" />
    </h2>
    <Reveal class="mt-10" :delay="0.2">
      <Magnetic :strength="0.15">
        <a
          :href="`mailto:${site.email}`"
          data-cursor="open"
          data-cursor-label="Write"
          class="link-line inline-flex items-baseline gap-3 text-title serif-accent"
        >{{ site.email }} <span class="text-ember" aria-hidden="true">↗</span></a>
      </Magnetic>
    </Reveal>

    <div class="mt-24 grid grid-cols-2 fluid-gap border-t border-line pt-6 label text-mute md:mt-32 md:grid-cols-12">
      <p class="md:col-span-3">© {{ year }} {{ site.name }}</p>
      <p class="md:col-span-3">{{ site.location }} — <LocalTime class="text-bone" /></p>
      <div class="col-span-2 flex flex-wrap gap-x-6 gap-y-2 md:col-span-4">
        <a v-for="s in site.socials" :key="s.label" :href="s.url" target="_blank" rel="noopener" class="link-line transition-colors hover:text-bone">{{ s.label }}</a>
      </div>
      <p class="col-span-2 md:col-span-2 md:text-right">
        <button class="link-line transition-colors hover:text-bone" @click="toTop">Back to top ↑</button>
      </p>
    </div>
  </footer>
</template>
