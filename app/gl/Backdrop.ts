import * as THREE from 'three'
import type { Core } from './Core'
import { GL_CONFIG } from './config'
import { color, damp, reducedMotion } from './utils'
import quadVert from './shaders/quad.vert?raw'
import backdropFrag from './shaders/backdrop.frag?raw'

/**
 * The page's ground: one opaque clip-space quad drawn before everything else.
 * Pages can tint it with a soft light (the home rail uses the centred project's colour).
 */
export class Backdrop {
  private mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private color = new THREE.Color(0, 0, 0)
  private target = new THREE.Color(0, 0, 0)
  private strength = 0
  private strengthTarget = 0
  private centerY = 0.5
  private centerYTarget = 0.5

  constructor(private core: Core) {
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: quadVert,
      fragmentShader: backdropFrag,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        u_bg: { value: color(GL_CONFIG.colors.bg) },
        u_glow: { value: new THREE.Color(0, 0, 0) },
        u_strength: { value: 0 },
        u_center: { value: new THREE.Vector2(0.5, 0.5) },
        u_aspect: { value: new THREE.Vector2(1, 1) },
      },
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = -10
    core.scene.add(this.mesh)
  }

  /** Tint the ground. `hex` null = plain background. `y` is the glow centre in screen uv (1 = top). */
  set(hex: string | null, strength = 1, y = 0.5) {
    if (hex) {
      try {
        this.target.set(hex)
      } catch {
        this.target.setRGB(0, 0, 0)
      }
    }
    this.strengthTarget = hex ? strength * GL_CONFIG.backdrop.strength : 0
    this.centerYTarget = y
  }

  update(dt: number) {
    const k = reducedMotion() ? 50 : GL_CONFIG.backdrop.follow
    this.color.r = damp(this.color.r, this.target.r, k, dt)
    this.color.g = damp(this.color.g, this.target.g, k, dt)
    this.color.b = damp(this.color.b, this.target.b, k, dt)
    this.strength = damp(this.strength, this.strengthTarget, k, dt)
    this.centerY = damp(this.centerY, this.centerYTarget, k, dt)
    const u = this.mesh.material.uniforms
    u.u_glow.value.copy(this.color)
    u.u_strength.value = this.strength
    u.u_center.value.set(0.5, this.centerY)
    u.u_aspect.value.set(1, this.core.height / this.core.width)
  }
}
