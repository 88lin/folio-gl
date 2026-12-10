import { gsap } from 'gsap'
import { Core } from './Core'
import { Pointer } from './Pointer'
import { Scroll } from './Scroll'
import { Planes } from './Planes'
import { Backdrop } from './Backdrop'
import { Trail } from './Trail'
import { Afterimage } from './Afterimage'
import { Post } from './Post'
import { Transition } from './Transition'
import { Textures } from './textures'
import { GL_CONFIG } from './config'
import type { FrameContext } from './DomPlane'

export type { FrameContext, PlaneOptions } from './DomPlane'
export type { ScrollOptions } from './Scroll'

type FrameCallback = (f: FrameContext) => void

/**
 * The WebGL singleton. Frame order matters:
 *   1. pointer probe + scroll writes the DOM transform
 *   2. planes read their (cached) layout position and place meshes
 *   3. page frame callbacks (the home page tracks its centred card from the plane rects)
 *   4. backdrop + trail
 *   5. scene → offscreen target → post → screen — only when something actually moved
 */
export class GL {
  readonly core: Core
  readonly textures: Textures
  readonly pointer = new Pointer()
  readonly scroll = new Scroll()
  readonly planes: Planes
  readonly backdrop: Backdrop
  readonly trail: Trail
  readonly after: Afterimage
  readonly post: Post
  readonly transition: Transition

  private ready = false
  private readyAt = -1
  private frameCbs = new Set<FrameCallback>()
  private frame: FrameContext = {
    dt: 0, time: 0, vel: 0, axis: 'y', ready: false, readyAt: -1, small: false, px: 0, py: 0, target: null,
  }
  /** Something outside the simulation changed the picture (resize, tab back) — draw once. */
  private dirty = true
  private sig = ''
  private lastRender = -1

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
    this.planes = new Planes(this.core, this.textures, this.scroll)
    this.backdrop = new Backdrop(this.core)
    this.trail = new Trail(this.core, this.pointer)
    this.after = new Afterimage(this.core)
    this.post = new Post(this.core, this.trail, this.after)
    this.transition = new Transition(this.post)

    this.core.onResize(() => {
      this.scroll.measure()
      this.dirty = true
    })
    this.scroll.onLayout(() => this.planes.invalidate())
    // late layout: web fonts and images can move planes that were already measured
    document.fonts?.ready.then(() => this.planes.invalidate())
    window.addEventListener('load', () => this.planes.invalidate())
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.dirty = true
    })
    gsap.ticker.add(this.tick) // one clock for GSAP tweens and rendering (rAF pauses in hidden tabs)

    // never wait forever for the intro
    window.setTimeout(() => this.setReady(), GL_CONFIG.failsafe.ready)
  }

  /** Called by the intro loader when it lifts. Planes start revealing after this. */
  setReady() {
    if (this.ready) return
    this.ready = true
    this.readyAt = gsap.ticker.time
  }

  onFrame(cb: FrameCallback) {
    this.frameCbs.add(cb)
    return () => {
      this.frameCbs.delete(cb)
    }
  }

  /** Preload textures, reporting 0..1 progress. Failures count as loaded. */
  async preload(urls: string[], onProgress?: (p: number) => void) {
    const unique = [...new Set(urls)].filter(Boolean)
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
  async flyFrom(el: HTMLElement, label: HTMLElement | null = null) {
    this.scroll.enabled = false
    const page = document.querySelector<HTMLElement>('[data-page]')
    if (page) {
      gsap.killTweensOf(page)
      gsap.to(page, { opacity: 0, duration: 0.35, ease: 'power2.out' })
    }
    return this.planes.handoff(el, label)
  }

  /** A navigation was cancelled or failed: undo whatever the transition started. */
  restorePage() {
    this.planes.cancelFlight()
    this.transition.reset()
    this.scroll.enabled = true
  }

  private tick = (time: number, deltaMs: number) => {
    const dt = Math.min(Math.max(deltaMs, 0) / 1000, 1 / 20) // clamp tab-switch spikes

    this.pointer.probe()
    this.scroll.update(dt)

    const f = this.frame
    f.dt = dt
    f.time = time
    f.vel = this.scroll.velocity
    f.axis = this.scroll.axis
    f.ready = this.ready
    f.readyAt = this.readyAt
    f.small = this.core.small
    f.px = this.pointer.x
    f.py = this.pointer.y
    f.target = this.pointer.target

    this.planes.update(f)
    // the cursor is a light: it follows the pointer and takes the colour of what is under it
    this.backdrop.setCursor(
      this.pointer.uv.x,
      this.pointer.uv.y,
      this.planes.hovered?.tone ?? null,
      this.pointer.active && this.pointer.mouse,
    )
    for (const cb of this.frameCbs) {
      try {
        cb(f)
      } catch (err) {
        console.warn('[gl] frame callback failed', err)
      }
    }
    this.backdrop.update(dt)
    this.trail.update(dt)

    // Draw only when something moved. The signature covers every value written to the GPU,
    // `busy` covers the time-driven shaders (hover drift, the hole's rim), the afterimage
    // keeps drawing while a trail fades, and the heartbeat repaints twice a second so a
    // missed change can never leave a stale frame for long.
    const busy = this.scroll.busy || this.planes.busy || this.backdrop.busy || this.trail.busy || this.transition.busy
    const sig = `${this.scroll.sig}|${this.planes.sig}|${this.backdrop.sig}|${this.trail.sig}|${this.transition.sig}`
    const moving = busy || sig !== this.sig
    if (!this.dirty && !moving && !this.after.busy(time) && time - this.lastRender < 0.5) return
    this.dirty = false
    this.sig = sig
    this.lastRender = time

    const { renderer, scene, camera, target } = this.core
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    this.after.update(renderer, target.texture, time, dt, moving)
    this.post.render(time)
  }
}
