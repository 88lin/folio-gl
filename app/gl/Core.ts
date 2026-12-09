import * as THREE from 'three'
import { GL_CONFIG } from './config'

/** Camera distance. The fov is derived from it so that 1 world unit == 1 CSS px at z = 0. */
export const CAMERA_Z = 1000

export class Core {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera: THREE.PerspectiveCamera
  /** The scene is drawn here first; the post pass reads it and draws to the screen. */
  readonly target: THREE.WebGLRenderTarget

  width = 1
  height = 1
  dpr = 1
  small = false
  /** Can we render into half-float targets? (needed by the cursor trail) */
  readonly halfFloat: boolean

  private resizeCbs = new Set<() => void>()
  private resizeRaf = 0

  constructor(canvas: HTMLCanvasElement) {
    // Raw sRGB in, raw sRGB out — the custom shaders see exactly the exported colours.
    THREE.ColorManagement.enabled = false

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.setClearColor(new THREE.Color(GL_CONFIG.colors.bg), 1)

    const ext = this.renderer.extensions
    this.halfFloat = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float')

    this.camera = new THREE.PerspectiveCamera(45, 1, 10, CAMERA_Z * 4)
    this.camera.position.z = CAMERA_Z

    // MSAA on the offscreen target keeps bent card edges clean.
    this.target = new THREE.WebGLRenderTarget(1, 1, { samples: 4 })

    window.addEventListener('resize', this.onWindowResize)
    this.resize()
  }

  onResize(cb: () => void) {
    this.resizeCbs.add(cb)
    return () => this.resizeCbs.delete(cb)
  }

  private onWindowResize = () => {
    cancelAnimationFrame(this.resizeRaf)
    this.resizeRaf = requestAnimationFrame(this.resize)
  }

  resize = () => {
    this.width = Math.max(1, window.innerWidth)
    this.height = Math.max(1, window.innerHeight)
    this.small = this.width < GL_CONFIG.smallBreakpoint
    this.dpr = Math.min(window.devicePixelRatio || 1, this.small ? GL_CONFIG.dpr.small : GL_CONFIG.dpr.max)

    this.renderer.setPixelRatio(this.dpr)
    this.renderer.setSize(this.width, this.height, false)

    this.camera.aspect = this.width / this.height
    this.camera.fov = (2 * Math.atan(this.height / 2 / CAMERA_Z) * 180) / Math.PI
    this.camera.updateProjectionMatrix()

    this.target.setSize(Math.round(this.width * this.dpr), Math.round(this.height * this.dpr))
    this.resizeCbs.forEach((cb) => cb())
  }

  /** Clear render targets to 0 (not to the page colour) — for data buffers. */
  clearToZero(...targets: THREE.WebGLRenderTarget[]) {
    const prev = new THREE.Color()
    this.renderer.getClearColor(prev)
    const alpha = this.renderer.getClearAlpha()
    this.renderer.setClearColor(0x000000, 0)
    for (const t of targets) {
      this.renderer.setRenderTarget(t)
      this.renderer.clear()
    }
    this.renderer.setRenderTarget(null)
    this.renderer.setClearColor(prev, alpha)
  }
}
