<script setup lang="ts">
const site = useSite()
const gl = useGl()

function top() {
  if (gl) gl.scroll.to(0)
  else window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <footer class="gutter mt-32 pb-8 md:mt-48">
    <div class="grid gap-10 border-t border-line pt-8 md:grid-cols-12">
      <div class="md:col-span-6">
        <p class="label text-mute">Get in touch</p>
        <a :href="`mailto:${site.email}`" class="link-line mt-3 inline-block text-lead tracking-tight">{{ site.email }}</a>
      </div>
      <ul class="label flex flex-wrap gap-x-6 gap-y-2 text-mute md:col-span-4 md:pt-7">
        <li v-for="s in site.socials" :key="s.label">
          <a :href="s.url" target="_blank" rel="noopener" class="transition-colors hover:text-paper">{{ s.label }}</a>
        </li>
      </ul>
      <div class="label flex items-end justify-between text-mute md:col-span-2 md:flex-col md:items-end md:pt-7">
        <button type="button" class="transition-colors hover:text-paper" @click="top">Back to top ↑</button>
        <span class="text-faint">© {{ site.year }} {{ site.name }}</span>
      </div>
    </div>
  </footer>
</template>
