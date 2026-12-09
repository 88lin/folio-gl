import * as THREE from 'three'
import { gsap } from 'gsap'
import type { Core } from './Core'
import type { Textures } from './textures'
import { textureSize } from './textures'
import { GL_CONFIG } from './config'
import { type Rect, clamp, color, damp, lerp, lerpRect, radiusOf, rectOf, reducedMotion, tween } from './utils'
import { NOISE, SHAPE } from './shaders/chunks'
import vertexShader from './shaders/card.vert?raw'
import cardFrag from './shaders/card.frag?raw'

const C = GL_CONFIG.card
const fragmentShader = NOISE + SHAPE + cardFrag

export interface PlaneOptions {
  src: string
  /** Stagger for the first reveal, in seconds. */
  delay?: number
  /** Curved-screen lean on horizontal rails. */
  lean?: boolean
  /** Draw a floor reflection under the card (horizontal rail, large screens). */
  reflect?: boolean
  /** Image travel inside its frame, 0 = off. */
  parallax?: number
  /** Planes in the same group dim each other on hover. */
  group?: string
  /** Take over a plane that is mid-handoff (card → hero) if it shows the same image. */
  adopt?: boolean
}

export interface FrameContext {
  dt: number
  time: number
  vel: number
  axis: 'x' | 'y'
  ready: boolean
  small: boolean
  px: number
  py: number
}

export interface PlaneHost {
  readonly hovered: DomPlane | null
  setHovered(p: DomPlane, on: boolean): void
}

let sharedGeometry: THREE.PlaneGeometry | null = null
/** Unit plane, subdivided so the vertex shader can bend it. */
const geometry = () => (sharedGeometry ??= new THREE.PlaneGeometry(1, 1, 48, 32))

/**
 * One DOM element ↔ one mesh (plus an optional reflection). Every frame the
 * element's rect is read and the mesh is placed on it (1 unit = 1 px at z = 0).
 * Layout stays in CSS; the picture, its corners and all of its motion live in the shader.
 */
export class DomPlane {
  el: HTMLElement | null
  rect: Rect = { x: 0, y: 0, w: 0, h: 0 }
  readonly src: string
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  readonly mirror: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>

  group: string
  private lean: boolean
  private reflect: boolean
  private parallax: number
  private baseZoom: number
  private radius: number
  private flight: { from: Rect; fromRadius: number; t: number } | null = null
  private revealed = false
  private disposed = false
  private readonly delay: number

