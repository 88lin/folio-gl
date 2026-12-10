<script setup lang="ts">
import { gsap } from 'gsap'

/**
 * A small disc that follows the mouse over [data-cursor] elements and shows
 * their label ("View", "Next"…). The native cursor is never hidden anywhere else.
 * The element under the cursor is re-resolved every frame, so the label stays
 * right while the page scrolls underneath a still mouse. Fine pointers only.
 */
const el = ref<HTMLElement>()
const text = ref('')
const on = ref(false)
const lit = ref(false)

let cleanup: (() => void) | null = null

onMounted(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
  const html = document.documentElement

  let x = -200
  let y = -200
  let cx = x
  let cy = y
  let inside = false

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    x = e.clientX
    y = e.clientY
    if (!inside) {
      cx = x
      cy = y
      inside = true
      html.classList.add('has-cursor')
    }
  }
  const onLeave = () => {
    inside = false
  }

  const tick = (_t: number, deltaMs: number) => {
    const k = 1 - Math.exp(-(Math.max(deltaMs, 0) / 1000) * 14)
    cx += (x - cx) * k
    cy += (y - cy) * k
    if (el.value) el.value.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`

    let label = ''
    if (inside && !html.classList.contains('is-grabbing')) {
      const hit = document.elementFromPoint(x, y)?.closest?.('[data-cursor]')
      label = hit?.getAttribute('data-cursor') ?? ''
    }
    if (label) text.value = label
    if (on.value !== !!label) on.value = !!label
    if (lit.value !== inside) lit.value = inside
  }

  window.addEventListener('pointermove', onMove, { passive: true })
  html.addEventListener('pointerleave', onLeave)
  window.addEventListener('blur', onLeave)
  gsap.ticker.add(tick)

  cleanup = () => {
    window.removeEventListener('pointermove', onMove)
    html.removeEventListener('pointerleave', onLeave)
    window.removeEventListener('blur', onLeave)
    gsap.ticker.remove(tick)
    html.classList.remove('has-cursor')
  }
})

onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <div ref="el" class="cursor" :class="{ 'is-on': on, 'is-lit': lit }" aria-hidden="true">
    <div class="cursor__light" />
    <div class="cursor__disc">{{ text }}</div>
  </div>
</template>
