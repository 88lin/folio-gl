import type { Ref } from 'vue'
import type { FrameContext, GL, PlaneOptions, ScrollOptions } from '~/gl'
import type { DomPlane } from '~/gl/DomPlane'

/** The WebGL singleton, or null on the server / on touch devices / without WebGL2. */
export function useGl(): GL | null {
  if (!import.meta.client) return null
  return (useNuxtApp().$gl as GL | null | undefined) ?? null
}

/**
 * Mirror a DOM element with a WebGL plane for the lifetime of the component.
 * Options may be a function — it is read at mount time, when template refs exist.
 */
export function useGlPlane(el: Ref<HTMLElement | undefined | null>, opts: PlaneOptions | (() => PlaneOptions)) {
  const gl = useGl()
  const plane = shallowRef<DomPlane | null>(null)

  onMounted(() => {
    if (!gl || !el.value) return
    try {
      plane.value = gl.planes.add(el.value, typeof opts === 'function' ? opts() : opts)
    } catch (err) {
      console.warn('[gl] plane failed', err)
    }
  })
  onBeforeUnmount(() => {
    if (gl && plane.value) gl.planes.remove(plane.value)
    plane.value = null
  })

  return plane
}

/** Hand an element's scrolling over to the custom smooth scroller. */
export function useGlScroll(el: Ref<HTMLElement | undefined | null>, opts: ScrollOptions = {}) {
  const gl = useGl()
  let attached: HTMLElement | null = null
  onMounted(() => {
    if (gl && el.value) {
      attached = el.value
      gl.scroll.attach(attached, opts)
    }
  })
  onBeforeUnmount(() => {
    if (gl && attached) gl.scroll.detach(attached)
    attached = null
  })
}

/** Run a callback every WebGL frame (after scrolling, before planes are placed). */
export function useGlFrame(cb: (f: FrameContext) => void) {
  const gl = useGl()
  let off: (() => void) | null = null
  onMounted(() => {
    off = gl?.onFrame(cb) ?? null
  })
  onBeforeUnmount(() => {
    off?.()
    off = null
  })
}

/** Tint the WebGL ground while this page is mounted. */
export function useBackdrop(hex: () => string | null, strength = 1, y = 0.5) {
  const gl = useGl()
  onMounted(() => {
    gl?.backdrop.set(hex(), strength, y)
  })
  onBeforeUnmount(() => {
    gl?.backdrop.set(null)
  })
}
