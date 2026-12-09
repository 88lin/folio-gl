import * as THREE from 'three'
import { gsap } from 'gsap'
import type { Core } from './Core'
import type { Pointer } from './Pointer'
import type { Textures } from './textures'
import { textureSize } from './textures'
import { GL_CONFIG } from './config'
import { clamp, damp, reducedMotion } from './utils'
import { NOISE, SHAPE } from './shaders/chunks'
import vertexShader from './shaders/float.vert?raw'
import floatFrag from './shaders/float.frag?raw'

const C = GL_CONFIG.floating

/**
 * The picture that follows the cursor over the index list. It is not
 * DOM-mirrored: it lives at the (smoothed) pointer, bends with its velocity,
 * and dissolves from one project to the next.
 */
export class FloatingImage {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private pos = new THREE.Vector2()
  private prev = new THREE.Vector2()
  private vel = new THREE.Vector2()
  private current: string | null = null
  private held = new Set<string>()
  private shown = false
  private hideTimer = 0
  private token = 0

  constructor(private core: Core, private textures: Textures, private pointer: Pointer) {
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1, 24, 24),
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader: NOISE + SHAPE + floatFrag,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          u_vel: { value: new THREE.Vector2() },
          u_bendK: { value: reducedMotion() ? 0 : C.bend },
          u_texA: { value: null },
          u_texB: { value: null },
          u_sizeA: { value: new THREE.Vector2(1, 1) },
          u_sizeB: { value: new THREE.Vector2(1, 1) },
          u_size: { value: new THREE.Vector2(1, 1) },
          u_mix: { value: 0 },
          u_alpha: { value: 0 },
          u_reveal: { value: 0 },
          u_radius: { value: 14 },
          u_time: { value: 0 },
          u_rgb: { value: reducedMotion() ? 0 : 0.01 },
        },
      }),
    )
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    this.mesh.renderOrder = 10
    core.scene.add(this.mesh)
  }

  get u() {
    return this.mesh.material.uniforms
  }

  private hold(url: string) {
    if (this.held.has(url)) return this.textures.acquire(url).finally(() => this.textures.release(url))
    this.held.add(url)
    return this.textures.acquire(url)
  }

  private releaseAll(except?: string | null) {
    for (const url of [...this.held]) {
      if (url === except) continue
      this.held.delete(url)
      this.textures.release(url)
    }
  }

  async show(url: string) {
    clearTimeout(this.hideTimer)
    if (url === this.current && this.shown) return
    const token = ++this.token
    const tex = await this.hold(url)
    if (token !== this.token) return // a newer show/hide won
    const u = this.u

    if (!this.shown || !this.current || u.u_alpha.value < 0.05) {
      // fresh appearance: jump to the cursor and open
      if (!this.shown) {
        this.pos.set(this.pointer.x, this.pointer.y)
        this.prev.copy(this.pos)
      }
      u.u_texA.value = tex
      u.u_sizeA.value.set(...textureSize(tex))
      u.u_mix.value = 0
      gsap.killTweensOf([u.u_alpha, u.u_reveal, u.u_mix])
      gsap.to(u.u_alpha, { value: 1, duration: 0.35, ease: 'power2.out' })
      gsap.to(u.u_reveal, { value: 1, duration: 0.9, ease: 'expo.out' })
    } else {
      // switch: dissolve A → B, then make B the new A
      u.u_texB.value = tex
      u.u_sizeB.value.set(...textureSize(tex))
      gsap.killTweensOf(u.u_mix)
      gsap.fromTo(u.u_mix, { value: 0 }, {
        value: 1,
        duration: 0.7,
        ease: 'power2.out',
        onComplete: () => {
          if (token !== this.token) return
          u.u_texA.value = tex
          u.u_sizeA.value.set(...textureSize(tex))
          u.u_mix.value = 0
          this.releaseAll(url)
        },
      })
    }
    this.current = url
    this.shown = true
  }

  hide(immediate = false) {
    if (!this.shown) return
    const token = ++this.token
    this.shown = false
    const u = this.u
    gsap.killTweensOf([u.u_alpha, u.u_reveal, u.u_mix])
    const done = () => {
      if (token !== this.token) return
      this.current = null
      u.u_texA.value = null
      u.u_texB.value = null
      this.releaseAll()
    }
    if (immediate) {
      u.u_alpha.value = 0
      u.u_reveal.value = 0
      done()
      return
    }
    gsap.to(u.u_reveal, { value: 0, duration: 0.5, ease: 'power3.in' })
    gsap.to(u.u_alpha, { value: 0, duration: 0.45, ease: 'power2.in', delay: 0.05 })
    this.hideTimer = window.setTimeout(done, 600)
  }

  update(dt: number, time: number) {
    const u = this.u
    this.mesh.visible = u.u_alpha.value > 0.001 && !!u.u_texA.value
    if (!this.mesh.visible) return

    const W = this.core.width
    const H = this.core.height
    const w = clamp(W * C.width, C.minWidth, C.maxWidth)
    const h = w / C.aspect

    this.pos.set(damp(this.pos.x, this.pointer.x, C.follow, dt), damp(this.pos.y, this.pointer.y, C.follow, dt))
    if (dt > 0) {
      const vx = (this.pos.x - this.prev.x) / dt
      const vy = (this.pos.y - this.prev.y) / dt
      this.vel.set(damp(this.vel.x, vx, 10, dt), damp(this.vel.y, vy, 10, dt))
    }
    this.prev.copy(this.pos)

    this.mesh.position.set(this.pos.x - W / 2, H / 2 - this.pos.y, 0)
    this.mesh.scale.set(w, h, 1)
    this.mesh.rotation.z = reducedMotion() ? 0 : clamp(-this.vel.x * C.tilt, -0.25, 0.25)

    u.u_size.value.set(w, h)
    u.u_vel.value.set(clamp(this.vel.x / 2500, -1, 1), clamp(-this.vel.y / 2500, -1, 1))
    u.u_time.value = time
  }
}
