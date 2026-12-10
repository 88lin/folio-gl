<script setup lang="ts">
const site = useSite()
const gl = useGl()

function top() {
  if (gl) gl.scroll.to(0)
  else window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <footer class="ftr gutter">
    <p class="t-label mute">Have a project in mind?</p>
    <a :href="`mailto:${site.email}`" class="ftr__mail link-line">{{ site.email }}</a>
    <div class="ftr__bottom t-label">
      <ul class="ftr__social">
        <li v-for="s in site.socials" :key="s.label">
          <a :href="s.url" target="_blank" rel="noopener" class="link-fade">{{ s.label }}</a>
        </li>
      </ul>
      <span>© {{ site.year }} {{ site.name }} — {{ site.location }}</span>
      <button type="button" class="link-fade" @click="top">Back to top</button>
    </div>
  </footer>
</template>
