import type { Ref } from 'vue'
import { gsap } from 'gsap'

/** Pull an element towards the cursor while hovered; spring back on leave. */
export function useMagnetic(el: Ref<HTMLElement | undefined | null>, strength = 0.35) {
  let enabled = false
  let ox = 0
  let oy = 0

  const move = (e: PointerEvent) => {
    const node = el.value
    if (!enabled || !node || e.pointerType !== 'mouse') return
    const r = node.getBoundingClientRect()
    // subtract our own offset so the target does not chase itself
    const cx = r.left + r.width / 2 - ox
    const cy = r.top + r.height / 2 - oy
    ox = (e.clientX - cx) * strength
    oy = (e.clientY - cy) * strength
    gsap.to(node, { x: ox, y: oy, duration: 0.6, ease: 'power3.out', overwrite: 'auto' })
  }
  const leave = () => {
    const node = el.value
    if (!node) return
    ox = 0
    oy = 0
    gsap.to(node, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' })
  }

  onMounted(() => {
    const node = el.value
    if (!node) return
    enabled = matchMedia('(hover: hover) and (pointer: fine)').matches
      && !matchMedia('(prefers-reduced-motion: reduce)').matches
    node.addEventListener('pointermove', move)
    node.addEventListener('pointerleave', leave)
  })
  onBeforeUnmount(() => {
    const node = el.value
    if (!node) return
    node.removeEventListener('pointermove', move)
    node.removeEventListener('pointerleave', leave)
    gsap.killTweensOf(node)
  })
}
