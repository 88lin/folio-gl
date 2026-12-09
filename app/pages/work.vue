<script setup lang="ts">
const site = useSite()
const { data: projects } = await useProjects()

const list = computed(() => projects.value ?? [])
const pad = (n: number) => String(n).padStart(2, '0')

const content = ref<HTMLElement>()
useGlScroll(content, { axis: 'y', key: 'work' })

usePageSeo(() => ({
  title: `Index — ${site.name}`,
  description: `Every project by ${site.name}: ${list.value.map((p) => p.title).join(', ')}.`,
  path: '/work',
}))

// ── cursor preview (mouse only, plain DOM) ──
const preview = ref<HTMLElement>()
const current = ref(-1)
const shown = ref(false)
const ready = ref(false)
let stop: (() => void) | null = null

onMounted(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  let x = 0
  let y = 0
  let px = 0
  let py = 0
  let rot = 0
  let inside = false
  let raf = 0
  let last = performance.now()

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    x = e.clientX
    y = e.clientY
    if (!inside) {
      px = x
      py = y
      inside = true
      ready.value = true
    }
  }
  const onLeave = () => {
    inside = false
  }
  const loop = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    const k = still ? 1 : 1 - Math.exp(-dt * 9)
    const prev = px
    px += (x - px) * k
    py += (y - py) * k
    const vx = dt > 0 ? (px - prev) / dt : 0
    const targetRot = still ? 0 : Math.max(-9, Math.min(9, vx * 0.012))
    rot += (targetRot - rot) * (1 - Math.exp(-dt * 8))

    let idx = -1
    if (inside) {
      const hit = document.elementFromPoint(x, y)?.closest?.('[data-row]')
      if (hit) idx = Number(hit.getAttribute('data-row'))
    }
    if (idx >= 0 && idx !== current.value) current.value = idx
    if (shown.value !== idx >= 0) shown.value = idx >= 0
    if (preview.value) preview.value.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg)`
    raf = requestAnimationFrame(loop)
  }

  window.addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  window.addEventListener('blur', onLeave)
  raf = requestAnimationFrame(loop)
  stop = () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('pointermove', onMove)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    window.removeEventListener('blur', onLeave)
  }
})
onBeforeUnmount(() => stop?.())
</script>

<template>
  <main data-page>
    <div ref="content" class="will-change-transform">
      <section class="gutter pt-[calc(var(--header-h)+3rem)] md:pt-[calc(var(--header-h)+5rem)]">
        <div class="rise label flex items-end justify-between text-mute" style="--d: 0.05s">
          <h1>Index</h1>
          <span class="tabular-nums">{{ pad(list.length) }} projects</span>
        </div>

        <ul class="work-list mt-6 border-t border-line">
          <li v-for="(p, i) in list" :key="p.slug" class="work-row border-b border-line" :data-row="i">
            <!-- the entrance lives on the link, so the row's own opacity stays free for the hover dim -->
            <NuxtLink
              :to="`/projects/${p.slug}`"
              class="rise grid grid-cols-12 items-baseline gap-x-4 gap-y-2 py-5 md:py-6"
              :style="{ '--d': `${(0.1 + Math.min(i, 8) * 0.05).toFixed(2)}s` }"
              data-cursor="Open"
            >
              <span class="label col-span-2 tabular-nums text-mute md:col-span-1">{{ pad(i + 1) }}</span>
              <span class="col-span-10 min-w-0 md:col-span-8">
                <span class="work-title text-display tracking-[-0.045em]">{{ p.title }}</span>
              </span>
              <span class="label col-span-10 col-start-3 text-mute md:col-span-3 md:col-start-auto md:text-right">
                {{ p.client }} <span class="text-faint">· {{ p.year }}</span>
              </span>
            </NuxtLink>
          </li>
        </ul>
      </section>

      <SiteFooter />
    </div>

    <div ref="preview" class="preview" :class="{ 'is-on': shown, 'is-ready': ready }" aria-hidden="true">
      <div class="preview__inner">
        <img
          v-for="(p, i) in list"
          :key="p.slug"
          :src="p.cover.url"
          alt=""
          :class="{ 'is-active': i === current }"
          decoding="async"
        >
      </div>
    </div>
  </main>
</template>
