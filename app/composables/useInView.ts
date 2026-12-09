import type { Ref } from 'vue'

/** Becomes true the first time the element enters the viewport (and stays true). */
export function useInView(el: Ref<HTMLElement | undefined | null>, threshold = 0.15) {
  const seen = ref(false)
  let io: IntersectionObserver | null = null
  onMounted(() => {
    if (!el.value) return
    if (typeof IntersectionObserver === 'undefined') {
      seen.value = true
      return
    }
    io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        seen.value = true
        io?.disconnect()
        io = null
      }
    }, { threshold })
    io.observe(el.value)
  })
  onBeforeUnmount(() => io?.disconnect())
  return seen
}
