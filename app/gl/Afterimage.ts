import * as THREE from 'three'
import type { Core } from './Core'
import { FullscreenPass } from './FullscreenPass'
import { GL_CONFIG } from './config'
import { reducedMotion } from './utils'
import quadVert from './shaders/quad.vert?raw'
import afterFrag from './shaders/after.frag?raw'

const C = GL_CONFIG.after

/**
 * The picture's memory — 余光. A half-resolution buffer keeps the brightest thing it has
 * seen and lets it fade, so a card that moves leaves a trail of light behind it and a
 * page that is still never doubles itself.
 */
export class Afterimage {
  readonly enabled: boolean

  private a: THREE.WebGLRenderTarget
  private b: THREE.WebGLRenderTarget
  private pass: FullscreenPass
  private texel = new THREE.Vector2()
  private fedAt = -Infinity

  constructor(private core: Core) {
    this.enabled = !reducedMotion()
    const opts = {
      depthBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    }
    this.a = new THREE.WebGLRenderTarget(1, 1, opts)
    this.b = new THREE.WebGLRenderTarget(1, 1, opts)

    this.pass = new FullscreenPass(new THREE.ShaderMaterial({
      vertexShader: quadVert,
      fragmentShader: afterFrag,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        u_prev: { value: null },
        u_scene: { value: null },
        u_texel: { value: this.texel },
        u_decay: { value: C.decay },
        u_diff: { value: C.diffusion },
      },
    }))

    core.onResize(this.resize)
    this.resize()
  }

  get texture() {
    return this.a.texture
  }

  /** A trail is still fading out — keep drawing until it is gone. */
  busy(time: number) {
    return this.enabled && time - this.fedAt < 1.5
  }

  private resize = () => {
    // half resolution: the trail is soft by design and this halves the memory
    const w = Math.max(1, Math.ceil(this.core.width / 2))
    const h = Math.max(1, Math.ceil(this.core.height / 2))
    this.a.setSize(w, h)
    this.b.setSize(w, h)
    this.texel.set(1 / w, 1 / h)
    this.core.clearToZero(this.a, this.b)
  }

  /** `changed` = the picture moved this frame, so there is something new to remember. */
  update(renderer: THREE.WebGLRenderer, scene: THREE.Texture, time: number, dt: number, changed: boolean) {
    if (!this.enabled) return
    if (changed) this.fedAt = time
    const f = dt * 60 // frame-rate independence
    const u = this.pass.uniforms
    u.u_prev.value = this.a.texture
    u.u_scene.value = scene
    u.u_decay.value = Math.pow(C.decay, f)
    u.u_diff.value = 1 - Math.pow(1 - C.diffusion, f)
    this.pass.render(renderer, this.b)
    ;[this.a, this.b] = [this.b, this.a]
  }
}
