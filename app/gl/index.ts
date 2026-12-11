import { gsap } from 'gsap'
import { Core } from './Core'
import { Pointer } from './Pointer'
import { Scroll } from './Scroll'
import { Planes } from './Planes'
import { Backdrop } from './Backdrop'
import { Trail } from './Trail'
import { Post } from './Post'
import { Transition } from './Transition'
import { Textures } from './textures'
import { GL_CONFIG } from './config'
import { type Rect, damp, rectOf } from './utils'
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
  readonly post: Post
  readonly transition: Transition

  private ready = false
  private readyAt = -1
  private frameCbs = new Set<FrameCallback>()
  private frame: FrameContext = {
    dt: 0, time: 0, vel: 0, axis: 'y', ready: false, readyAt: -1, small: false, px: 0, py: 0, target: null,
    clip: null, clipRadius: 0,
  }
  /** Something outside the simulation changed the picture (resize, tab back) — draw once. */
  private dirty = true
  private sig = ''
  private lastRender = -1
  /** The panel a project opens into; its rect is read once a frame and shared. */
  private sheetEl: HTMLElement | null = null
  private sheetRadius = 0
  private sheetAlpha = 0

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
    this.post = new Post(this.core, this.trail)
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

  /**
   * The panel a project opens into. Its rect is read once per frame and shared by the
   * backdrop (which paints it) and the planes inside it (which clip to it).
   */
  setSheet(el: HTMLElement | null) {
    this.sheetEl = el
    this.sheetRadius = el ? parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 : 0
    if (el) this.dirty = true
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

    // one read of the sheet per frame, shared by everything that needs it
    const sheet: Rect | null = this.sheetEl?.isConnected ? rectOf(this.sheetEl) : null
    if (!sheet) this.sheetEl = null
    this.sheetAlpha = damp(this.sheetAlpha, sheet ? 1 : 0, 18, dt)
    if (Math.abs(this.sheetAlpha - (sheet ? 1 : 0)) < 0.004) this.sheetAlpha = sheet ? 1 : 0
    f.clip = sheet
    f.clipRadius = this.sheetRadius
    this.backdrop.setSheet(sheet, this.sheetRadius, this.sheetAlpha)

    this.planes.update(f)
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
    // `busy` covers the time-driven shaders (hover drift, the hole's rim), and the heartbeat
    // repaints twice a second so a missed change can never leave a stale frame for long.
    const busy = this.scroll.busy || this.planes.busy || this.backdrop.busy || this.trail.busy || this.transition.busy
    const sig = `${this.scroll.sig}|${this.planes.sig}|${this.backdrop.sig}|${this.trail.sig}|${this.transition.sig}`
    if (!this.dirty && !busy && sig === this.sig && time - this.lastRender < 0.5) return
    this.dirty = false
    this.sig = sig
    this.lastRender = time

    const { renderer, scene, camera, target } = this.core
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    this.post.render(time)
  }
}
