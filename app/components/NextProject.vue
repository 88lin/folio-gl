<script setup lang="ts">
import type { Project } from '../../shared/types'

const props = defineProps<{ project: Project }>()
const gl = useGl()
const router = useRouter()
const img = ref<{ el?: HTMLElement } | null>(null)
const to = computed(() => `/projects/${props.project.slug}`)
const href = computed(() => router.resolve(to.value).href)
let busy = false

async function go(e: MouseEvent) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
  e.preventDefault()
  if (busy) return
  busy = true
  try {
    const frame = img.value?.el
    if (gl && frame) await gl.flyFrom(frame)
    await navigateTo(to.value)
  } finally {
    busy = false
  }
}
</script>

<template>
  <section class="section gutter">
    <a :href="href" class="next" data-cursor="Next" @click="go">
      <div class="grid12 next__grid">
        <div class="next__text">
          <p class="t-label mute">Next project</p>
          <h2 class="next__title t-display">{{ project.title }}</h2>
        </div>
        <GlImage ref="img" :media="project.cover" :focus="project.focus" :tone="project.accent" :parallax="0" class="next__media" />
      </div>
    </a>
  </section>
</template>
