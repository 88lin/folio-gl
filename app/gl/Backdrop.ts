import * as THREE from 'three'
import type { Core } from './Core'
import { CAMERA_Z } from './Core'
import { GL_CONFIG } from './config'
import { type Rect, color, damp, reducedMotion } from './utils'
import quadVert from './shaders/quad.vert?raw'
import backdropFrag from './shaders/backdrop.frag?raw'

/**
 * The page's ground: one opaque clip-space quad drawn before everything else. It carries
 * the ambient light behind the rail, the grid floor the rail stands on, and the sheet a
 * project opens into.
 */
export class Backdrop {
  private mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private color = new THREE.Color(0, 0, 0)
  private target = new THREE.Color(0, 0, 0)
  private strength = 0
  private strengthTarget = 0
  private centerY = 0.5
  private centerYTarget = 0.5
  private floor = 0
  private floorTarget = 0
  private cardColor = new THREE.Color(0, 0, 0)
  private cardColorTarget = new THREE.Color(0, 0, 0)
  private cardAlpha = 0
  private cardAlphaTarget = 0

  constructor(private core: Core) {
    const F = GL_CONFIG.floor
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
        u_res: { value: new THREE.Vector2(1, 1) },
        u_camZ: { value: CAMERA_Z },
        u_floor: { value: 0 },
        u_cell: { value: F.cell },
        u_floorY: { value: 0 },
        u_fade: { value: F.fade },
        u_horizon: { value: F.horizon },
        u_card: { value: new THREE.Vector4() },
        u_cardGlow: { value: new THREE.Color(0, 0, 0) },
        u_cardAlpha: { value: 0 },
        u_sheet: { value: new THREE.Vector4() },
        u_sheetRadius: { value: 0 },
        u_sheetColor: { value: color(GL_CONFIG.sheet.color) },
        u_sheetAlpha: { value: 0 },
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

  /** The grid floor the rail stands on. */
  setFloor(on: boolean) {
    this.floorTarget = on ? GL_CONFIG.floor.strength : 0
  }

  /** The card in the middle of the room: it pools its colour on the floor beneath it. */
  setCard(rect: Rect | null, hex: string | null) {
    const u = this.mesh.material.uniforms
    if (rect) u.u_card.value.set(rect.x, rect.y, rect.w, rect.h)
    if (hex) {
      try {
        this.cardColorTarget.set(hex)
      } catch {
        this.cardColorTarget.setRGB(0, 0, 0)
      }
    }
    this.cardAlphaTarget = rect && hex ? GL_CONFIG.floor.pool : 0
  }

  /** The sheet for this frame — the GL layer reads its rect once and hands it over. */
  setSheet(rect: Rect | null, radius: number, alpha: number) {
    const u = this.mesh.material.uniforms
    if (rect) u.u_sheet.value.set(rect.x, rect.y, rect.w, rect.h)
    u.u_sheetRadius.value = radius
    u.u_sheetAlpha.value = rect ? alpha : 0
  }

  /** Still easing towards the requested light. */
  get busy() {
    return Math.abs(this.strength - this.strengthTarget) > 0
      || Math.abs(this.centerY - this.centerYTarget) > 0
      || Math.abs(this.floor - this.floorTarget) > 0
      || Math.abs(this.cardAlpha - this.cardAlphaTarget) > 0
      || Math.abs(this.color.r - this.target.r) + Math.abs(this.color.g - this.target.g) + Math.abs(this.color.b - this.target.b) > 0
  }

  get sig() {
    const u = this.mesh.material.uniforms
    const s = u.u_sheet.value as THREE.Vector4
    return [
      this.color.r, this.color.g, this.color.b, this.strength, this.centerY, this.floor,
      s.x, s.y, s.z, s.w, u.u_sheetRadius.value, u.u_sheetAlpha.value,
      (u.u_card.value as THREE.Vector4).x, (u.u_card.value as THREE.Vector4).y, (u.u_card.value as THREE.Vector4).z, this.cardAlpha,
      this.cardColor.r, this.cardColor.g, this.cardColor.b,
    ].map((v) => v.toFixed(3)).join(',')
  }

  update(dt: number) {
    const k = reducedMotion() ? 50 : GL_CONFIG.backdrop.follow
    // Snap once the difference is below what 8 bits can show, otherwise an exponential ease
    // never quite arrives and the renderer stays awake for seconds after the light has settled.
    const ease = (cur: number, to: number) => (Math.abs(to - cur) < 5e-4 ? to : damp(cur, to, k, dt))
    this.color.r = ease(this.color.r, this.target.r)
    this.color.g = ease(this.color.g, this.target.g)
    this.color.b = ease(this.color.b, this.target.b)
    this.strength = ease(this.strength, this.strengthTarget)
    this.centerY = ease(this.centerY, this.centerYTarget)
    this.floor = ease(this.floor, this.floorTarget)
    this.cardAlpha = ease(this.cardAlpha, this.cardAlphaTarget)
    this.cardColor.r = ease(this.cardColor.r, this.cardColorTarget.r)
    this.cardColor.g = ease(this.cardColor.g, this.cardColorTarget.g)
    this.cardColor.b = ease(this.cardColor.b, this.cardColorTarget.b)

    const u = this.mesh.material.uniforms
    u.u_glow.value.copy(this.color)
    u.u_strength.value = this.strength
    u.u_center.value.set(0.5, this.centerY)
    u.u_aspect.value.set(1, this.core.height / this.core.width)
    u.u_res.value.set(this.core.width, this.core.height)
    u.u_floor.value = this.floor
    u.u_floorY.value = -this.core.height * GL_CONFIG.floor.depth
    u.u_cardGlow.value.copy(this.cardColor)
    u.u_cardAlpha.value = this.cardAlpha
  }
}
