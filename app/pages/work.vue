<script setup lang="ts">
const site = useSite()
const gl = useGl()
const { data: projects } = await useProjects()

const list = computed(() => projects.value ?? [])
const pad = (n: number) => String(n).padStart(2, '0')

const content = ref<HTMLElement>()
const listEl = ref<HTMLElement>()
useGlScroll(content, { axis: 'y', key: 'work' })

usePageSeo(() => ({
  title: `Index — ${site.name}`,
  description: `Every project by ${site.name}: ${list.value.map((p) => p.title).join(', ')}.`,
  path: '/work',
}))

// ── the titles' weight follows the scroll ──
// Inter Tight is variable (100–900), so the list gets heavier as you fall and lighter
// as you rise, and settles back to 400 when the scroll comes to rest.
let velRaf = 0
onMounted(() => {
  let last = 0
  let lastT = performance.now()
  let vel = 0
  const loop = (now: number) => {
    velRaf = requestAnimationFrame(loop)
    const pos = gl ? gl.scroll.current : window.scrollY
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000))
    const v = (pos - last) / dt
    last = pos
    lastT = now
    vel += (Math.min(1, Math.max(-1, v / 2400)) - vel) * (1 - Math.exp(-dt * 9))
    if (Math.abs(vel) < 0.004) vel = 0
    listEl.value?.style.setProperty('--vel', vel.toFixed(3))
  }
  velRaf = requestAnimationFrame(loop)
})
onBeforeUnmount(() => cancelAnimationFrame(velRaf))

// ── cursor preview (mouse only, plain DOM) ──
// Follows the cursor with a little lag and tilts with its velocity, like a
// card held by one corner. Numbers after the reference: follow 10, jelly 8,
// tilt 0.35 rad at ~1500 px/s.
const preview = ref<HTMLElement>()
const frame = ref<HTMLElement>()
const current = ref(-1)
const shown = ref(false)
const ready = ref(false)
let stop: (() => void) | null = null

onMounted(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const TILT = 20 // degrees at full speed
  const NORM = 1500 // px/s
  let x = 0
  let y = 0
  let px = 0
  let py = 0
  let vx = 0
  let vy = 0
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
      vx = vy = 0
      inside = true
      ready.value = true
    }
  }
  const onLeave = () => {
    inside = false
  }
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop)
    const dt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000))
    last = now
    const k = still ? 1 : 1 - Math.exp(-dt * 10)
    const ox = px
    const oy = py
    px += (x - px) * k
    py += (y - py) * k
    const j = 1 - Math.exp(-dt * 8)
    vx += ((px - ox) / dt - vx) * j
    vy += ((py - oy) / dt - vy) * j

    let idx = -1
    if (inside) {
      const hit = document.elementFromPoint(x, y)?.closest?.('[data-row]')
      if (hit) idx = Number(hit.getAttribute('data-row'))
    }
    if (idx >= 0 && idx !== current.value) current.value = idx
    if (shown.value !== idx >= 0) shown.value = idx >= 0

    if (preview.value) preview.value.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`
    if (frame.value) {
      const ry = still ? 0 : Math.tanh(vx / NORM) * TILT
      const rx = still ? 0 : -Math.tanh(vy / NORM) * TILT
      frame.value.style.setProperty('--ry', `${ry.toFixed(2)}deg`)
      frame.value.style.setProperty('--rx', `${rx.toFixed(2)}deg`)
    }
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
      <section class="page-top gutter">
        <div class="rise bar-row t-label" style="--d: 0.05s">
          <h1>Index</h1>
          <span class="num">{{ pad(list.length) }} projects, 2024 — 2026</span>
        </div>

        <ul ref="listEl" class="index__list">
          <li v-for="(p, i) in list" :key="p.slug" class="index__row" :data-row="i">
            <!-- the entrance lives on the link, so the row's own opacity stays free for the hover dim -->
            <NuxtLink
              :to="`/projects/${p.slug}`"
              class="index__link rise"
              :style="{ '--d': `${(0.1 + Math.min(i, 8) * 0.05).toFixed(2)}s` }"
              data-cursor="Open"
            >
              <span class="index__num t-label num">{{ pad(i + 1) }}</span>
              <span class="index__title-wrap"><span class="index__title">{{ p.title }}</span></span>
              <span class="index__meta">{{ p.client }}</span>
              <span class="index__year t-label num">{{ p.year }}</span>
            </NuxtLink>
          </li>
        </ul>
      </section>

      <SiteFooter />
    </div>

    <div ref="preview" class="preview" :class="{ 'is-on': shown, 'is-ready': ready }" aria-hidden="true">
      <div ref="frame" class="preview__frame">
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
