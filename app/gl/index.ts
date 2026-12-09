import { gsap } from 'gsap'
import { Core } from './Core'
import { Pointer } from './Pointer'
import { Scroll } from './Scroll'
import { Planes } from './Planes'
import { Trail } from './Trail'
import { Post } from './Post'
import { Transition } from './Transition'
import { FloatingImage } from './FloatingImage'
import { Textures } from './textures'
import type { FrameContext } from './DomPlane'

export type { FrameContext } from './DomPlane'
export type { PlaneOptions } from './DomPlane'
export type { ScrollOptions } from './Scroll'

type FrameCallback = (f: FrameContext) => void

/**
 * The WebGL singleton. Frame order matters:
 *   1. scroll eases and writes the DOM transform
 *   2. page frame callbacks (e.g. the home rail wraps its items)
 *   3. planes read the DOM rects and place meshes
 *   4. trail simulates, floating image follows the cursor
 *   5. scene → offscreen target → post → screen
 */
export class GL {
  readonly core: Core
  readonly textures: Textures
  readonly pointer = new Pointer()
  readonly scroll = new Scroll()
  readonly planes: Planes
  readonly trail: Trail
  readonly post: Post
  readonly transition: Transition
  readonly floating: FloatingImage

  /** False until the intro loader has finished — planes wait for it before revealing. */
  ready = false

  private frameCbs = new Set<FrameCallback>()
  private frame: FrameContext = { dt: 0, time: 0, vel: 0, axis: 'y', ready: false, small: false, px: 0, py: 0 }

  static supported() {
    try {
      return !!document.createElement('canvas').getContext('webgl2')
    } catch {
      return false
    }
  }

  constructor(canvas: HTMLCanvasElement) {
    this.core = new Core(canvas)
    this.textures = new Textures(this.core.renderer)
    this.planes = new Planes(this.core, this.textures)
    this.trail = new Trail(this.core, this.pointer)
    this.post = new Post(this.core, this.trail)
    this.transition = new Transition(this.post)
    this.floating = new FloatingImage(this.core, this.textures, this.pointer)

    this.core.onResize(() => this.scroll.measure())
    gsap.ticker.add(this.tick) // one clock for GSAP tweens and rendering (rAF pauses in hidden tabs)
  }

  onFrame(cb: FrameCallback) {
    this.frameCbs.add(cb)
    return () => {
      this.frameCbs.delete(cb)
    }
  }

  /** Preload textures, reporting 0..1 progress. Failures count as loaded. */
  async preload(urls: string[], onProgress?: (p: number) => void) {
    const unique = [...new Set(urls)]
    if (!unique.length) {
      onProgress?.(1)
      return
    }
    let done = 0
    await Promise.all(unique.map((u) =>
      this.textures.preload(u).catch(() => null).finally(() => {
        done++
        onProgress?.(done / unique.length)
      }),
    ))
  }

  /**
   * Card / image click → shared-element flight. Freezes the plane drawn for
   * `el`, fades everything else and resolves when the route may change.
   */
  async flyFrom(el: HTMLElement) {
    this.scroll.enabled = false
    this.floating.hide()
    const page = document.querySelector<HTMLElement>('[data-page]')
    if (page) gsap.to(page, { opacity: 0, duration: 0.35, ease: 'power2.out' })
    return this.planes.handoff(el)
  }

  private tick = (time: number, deltaMs: number) => {
    const dt = Math.min(deltaMs / 1000, 1 / 20) // clamp tab-switch spikes

    this.pointer.update(dt)
    this.scroll.update(dt)

    const f = this.frame
    f.dt = dt
    f.time = time
    f.vel = this.scroll.velocity
    f.axis = this.scroll.axis
    f.ready = this.ready
    f.small = this.core.small
    f.px = this.pointer.x
    f.py = this.pointer.y

    for (const cb of this.frameCbs) cb(f)
    this.planes.update(f)
    this.trail.update(dt)
    this.floating.update(dt, time)

    const { renderer, scene, camera, target } = this.core
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    this.post.render(time)
  }
}
