import { GL } from '~/gl'

const RELOAD_KEY = 'gl-context-reload'

/**
 * Boots the WebGL layer on the client (never on the server) and wires the
 * route transitions:
 *   - a card / next-project click is a shared-element flight (GL.flyFrom + adopt)
 *   - every other navigation goes through the hole: cover → swap route → reveal
 * Each step has a timeout, and a failed or cancelled navigation restores the page.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const html = document.documentElement
  const plain = () => {
    html.classList.remove('gl-on')
    html.classList.add('no-gl')
    return { provide: { gl: null as GL | null } }
  }

  // the inline boot script already decided (mouse + real GPU); trust it, but double-check
  if (!html.classList.contains('gl-on') || !GL.supported()) return plain()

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
    return plain()
  }
  // tells the inline boot script that WebGL really came up (it otherwise falls back to HTML)
  html.dataset.glReady = '1'

  // context lost (GPU reset, too many tabs): reload once into a clean state — never loop
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    let last = 0
    try { last = Number(sessionStorage.getItem(RELOAD_KEY) || 0) } catch { /* private mode */ }
    if (Date.now() - last < 30_000) return
    try { sessionStorage.setItem(RELOAD_KEY, String(Date.now())) } catch { /* private mode */ }
    window.setTimeout(() => window.location.reload(), 300)
  })

  // back / forward: the next page restores its scroll position
  window.addEventListener('popstate', () => {
    gl.scroll.restoreAt = performance.now()
  })

  const router = useRouter()
  let fallback = 0
  const reveal = () => {
    clearTimeout(fallback)
    gl.transition.reveal()
  }

  router.beforeEach(async (to, from) => {
    if (!from.matched.length || to.path === from.path) return // first load / query or hash change
    if (gl.planes.hasFlight) return // the card flight is the transition
    gl.scroll.enabled = false
    try {
      await gl.transition.cover(gl.pointer.uv)
    } catch (err) {
      console.warn('[gl] cover failed', err)
    }
    clearTimeout(fallback)
    fallback = window.setTimeout(reveal, 2500) // never stay covered
  })

  // a navigation that was cancelled or failed must not leave the screen covered
  router.afterEach((_to, _from, failure) => {
    if (failure) {
      clearTimeout(fallback)
      gl.restorePage()
    }
  })
  router.onError(() => {
    clearTimeout(fallback)
    gl.restorePage()
  })

  nuxtApp.hook('page:finish', reveal)
  nuxtApp.hook('app:error', reveal)

  return { provide: { gl: gl as GL | null } }
})
