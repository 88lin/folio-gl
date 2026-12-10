import * as THREE from 'three'
import type { Core } from './Core'
import type { Pointer } from './Pointer'
import { FullscreenPass } from './FullscreenPass'
import { GL_CONFIG } from './config'
import { clamp, damp, finePointer, reducedMotion } from './utils'
import quadVert from './shaders/quad.vert?raw'
import trailFrag from './shaders/trail.frag?raw'

const C = GL_CONFIG.trail

/**
 * The cursor's memory: a height field in two ping-pong buffers.
 * Each frame: previous × decay, a little diffusion, plus a gaussian stroke from
 * the last cursor position to the current one. The post pass reads its slope.
 */
export class Trail {
  readonly texel = new THREE.Vector2()
  /** Off for touch-only devices, reduced motion, and GPUs without float targets. */
  readonly enabled: boolean

  private a: THREE.WebGLRenderTarget
  private b: THREE.WebGLRenderTarget
  private pass: FullscreenPass
  private last = new THREE.Vector2(0.5, 0.5)
  private amp = 0
  /** Starts settled: nothing to simulate until the pointer first moves. */
  private idle = 4

  constructor(private core: Core, private pointer: Pointer) {
    this.enabled = core.halfFloat && finePointer() && !reducedMotion()
    const opts = {
      type: core.halfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
      depthBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    }
    this.a = new THREE.WebGLRenderTarget(1, 1, opts)
    this.b = new THREE.WebGLRenderTarget(1, 1, opts)

    this.pass = new FullscreenPass(new THREE.ShaderMaterial({
      vertexShader: quadVert,
      fragmentShader: trailFrag,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        u_prev: { value: null },
        u_texel: { value: this.texel },
        u_decay: { value: C.decay },
        u_diff: { value: C.diffusion },
        u_pos: { value: new THREE.Vector2() },
        u_lastPos: { value: new THREE.Vector2() },
        u_amp: { value: 0 },
        u_rad: { value: C.radius },
        u_aspect: { value: 1 },
      },
    }))

    core.onResize(this.resize)
    this.resize()
  }

  get texture() {
    return this.a.texture
  }

  /** The field has not died out yet. */
  get busy() {
    return this.enabled && this.idle <= 3
  }

  get sig() {
    return this.amp.toFixed(5)
  }

  private resize = () => {
    const w = Math.max(1, Math.ceil(this.core.width / 4)) // quarter res is plenty for a soft field
    const h = Math.max(1, Math.ceil(this.core.height / 4))
    this.a.setSize(w, h)
    this.b.setSize(w, h)
    this.texel.set(1 / w, 1 / h)
    this.core.clearToZero(this.a, this.b)
  }

  update(dt: number) {
    if (!this.enabled) return
    const p = this.pointer.uv
    if (p.distanceTo(this.last) > 0.3) this.last.copy(p) // teleport (cursor re-entered): don't draw a line

    const speed = dt > 0 ? p.distanceTo(this.last) / dt : 0 // viewport-uv per second
    const target = this.pointer.active && this.pointer.mouse ? clamp(speed * 0.05, 0, C.maxAmp) : 0
    this.amp = damp(this.amp, target, 8, dt)

    // Skip the simulation once the field has had time to die out completely.
    this.idle = this.amp < 1e-4 ? this.idle + dt : 0
    if (this.idle > 3) {
      this.last.copy(p)
      return
    }

    const f = dt * 60 // frame-rate independence
    const u = this.pass.uniforms
    u.u_prev.value = this.a.texture
    u.u_decay.value = Math.pow(C.decay, f)
    u.u_diff.value = 1 - Math.pow(1 - C.diffusion, f)
    u.u_pos.value.copy(p)
    u.u_lastPos.value.copy(this.last)
    u.u_amp.value = this.amp * f
    u.u_aspect.value = this.core.width / this.core.height

    this.pass.render(this.core.renderer, this.b)
    ;[this.a, this.b] = [this.b, this.a]
    this.last.copy(p)
  }
}
