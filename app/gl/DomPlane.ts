import * as THREE from 'three'
import { gsap } from 'gsap'
import type { Core } from './Core'
import { CAMERA_Z } from './Core'
import type { Textures } from './textures'
import { textureSize } from './textures'
import type { Scroll } from './Scroll'
import { GL_CONFIG } from './config'
import { type Rect, clamp, color, damp, lerp, lerpRect, radiusOf, rectOf, reducedMotion, tween } from './utils'
import { NOISE, SHAPE } from './shaders/chunks'
import vertexShader from './shaders/card.vert?raw'
import cardFrag from './shaders/card.frag?raw'

const C = GL_CONFIG.card
const fragmentShader = NOISE + SHAPE + cardFrag

/** `?gldebug` → compare the cached rects with the real ones and warn when they drift apart. */
const DEBUG = typeof location !== 'undefined' && new URLSearchParams(location.search).has('gldebug')

export interface PlaneOptions {
  src: string
  /** Stagger for the first reveal (seconds) — only used while the intro is playing. */
  delay?: number
  /** Curved-screen lean on horizontal rails. */
  lean?: boolean
  /** Image travel inside its frame, 0 = off. */
  parallax?: number
  /** Planes in the same group dim each other on hover. */
  group?: string
  /** Take over a plane that is mid-handoff (card → hero) if it shows the same image. */
  adopt?: boolean
  /** A DOM label inside the element that should follow the plane's lean (perspective). */
  label?: HTMLElement | null
  /** Where the subject sits in the image (0..1) — keeps it in frame when the card crops. */
  focus?: { x: number; y: number }
  /** Looping clip that plays inside the frame while it is hovered. */
  video?: string
  /** Colour the page's cursor light takes on while this plane is hovered. */
  tone?: string
  /** Zoom in when the plane first scrolls into view (off for an endless rail). */
  revealOnEnter?: boolean
}

export interface FrameContext {
  dt: number
  time: number
  vel: number
  axis: 'x' | 'y'
  ready: boolean
  /** gsap time at which `ready` became true (-1 before that). */
  readyAt: number
  small: boolean
  px: number
  py: number
  /** Element under a still mouse cursor (null for touch / outside the window). */
  target: Element | null
}

export interface PlaneHost {
  readonly hovered: DomPlane | null
}

let sharedGeometry: THREE.PlaneGeometry | null = null
/** Unit plane, subdivided so the vertex shader can bend it. */
const geometry = () => (sharedGeometry ??= new THREE.PlaneGeometry(1, 1, 40, 24))

/**
 * One decoder per clip, shared by every plane that shows it. The endless rail repeats
 * cards, so the same file can be on screen three times at once.
 */
interface Clip {
  src: string
  el: HTMLVideoElement
  tex: THREE.VideoTexture
  ready: boolean
  /** Planes currently holding it. */
  refs: number
  /** Planes currently hovering it. */
  wanted: number
  onReady: Set<() => void>
}

const clips = new Map<string, Clip>()

function acquireClip(src: string): Clip {
  let c = clips.get(src)
  if (!c) {
    const el = document.createElement('video')
    el.muted = true
    el.loop = true
    el.playsInline = true
    el.preload = 'auto'
    el.crossOrigin = 'anonymous'
    const tex = new THREE.VideoTexture(el)
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.generateMipmaps = false
    c = { src, el, tex, ready: false, refs: 0, wanted: 0, onReady: new Set() }
    el.addEventListener('loadeddata', () => {
      c!.ready = true
      for (const cb of c!.onReady) cb()
    })
    el.src = src
    el.load()
    clips.set(src, c)
  }
  c.refs++
  return c
}

function releaseClip(c: Clip) {
  c.refs--
  if (c.refs > 0 || clips.get(c.src) !== c) return
  c.el.pause()
  c.el.removeAttribute('src')
  c.el.load() // frees the decoder and the connection
  c.tex.dispose()
  clips.delete(c.src)
}

/**
 * One DOM element ↔ one mesh. Every frame the element's rect is read and the
 * mesh is placed on it (1 unit = 1 px at z = 0). Layout stays in CSS; the
 * picture, its corners and all of its motion live in the shader.
 */
