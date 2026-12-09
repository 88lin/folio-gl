import type { Ref } from 'vue'
import type { PlaneOptions } from '~/gl'
import type { DomPlane } from '~/gl/DomPlane'

/** Mirror a DOM element with a WebGL plane for the lifetime of the component. */
export function useGlPlane(el: Ref<HTMLElement | undefined | null>, opts: PlaneOptions) {
  const gl = useGl() // resolved during setup; null on the server / without WebGL
  const plane = shallowRef<DomPlane | null>(null)

  onMounted(() => {
    if (gl && el.value) plane.value = gl.planes.add(el.value, opts)
  })
  onBeforeUnmount(() => {
    if (gl && plane.value) gl.planes.remove(plane.value)
    plane.value = null
  })

  return plane
}
