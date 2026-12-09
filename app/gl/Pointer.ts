import * as THREE from 'three'
import { damp } from './utils'

/** Cursor in CSS px and in screen uv (0..1, y up), plus a smoothed velocity in px/s. */
export class Pointer {
  readonly uv = new THREE.Vector2(0.5, 0.5)
  readonly velocity = new THREE.Vector2()
  x = typeof window !== 'undefined' ? window.innerWidth / 2 : 0
  y = typeof window !== 'undefined' ? window.innerHeight / 2 : 0
  active = false
  touch = false

  private lastX = this.x
  private lastY = this.y

  constructor() {
    window.addEventListener('pointermove', this.onMove, { passive: true })
    window.addEventListener('pointerdown', this.onMove, { passive: true })
    window.addEventListener('pointerup', this.onUp, { passive: true })
    document.documentElement.addEventListener('pointerleave', this.onLeave)
    window.addEventListener('blur', this.onLeave)
  }

  update(dt: number) {
    if (dt <= 0) return
    const vx = (this.x - this.lastX) / dt
    const vy = (this.y - this.lastY) / dt
    this.velocity.set(damp(this.velocity.x, vx, 12, dt), damp(this.velocity.y, vy, 12, dt))
    this.lastX = this.x
    this.lastY = this.y
  }

  private onMove = (e: PointerEvent) => {
    this.touch = e.pointerType === 'touch'
    this.x = e.clientX
    this.y = e.clientY
    this.uv.set(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight)
    this.active = true
  }

  private onUp = (e: PointerEvent) => {
    if (e.pointerType === 'touch') this.active = false
  }

  private onLeave = () => {
    this.active = false
  }
}