export class DomPlane {
  el: HTMLElement | null
  rect: Rect = { x: 0, y: 0, w: 0, h: 0 }
  readonly src: string
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  group: string
  tone: string | null

  private lean: boolean
  private parallax: number
  private baseZoom: number
  private radius: number
  private label: HTMLElement | null
  private labelAnchor: { x: number; y: number } | null = null
  private labelWritten = ''
  private flight: { from: Rect; fromRadius: number; t: number } | null = null
  private revealed = false
  private disposed = false
  private delay: number
  private readonly still = reducedMotion()
  /** Layout position without the scroller's transform, re-read only when layout can have changed. */
  private base: Rect | null = null
  /** Whether `el` sits inside the element the scroller is attached to. */
  private inScroll = false
  private videoSrc: string | null
  private clip: Clip | null = null
  private wants = false
  private videoQueued = false
  private revealOnEnter: boolean

  constructor(
    private core: Core,
    private textures: Textures,
    private host: PlaneHost,
    private scroll: Scroll,
    el: HTMLElement,
    opts: PlaneOptions,
  ) {
    this.el = el
    this.src = opts.src
    this.delay = opts.delay ?? 0
    this.lean = !!opts.lean
    this.parallax = opts.parallax ?? 0
    this.group = opts.group ?? ''
    this.tone = opts.tone ?? null
    this.baseZoom = 1 + this.parallax * 2.4
    this.radius = radiusOf(el)
    this.label = opts.label ?? null
    this.videoSrc = opts.video ?? null
    this.revealOnEnter = opts.revealOnEnter ?? true

    const uniforms: Record<string, THREE.IUniform> = {
      // vertex
      u_vel: { value: 0 },
      u_axis: { value: 0 },
      u_lean: { value: 0 },
      u_leanK: { value: C.lean },
      u_bend: { value: this.still ? 0 : C.bend },
      u_lift: { value: C.hoverLift },
      u_viewport: { value: new THREE.Vector2(core.width, core.height) },
      u_hover: { value: 0 },
      // fragment
      u_tex: { value: null },
      u_tex2: { value: null },
      u_mix: { value: 0 },
      u_hasTex: { value: 0 },
      u_imgSize: { value: new THREE.Vector2(1, 1) },
      u_imgSize2: { value: new THREE.Vector2(1, 1) },
      u_focus: { value: new THREE.Vector2(opts.focus?.x ?? 0.5, opts.focus?.y ?? 0.5) },
      u_size: { value: new THREE.Vector2(1, 1) },
      u_radius: { value: this.radius },
      u_alpha: { value: 1 },
      u_reveal: { value: 0 },
      u_zoom: { value: GL_CONFIG.reveal.zoomFrom },
      u_hoverZoom: { value: C.hoverZoom },
      u_time: { value: 0 },
      u_mouse: { value: new THREE.Vector2(0.5, 0.5) },
      u_flow: { value: this.still ? 0 : C.flow },
      u_rgb: { value: this.still ? 0 : C.rgbShift },
      u_parallax: { value: new THREE.Vector2() },
      u_dim: { value: 0 },
      u_dimK: { value: C.dim },
      u_edge: { value: C.edge },
      u_bg: { value: color(GL_CONFIG.colors.bg) },
    }

    this.mesh = new THREE.Mesh(geometry(), new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }))
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    this.mesh.renderOrder = 2
    core.scene.add(this.mesh)

    textures.acquire(opts.src).then((t) => {
      if (this.disposed) return
      this.u.u_tex.value = t
      this.u.u_imgSize.value.set(...textureSize(t))
      gsap.to(this.u.u_hasTex, { value: 1, duration: 0.6 })
    }).catch((err) => console.warn('[gl] texture failed', opts.src, err))
  }

  get u() {
    return this.mesh.material.uniforms
  }

  get isFlying() {
    return this.flight !== null
  }

  /** Still animating: a flight, the hover drift, a playing clip, or any running tween. */
  get busy() {
    const u = this.u
    return this.flight !== null
      || u.u_hover.value > 0.001
      || u.u_mix.value > 0.001
      || (this.clip !== null && !this.clip.el.paused)
      || gsap.isTweening(u.u_reveal) || gsap.isTweening(u.u_zoom)
      || gsap.isTweening(u.u_alpha) || gsap.isTweening(u.u_hasTex)
  }

  /** Fingerprint of everything written to the GPU (u_time left out: it only matters while busy). */
  get sig() {
    const u = this.u
    return [
      this.rect.x, this.rect.y, this.rect.w, this.rect.h,
      u.u_alpha.value, u.u_reveal.value, u.u_zoom.value, u.u_hasTex.value, u.u_mix.value,
      u.u_hover.value, u.u_vel.value, u.u_lean.value, u.u_dim.value, u.u_radius.value,
      u.u_mouse.value.x, u.u_mouse.value.y, u.u_parallax.value.x, u.u_parallax.value.y,
      this.mesh.visible ? 1 : 0,
    ].map((v) => v.toFixed(3)).join(',')
  }

  /**
   * Read the element's layout position. The scroller's own transform is added back, so the
   * cached rect is in un-scrolled page coordinates and every frame only has to subtract
   * the current scroll offset — no `getBoundingClientRect` per plane per frame.
   */
  private measure() {
    const el = this.el
    if (!el) {
      this.base = null
      return
    }
    const r = rectOf(el)
    const s = this.scroll
    this.inScroll = !!s.el && s.el.contains(el)
    const off = this.inScroll ? s.current : 0
    this.base = s.axis === 'x'
      ? { x: r.x + off, y: r.y, w: r.w, h: r.h }
      : { x: r.x, y: r.y + off, w: r.w, h: r.h }
  }

  // ── clip ───────────────────────────────────────────────────────────

  private onClipReady = () => {
    const c = this.clip
    if (!c) return
    this.u.u_imgSize2.value.set(c.el.videoWidth || 1, c.el.videoHeight || 1)
    this.u.u_tex2.value = c.tex
  }

  private ensureClip() {
    if (this.clip || !this.videoSrc || this.disposed) return
    this.clip = acquireClip(this.videoSrc)
    this.clip.onReady.add(this.onClipReady)
    if (this.clip.ready) this.onClipReady()
  }

  private disposeClip() {
    const c = this.clip
    if (!c) return
    c.onReady.delete(this.onClipReady)
    if (this.wants) {
      c.wanted--
      this.wants = false
    }
    releaseClip(c)
    this.clip = null
    this.videoQueued = false
    this.u.u_tex2.value = null
    this.u.u_mix.value = 0
  }

  /** Play while hovered, cross-fade back to the still afterwards. */
  private updateVideo(hovered: boolean, visible: boolean, ready: boolean, dt: number) {
    if (!this.videoSrc || this.still) return
    const want = hovered && visible
    if (want) this.ensureClip()
    // warm the clip up once the card is on screen, so the first hover starts instantly
    else if (ready && visible && !this.clip && !this.videoQueued) {
      this.videoQueued = true
      const run = () => this.ensureClip()
      if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 2500 })
      else window.setTimeout(run, 1200)
    }
    const c = this.clip
    if (c && want !== this.wants) {
      // several planes can show the same clip (the endless rail repeats cards): it plays
      // while any of them is hovered
      this.wants = want
      c.wanted += want ? 1 : -1
      if (c.wanted > 0 && c.el.paused) void c.el.play().catch(() => {})
      else if (c.wanted <= 0 && !c.el.paused) c.el.pause()
    }
    const playing = !!c && c.ready && !c.el.paused
    this.u.u_mix.value = damp(this.u.u_mix.value, playing ? 1 : 0, 6, dt)
  }

  reveal(delay = 0) {
    const R = GL_CONFIG.reveal
    const d = this.still ? 0.01 : 1
    gsap.fromTo(this.u.u_reveal, { value: 0 }, { value: 1, duration: R.duration * d, ease: 'expo.out', delay })
    gsap.fromTo(this.u.u_zoom, { value: R.zoomFrom }, { value: this.baseZoom, duration: (R.duration + 0.4) * d, ease: 'expo.out', delay })
    if (this.el) {
      this.el.style.setProperty('--reveal-delay', `${(delay + 0.3 * d).toFixed(2)}s`)
      this.el.classList.add('is-revealed')
    }
  }

  fade(to: number, duration = 0.4) {
    return tween(this.u.u_alpha, { value: to, duration, ease: 'power2.out', overwrite: true })
  }

  /** Let go of the DOM element but keep drawing at the last rect (the card is about to fly). */
  detach() {
    this.resetLabel()
    this.el = null
    this.label = null
    this.base = null
    this.inScroll = false
  }

  /** Undo a detach (the navigation it was for did not happen). */
  reattach(el: HTMLElement, label: HTMLElement | null) {
    this.el = el
    this.label = label
    this.labelAnchor = null
    this.base = null
    this.fade(1, 0.3)
  }

  /** Fly from wherever we are now into a new element (the hero on the next page). */
  adopt(el: HTMLElement, opts: PlaneOptions) {
    const flight = { from: { ...this.rect }, fromRadius: this.u.u_radius.value as number, t: 0 }
    this.flight = flight
    this.el = el
    this.radius = radiusOf(el)
    this.lean = !!opts.lean
    this.parallax = opts.parallax ?? 0
    this.group = opts.group ?? ''
    this.tone = opts.tone ?? null
    this.baseZoom = 1 + this.parallax * 2.4
    this.label = opts.label ?? null
    this.labelAnchor = null
    this.base = null
    this.revealed = true
    this.u.u_focus.value.set(opts.focus?.x ?? 0.5, opts.focus?.y ?? 0.5)
    if ((opts.video ?? null) !== this.videoSrc) {
      this.disposeClip()
      this.videoSrc = opts.video ?? null
    }
    el.classList.add('is-revealed')

    const u = this.u
    const d = this.still ? 0.01 : GL_CONFIG.flight.duration
    gsap.killTweensOf([u.u_reveal, u.u_zoom, u.u_alpha])
    gsap.to(u.u_alpha, { value: 1, duration: 0.3 })
    gsap.to(u.u_reveal, { value: 1, duration: 0.6 })
    gsap.to(u.u_zoom, { value: this.baseZoom, duration: d, ease: GL_CONFIG.flight.ease })
    gsap.to(flight, {
      t: 1,
      duration: d,
      ease: GL_CONFIG.flight.ease,
      onComplete: () => {
        if (this.flight === flight) this.flight = null
      },
    })
  }

  /** Layout changed — re-read the element's rect and the label's offsets next frame. */
  invalidate() {
    this.base = null
    this.labelAnchor = null
    if (this.el) this.radius = radiusOf(this.el)
  }

  update(f: FrameContext) {
    const u = this.u

    if (this.el) {
      if (!this.el.isConnected) return // unmounting this frame; the component will remove us
      if (!this.base) this.measure()
      const b = this.base!
      const s = this.scroll
      const off = this.inScroll ? s.current : 0
      const r: Rect = s.axis === 'x'
        ? { x: b.x - off, y: b.y, w: b.w, h: b.h }
        : { x: b.x, y: b.y - off, w: b.w, h: b.h }
      if (DEBUG) {
        const real = rectOf(this.el)
        const drift = Math.max(Math.abs(real.x - r.x), Math.abs(real.y - r.y), Math.abs(real.w - r.w), Math.abs(real.h - r.h))
        if (drift > 1) console.warn('[gl] rect drift', drift.toFixed(1), this.src)
      }
      if (this.flight) {
        const t = this.flight.t
        this.rect = lerpRect(this.flight.from, r, t)
        u.u_radius.value = lerp(this.flight.fromRadius, this.radius, t)
      } else {
        this.rect = r
        u.u_radius.value = this.radius
      }
    }

    const { x, y, w, h } = this.rect
    const W = this.core.width
    const H = this.core.height

    this.mesh.position.set(x + w / 2 - W / 2, H / 2 - y - h / 2, 0)
    this.mesh.scale.set(Math.max(w, 1), Math.max(h, 1), 1)

    const near = x < W * 1.3 && x + w > -W * 0.3 && y < H * 1.3 && y + h > -H * 0.3
    this.mesh.visible = near && w > 0 && h > 0 && u.u_alpha.value > 0.001

    // First time it enters the viewport (after the intro): reveal. Staggered only on the first screen.
    if (!this.revealed && f.ready && this.el && x < W && x + w > 0 && y < H && y + h > 0) {
      this.revealed = true
      const intro = f.readyAt >= 0 && f.time - f.readyAt < 1
      if (intro || this.revealOnEnter) {
        this.reveal(intro ? this.delay : 0)
      } else {
        // an endless rail meets the same card again and again — no second entrance
        u.u_reveal.value = 1
        u.u_zoom.value = this.baseZoom
        this.el.classList.add('is-revealed')
      }
    }

    const free = !!this.el && !this.flight
    const horizontal = f.axis === 'x' && !f.small
    const hovered = free && !!f.target && !!this.el && this.el.contains(f.target)
    u.u_hover.value = damp(u.u_hover.value, hovered ? 1 : 0, hovered ? 6 : 4, f.dt)
    u.u_vel.value = free ? f.vel : damp(u.u_vel.value, 0, 10, f.dt)
    u.u_axis.value = f.axis === 'x' ? 0 : 1
    u.u_lean.value = damp(u.u_lean.value, this.lean && horizontal && free ? 1 : 0, 6, f.dt)
    u.u_viewport.value.set(W, H)
    u.u_size.value.set(w, h)
    u.u_time.value = f.time
    if (w > 0 && h > 0) u.u_mouse.value.set((f.px - x) / w, 1 - (f.py - y) / h)

    // Parallax: the picture travels inside its frame as the frame crosses the screen.
    if (this.parallax > 0) {
      const k = this.parallax
      if (horizontal && this.lean) u.u_parallax.value.set(clamp((x + w / 2 - W / 2) / W, -1, 1) * k, 0)
      else u.u_parallax.value.set(0, clamp((y + h / 2 - H / 2) / H, -1, 1) * -k)
    } else {
      u.u_parallax.value.set(0, 0)
    }

    const hv = this.host.hovered
    const dimmed = !!hv && hv !== this && !!this.group && hv.group === this.group
    u.u_dim.value = damp(u.u_dim.value, dimmed ? 1 : 0, 8, f.dt)

    this.updateVideo(hovered, this.mesh.visible, f.ready, f.dt)
    this.placeLabel(f, x, y, w, W, H)
  }

  /**
   * The label is DOM text sitting on top of the canvas. When the card leans
   * back (perspective) the label is projected with the same maths as the
   * vertex shader, so it stays glued to the picture's corner.
   */
  private placeLabel(f: FrameContext, x: number, y: number, w: number, W: number, H: number) {
    const lab = this.label
    if (!lab || !this.el) return
    if (!this.labelAnchor) {
      // offsetLeft/Top ignore transforms — exactly the un-projected position we want
      this.labelAnchor = { x: lab.offsetLeft, y: lab.offsetTop + lab.offsetHeight }
    }
    const u = this.u
    const ax = x + this.labelAnchor.x
    const ay = y + this.labelAnchor.y
    const wx = ax - W / 2
    const wy = H / 2 - ay
    const ex = clamp(wx / (W * 0.5), -1.6, 1.6)
    const uvx = w > 0 ? clamp(this.labelAnchor.x / w, 0, 1) : 0
    const bend = f.axis === 'x' ? Math.sin(uvx * Math.PI) * u.u_vel.value * u.u_bend.value : 0
    const z = bend - u.u_lean.value * ex * ex * W * C.lean + u.u_hover.value * C.hoverLift
    if (Math.abs(z) < 0.05) {
      this.resetLabel()
      return
    }
    const s = CAMERA_Z / (CAMERA_Z - z)
    const dx = W / 2 + wx * s - ax
    const dy = H / 2 - wy * s - ay
    const t = `translate3d(${dx.toFixed(2)}px,${dy.toFixed(2)}px,0) scale(${s.toFixed(4)})`
    if (t !== this.labelWritten) {
      lab.style.transform = t
      this.labelWritten = t
    }
  }

  private resetLabel() {
    if (this.label && this.labelWritten) this.label.style.transform = ''
    this.labelWritten = ''
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    const u = this.u
    gsap.killTweensOf([u.u_reveal, u.u_zoom, u.u_alpha, u.u_hasTex])
    if (this.flight) gsap.killTweensOf(this.flight)
    this.disposeClip()
    this.core.scene.remove(this.mesh)
    this.mesh.material.dispose() // geometry is shared, textures are ref-counted
    this.textures.release(this.src)
  }
}
