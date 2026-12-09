import type { Ref } from 'vue'
import type { ScrollOptions } from '~/gl'

/** Hand an element's scrolling over to the custom smooth scroller. */
export function useGlScroll(el: Ref<HTMLElement | undefined | null>, opts: ScrollOptions = {}) {
  const gl = useGl()
  onMounted(() => {
    if (gl && el.value) gl.scroll.attach(el.value, opts)
  })
  onBeforeUnmount(() => {
    if (gl && el.value) gl.scroll.detach(el.value)
  })
}
