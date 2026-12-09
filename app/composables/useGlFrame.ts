import type { FrameContext } from '~/gl'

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
