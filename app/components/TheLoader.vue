<script setup lang="ts">
import { gsap } from 'gsap'

/**
 * First-load intro: preloads the images on the first screen, counts 000 → 100,
 * then fades. Marks `html.intro-done` (which starts the entrance animations)
 * and tells WebGL to start revealing. Client-side navigations never see it.
 * Three independent failsafes: a 4 s cap here, a CSS animation at 4.5 s and the
 * inline boot script adding `intro-done` at 4.5 s.
 */
const site = useSite()
const gl = useGl()

const count = ref(0)
const out = ref(false)
const gone = ref(false)
const label = computed(() => String(Math.min(100, Math.round(count.value))).padStart(3, '0'))

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

function preloadImages(urls: string[], onProgress: (p: number) => void) {
  if (!urls.length) {
    onProgress(1)
    return Promise.resolve()
  }
  let done = 0
  return Promise.all(urls.map((src) => new Promise<void>((resolve) => {
    const img = new Image()
    img.onload = img.onerror = () => {
      onProgress(++done / urls.length)
      resolve()
    }
    img.src = src
  }))).then(() => undefined)
}

function finish() {
  document.documentElement.classList.add('intro-done')
  gl?.setReady()
}

onMounted(async () => {
  const html = document.documentElement
  if (html.classList.contains('intro-done')) {
    // the failsafe already fired (very slow first load) — get out of the way
    finish()
    gone.value = true
    return
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const urls = [...document.querySelectorAll<HTMLImageElement>('[data-gl] img')]
    .map((img) => img.currentSrc || img.src)
    .filter(Boolean)
    .slice(0, 8)

  const counter = { value: 0 }
  const show = () => { count.value = counter.value }
  const onProgress = (p: number) => {
    gsap.to(counter, { value: p * 100, duration: 0.8, ease: 'power2.out', overwrite: true, onUpdate: show })
  }

  try {
    const work = Promise.all([
      gl ? gl.preload(urls, onProgress) : preloadImages(urls, onProgress),
      document.fonts?.ready ?? Promise.resolve(),
      wait(reduce ? 100 : 900),
    ])
    await Promise.race([work, wait(4000)])
    gsap.killTweensOf(counter)
    await new Promise<void>((resolve) => {
      gsap.to(counter, { value: 100, duration: reduce ? 0.01 : 0.35, ease: 'power2.inOut', onUpdate: show, onComplete: () => resolve() })
      setTimeout(resolve, 800)
    })
  } catch (err) {
    console.warn('[loader]', err)
  } finally {
    count.value = 100
    out.value = true
    finish()
    await wait(900)
    gone.value = true
  }
})
</script>

<template>
  <div v-if="!gone" class="loader" :class="{ 'is-out': out }" aria-hidden="true">
    <span class="label text-mute"><span class="text-paper">{{ site.name }}</span> — {{ site.role }}</span>
    <span class="text-lead tabular-nums tracking-tight">{{ label }}</span>
    <span class="loader__bar"><span :style="{ transform: `scaleX(${count / 100})` }" /></span>
  </div>
</template>
