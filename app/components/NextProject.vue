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
  const el = img.value?.el
  if (gl && el) await gl.flyFrom(el)
  await navigateTo(to.value)
}
</script>

<template>
  <section class="page-x pt-32 md:pt-48">
    <div class="flex items-center justify-between border-t border-line pt-6 label text-mute">
      <span>(Next project)</span>
      <span>{{ project.year }}</span>
    </div>
    <a :href="href" class="group mt-10 grid items-end fluid-gap md:grid-cols-12" data-cursor="open" data-cursor-label="Next" @click="go">
      <div class="md:col-span-8">
        <p class="label text-mute">{{ project.client }}</p>
        <h2 class="mt-4 text-giant tracking-tighter transition-transform duration-1000 ease-[var(--ease-out-expo)] group-hover:translate-x-4">
          <RevealText :text="project.title" />
        </h2>
      </div>
      <div class="md:col-span-4">
        <GlImage ref="img" :media="project.cover" ratio="4 / 3" :parallax="0" class="rounded-[clamp(10px,1.1vw,16px)]" />
      </div>
    </a>
  </section>
</template>
