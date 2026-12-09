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
  <section class="gutter mt-32 md:mt-48">
    <a :href="href" class="group grid items-end gap-8 border-t border-line pt-8 md:grid-cols-12" data-cursor="Next" @click="go">
      <div class="md:col-span-7">
        <p class="label text-mute">Next project</p>
        <h2 class="mt-5 text-display tracking-[-0.045em] transition-transform duration-1000 ease-[var(--ease)] group-hover:translate-x-3">
          {{ project.title }}
        </h2>
      </div>
      <div class="md:col-span-4 md:col-start-9">
        <GlImage ref="img" :media="project.cover" :parallax="0" class="rounded-[var(--card-r)]" />
      </div>
    </a>
  </section>
</template>
