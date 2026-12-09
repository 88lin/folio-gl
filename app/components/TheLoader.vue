<script setup lang="ts">
import { gsap } from 'gsap'

/**
 * First-load intro: preloads every cover texture, counts 000 → 100, then lifts
 * like a curtain. Sets `intro` (and gl.ready) so the page can choreograph its entrance.
 * Shown once per visit; client-side navigations never see it.
 */
const site = useSite()
const intro = useIntro()
const gl = useGl()
const { data: projects } = await useProjects()

const count = ref(0)
const out = ref(false)
const gone = ref(intro.value)
const label = computed(() => String(Math.min(100, Math.round(count.value))).padStart(3, '0'))
const year = new Date().getFullYear()

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

function preloadImages(urls: string[], onProgress: (p: number) => void) {
  if (!urls.length) return Promise.resolve(onProgress(1))
  let done = 0
  return Promise.all(urls.map((src) => new Promise<void>((resolve) => {
    const img = new Image()
    img.onload = img.onerror = () => {
      onProgress(++done / urls.length)
      resolve()
    }
    img.src = src
  })))
}

onMounted(async () => {
  if (gone.value) return
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const urls = (projects.value ?? []).map((p) => p.cover.url)
  const counter = { value: 0 }
  const onProgress = (p: number) => {
    gsap.to(counter, {
      value: p * 100,
      duration: 0.9,
      ease: 'power2.out',
      overwrite: true,
      onUpdate: () => { count.value = counter.value },
    })
  }

  try {
    const work = Promise.all([
      gl ? gl.preload(urls, onProgress) : preloadImages(urls, onProgress),
      document.fonts?.ready,
      wait(reduce ? 150 : 1300),
    ])
    await Promise.race([work, wait(7000)]) // slow network: don't hold the page hostage
    await new Promise<void>((resolve) => {
      gsap.to(counter, {
        value: 100,
        duration: reduce ? 0.01 : 0.45,
        ease: 'power2.inOut',
        overwrite: true,
        onUpdate: () => { count.value = counter.value },
        onComplete: () => resolve(),
      })
    })
  } catch (err) {
    console.warn('[loader]', err)
  } finally {
    out.value = true
    await wait(reduce ? 0 : 280)
    intro.value = true
    if (gl) gl.ready = true
    await wait(reduce ? 0 : 1100)
    gone.value = true
  }
})
</script>

<template>
  <div v-if="!gone" class="loader" :class="{ 'is-out': out }" aria-hidden="true">
    <div class="absolute inset-x-0 top-0 page-x flex items-start justify-between pt-5 md:pt-7 label text-mute">
      <span><span class="text-bone">{{ site.name }}</span> — {{ site.role }}</span>
      <span>Portfolio © {{ year }}</span>
    </div>

    <div class="w-full flex items-end justify-between gap-6">
      <span class="text-giant font-light tabular-nums tracking-tighter leading-none">{{ label }}</span>
      <span class="label text-mute pb-3 text-right">
        Gathering light<br>
        <span class="text-faint">{{ projects?.length ?? 0 }} projects</span>
      </span>
    </div>

    <div class="absolute inset-x-0 bottom-0 h-px bg-line">
      <span class="block h-full origin-left bg-ember" :style="{ transform: `scaleX(${count / 100})` }" />
    </div>
  </div>
</template>