  constructor(
    private core: Core,
    private textures: Textures,
    private host: PlaneHost,
    el: HTMLElement,
    opts: PlaneOptions,
  ) {
    this.el = el
    this.src = opts.src
    this.delay = opts.delay ?? 0
    this.lean = !!opts.lean
    this.reflect = !!opts.reflect
    this.parallax = opts.parallax ?? 0
    this.group = opts.group ?? ''
    this.baseZoom = 1 + this.parallax * 2.4
    this.radius = radiusOf(el)

    const uniforms: Record<string, THREE.IUniform> = {
      // vertex
      u_vel: { value: 0 },
      u_axis: { value: 0 },
      u_lean: { value: 0 },
      u_leanK: { value: C.lean },
      u_bend: { value: reducedMotion() ? 0 : C.bend },
      u_lift: { value: C.hoverLift },
      u_viewport: { value: new THREE.Vector2(core.width, core.height) },
      u_size: { value: new THREE.Vector2(1, 1) },
      u_hover: { value: 0 },
      u_mirror: { value: 0 },
      u_gap: { value: C.reflectGap },
      // fragment
      u_tex: { value: null },
      u_hasTex: { value: 0 },
      u_imgSize: { value: new THREE.Vector2(1, 1) },
      u_radius: { value: this.radius },
      u_alpha: { value: 1 },
      u_reveal: { value: 0 },
      u_zoom: { value: GL_CONFIG.reveal.zoomFrom },
      u_time: { value: 0 },
      u_mouse: { value: new THREE.Vector2(0.5, 0.5) },
      u_flow: { value: reducedMotion() ? 0 : C.flow },
      u_rgb: { value: reducedMotion() ? 0 : C.rgbShift },
      u_parallax: { value: new THREE.Vector2() },
      u_dim: { value: 0 },
      u_dimK: { value: C.dim },
      u_reflect: { value: 0 },
      u_bg: { value: color(GL_CONFIG.colors.bg) },
    }

    // DoubleSide: the reflection is mirrored in the vertex shader, which flips its winding.
    const make = (u: Record<string, THREE.IUniform>) =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: u,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      })

    this.mesh = new THREE.Mesh(geometry(), make(uniforms))
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    this.mesh.renderOrder = 2

    // Same uniform objects (shared by reference), except u_mirror.
    this.mirror = new THREE.Mesh(geometry(), make({ ...uniforms, u_mirror: { value: 1 } }))
    this.mirror.frustumCulled = false
    this.mirror.visible = false
    this.mirror.renderOrder = 1

    core.scene.add(this.mirror, this.mesh)

    textures.acquire(opts.src).then((t) => {
      if (this.disposed) return
      this.u.u_tex.value = t
      this.u.u_imgSize.value.set(...textureSize(t))
      gsap.to(this.u.u_hasTex, { value: 1, duration: 0.6 })
    }).catch((err) => console.warn('[gl] texture failed', opts.src, err))

    this.bindHover()
  }

  get u() {
    return this.mesh.material.uniforms
  }

  reveal(delay = 0) {
    const R = GL_CONFIG.reveal
    const d = reducedMotion() ? 0.01 : 1
    gsap.fromTo(this.u.u_reveal, { value: 0 }, { value: 1, duration: R.duration * d, ease: 'expo.out', delay })
    gsap.fromTo(this.u.u_zoom, { value: R.zoomFrom }, { value: this.baseZoom, duration: (R.duration + 0.4) * d, ease: 'expo.out', delay })
    if (this.reflect) gsap.to(this.u.u_reflect, { value: C.reflect, duration: 1.6 * d, ease: 'power2.out', delay: delay + 0.3 })
  }

  fadeOut(duration = 0.4) {
    return tween(this.u.u_alpha, { value: 0, duration, ease: 'power2.out' })
  }

  /** Let go of the DOM element but keep drawing at the last rect (the card is about to fly). */
  detach() {
    this.unbindHover()
    this.host.setHovered(this, false)
    this.el = null
    gsap.to(this.u.u_reflect, { value: 0, duration: 0.3 })
  }

  /** Fly from wherever we are now into a new element (the hero on the next page). */
  adopt(el: HTMLElement, opts: PlaneOptions) {
    const flight = { from: { ...this.rect }, fromRadius: this.u.u_radius.value as number, t: 0 }
    this.flight = flight
    this.el = el
    this.radius = radiusOf(el)
    this.lean = !!opts.lean
    this.reflect = !!opts.reflect
    this.parallax = opts.parallax ?? 0
    this.group = opts.group ?? ''
    this.baseZoom = 1 + this.parallax * 2.4
    this.revealed = true
    this.bindHover()

    const u = this.u
    const d = reducedMotion() ? 0.01 : GL_CONFIG.flight.duration
    gsap.killTweensOf([u.u_reveal, u.u_zoom, u.u_hover])
    gsap.to(u.u_hover, { value: 0, duration: 0.6 })
    gsap.to(u.u_reveal, { value: 1, duration: 0.6 })
    gsap.to(u.u_zoom, { value: this.baseZoom, duration: d, ease: GL_CONFIG.flight.ease })
    gsap.to(flight, {
      t: 1,
      duration: d,
      ease: GL_CONFIG.flight.ease,
      onComplete: () => { if (this.flight === flight) this.flight = null },
    })
  }

  update(f: FrameContext) {
    const u = this.u

    if (this.el) {
      const r = rectOf(this.el)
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
    this.mirror.position.copy(this.mesh.position)
    this.mirror.scale.copy(this.mesh.scale)

    const near = x < W * 1.3 && x + w > -W * 0.3 && y < H * 1.3 && y + h > -H * 0.3
    this.mesh.visible = near && w > 0 && h > 0 && u.u_alpha.value > 0.001
    const horizontal = f.axis === 'x' && !f.small
    this.mirror.visible = this.mesh.visible && this.reflect && horizontal && u.u_reflect.value > 0.001

    // First time it enters the viewport (after the intro): reveal, staggered only on the first screen.
    if (!this.revealed && f.ready && this.el && x < W && x + w > 0 && y < H && y + h > 0) {
      this.revealed = true
      this.reveal(this.delay)
    }

    const free = !!this.el && !this.flight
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
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.unbindHover()
    this.host.setHovered(this, false)
    const u = this.u
    gsap.killTweensOf([u.u_reveal, u.u_zoom, u.u_alpha, u.u_hover, u.u_hasTex, u.u_reflect])
    if (this.flight) gsap.killTweensOf(this.flight)
    this.core.scene.remove(this.mesh, this.mirror)
    this.mesh.material.dispose()
    this.mirror.material.dispose() // geometry is shared, textures are ref-counted
    this.textures.release(this.src)
  }

  private onEnter = () => {
    this.host.setHovered(this, true)
    gsap.to(this.u.u_hover, { value: 1, duration: 0.7, ease: 'power3.out' })
  }

  private onLeave = () => {
    this.host.setHovered(this, false)
    gsap.to(this.u.u_hover, { value: 0, duration: 0.9, ease: 'power3.out' })
  }

  private bindHover() {
    this.el?.addEventListener('pointerenter', this.onEnter)
    this.el?.addEventListener('pointerleave', this.onLeave)
  }

  private unbindHover() {
    this.el?.removeEventListener('pointerenter', this.onEnter)
    this.el?.removeEventListener('pointerleave', this.onLeave)
  }
}
