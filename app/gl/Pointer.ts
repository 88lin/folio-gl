import * as THREE from 'three'

/**
 * Cursor in CSS px and in screen uv (0..1, y up).
 * `probe()` resolves the element under a still cursor every frame, so hover
 * stays correct while the page scrolls underneath it (pointer events don't fire then).
 */
export class Pointer {
  readonly uv = new THREE.Vector2(0.5, 0.5)
  x = typeof window !== 'undefined' ? window.innerWidth / 2 : 0
  y = typeof window !== 'undefined' ? window.innerHeight / 2 : 0
  active = false
  mouse = false
  target: Element | null = null

  constructor() {
    window.addEventListener('pointermove', this.onMove, { passive: true })
    window.addEventListener('pointerdown', this.onMove, { passive: true })
    window.addEventListener('pointerup', this.onUp, { passive: true })
    document.documentElement.addEventListener('pointerleave', this.onLeave)
    window.addEventListener('blur', this.onLeave)
  }

  probe() {
    this.target = this.active && this.mouse ? document.elementFromPoint(this.x, this.y) : null
  }

  private onMove = (e: PointerEvent) => {
    this.mouse = e.pointerType === 'mouse'
    this.x = e.clientX
    this.y = e.clientY
    this.uv.set(e.clientX / Math.max(1, window.innerWidth), 1 - e.clientY / Math.max(1, window.innerHeight))
    this.active = true
  }

  private onUp = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') this.active = false
  }

  private onLeave = () => {
    this.active = false
    this.target = null
  }
}
