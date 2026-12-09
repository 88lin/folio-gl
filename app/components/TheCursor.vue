<script setup lang="ts">
import { gsap } from 'gsap'

/**
 * Custom cursor. States come from the element under the pointer:
 *   [data-cursor="view|open|drag"] (+ optional data-cursor-label) → labelled disc
 *   a, button → ring
 * Fine pointers only; touch devices keep their native behaviour.
 */
const LABELS: Record<string, string> = { view: 'View', open: 'Open', drag: 'Drag' }

const el = ref<HTMLElement>()
const state = ref('default')
const label = ref('')
const active = ref(false)
const down = ref(false)
const route = useRoute()

let cleanup: (() => void) | null = null

function resolve(target: EventTarget | null) {
  const t = (target as Element | null)?.closest?.('[data-cursor], a, button, [role="button"], label')
  if (!t) {
    state.value = 'default'
    label.value = ''
  } else if (t.hasAttribute('data-cursor')) {
    const s = t.getAttribute('data-cursor') || 'default'
    state.value = s
    label.value = t.getAttribute('data-cursor-label') ?? LABELS[s] ?? ''
  } else {
    state.value = 'link'
    label.value = ''
  }
}

onMounted(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
  const html = document.documentElement
  html.classList.add('has-cursor')

  let x = window.innerWidth / 2
  let y = window.innerHeight / 2
  let cx = x
  let cy = y

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    x = e.clientX
    y = e.clientY
    if (!active.value) {
      cx = x
      cy = y
    }
    active.value = true
  }
  const onOver = (e: PointerEvent) => resolve(e.target)
  const onDown = () => { down.value = true }
  const onUp = () => { down.value = false }
  const onLeave = () => { active.value = false }

  const tick = (_t: number, deltaMs: number) => {
    const k = 1 - Math.exp(-(deltaMs / 1000) * 20)
    cx += (x - cx) * k
    cy += (y - cy) * k
    if (el.value) el.value.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`
  }

  window.addEventListener('pointermove', onMove, { passive: true })
  document.addEventListener('pointerover', onOver, { passive: true })
  window.addEventListener('pointerdown', onDown, { passive: true })
  window.addEventListener('pointerup', onUp, { passive: true })
  html.addEventListener('pointerleave', onLeave)
  gsap.ticker.add(tick)

  cleanup = () => {
    window.removeEventListener('pointermove', onMove)
    document.removeEventListener('pointerover', onOver)
    window.removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointerup', onUp)
    html.removeEventListener('pointerleave', onLeave)
    gsap.ticker.remove(tick)
    html.classList.remove('has-cursor')
  }
})

onBeforeUnmount(() => cleanup?.())

// the element under the cursor changes with the page — re-resolve on the next frame
watch(() => route.path, () => {
  state.value = 'default'
  label.value = ''
})
</script>

<template>
  <div ref="el" class="cursor" :class="{ 'is-active': active, 'is-down': down }" :data-state="state" aria-hidden="true">
    <div class="cursor__ball">
      <span class="cursor__label">{{ label }}</span>
    </div>
  </div>
</template>
