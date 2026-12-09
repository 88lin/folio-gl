import { GL } from '~/gl'

/**
 * Boots the WebGL layer on the client (never on the server) and wires the
 * route transitions:
 *   - a card / next-project click is a shared-element flight (GL.flyFrom + adopt)
 *   - every other navigation goes through the hole: cover → swap route → reveal
 */
export default defineNuxtPlugin((nuxtApp) => {
  const html = document.documentElement

  if (!GL.supported()) {
    html.classList.remove('gl-on')
    html.classList.add('no-gl')
    return { provide: { gl: null as GL | null } }
  }
  html.classList.remove('no-gl')
  html.classList.add('gl-on')

  const canvas = document.createElement('canvas')
  canvas.className = 'gl-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.prepend(canvas)

  let gl: GL
  try {
    gl = new GL(canvas)
  } catch (err) {
    console.warn('[gl] init failed, falling back to HTML', err)
    canvas.remove()
    html.classList.remove('gl-on')
    html.classList.add('no-gl')
    return { provide: { gl: null as GL | null } }
  }

  // context lost (GPU reset, too many tabs): reload into a clean state rather than show a black page
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    window.setTimeout(() => window.location.reload(), 300)
  })

  const router = useRouter()
  let fallback = 0

  router.beforeEach(async (to, from) => {
    if (!from.matched.length || to.path === from.path) return // first load / query or hash change
    gl.floating.hide()
    if (gl.planes.hasFlight) return
    gl.scroll.enabled = false
    await gl.transition.cover(gl.pointer.uv)
    fallback = window.setTimeout(() => gl.transition.reveal(), 3000) // never stay black
  })

  // a navigation that was cancelled or failed must not leave the screen covered
  router.afterEach((_to, _from, failure) => {
    if (failure) {
      gl.scroll.enabled = true
      gl.transition.reveal()
    }
  })

  const reveal = () => {
    clearTimeout(fallback)
    gl.transition.reveal()
  }
  nuxtApp.hook('page:finish', reveal)
  nuxtApp.hook('app:error', reveal)

  return { provide: { gl: gl as GL | null } }
})
