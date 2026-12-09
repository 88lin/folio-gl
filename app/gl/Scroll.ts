import { GL_CONFIG } from './config'
import { clamp, damp } from './utils'

export type ScrollAxis = 'x' | 'y' | 'auto'

export interface ScrollOptions {
  /** 'auto' = horizontal from the small breakpoint up, vertical below it. */
  axis?: ScrollAxis
  /** Infinite horizontal loop. The page positions its own items (see pages/index.vue). */
  loop?: boolean
}

const C = GL_CONFIG.scroll

/**
 * Custom scroller. The page never scrolls natively: we keep a `target`, ease
 * `current` toward it and write a transform on the attached element. The DOM
 * moves (so hit-testing stays correct) and the GL planes follow the DOM.
 * In loop mode nothing is written — the page wraps its items itself.
 */
export class Scroll {
  target = 0
  current = 0
  /** Smoothed, normalised -1..1 — drives bending and RGB split in the shaders. */
  velocity = 0
  max = 0
  axis: 'x' | 'y' = 'y'
  loop = false
  enabled = true

  private el: HTMLElement | null = null
  private opts: Required<ScrollOptions> = { axis: 'auto', loop: false }
  private ro: ResizeObserver | null = null
  private written = ''
  private measureCbs = new Set<() => void>()

  private down = false
  private dragged = false
  private pointerId = -1
  private start = 0
  private startTarget = 0
  private last = 0
  private lastTime = 0
  private flick = 0

  constructor() {
    window.addEventListener('wheel', this.onWheel, { passive: false })
    window.addEventListener('pointerdown', this.onDown)
    window.addEventListener('pointermove', this.onMove)
    window.addEventListener('pointerup', this.onUp)
    window.addEventListener('pointercancel', this.onUp)
    window.addEventListener('blur', this.onUp)
    window.addEventListener('click', this.onClick, true) // capture: swallow the click that ends a drag
    window.addEventListener('keydown', this.onKey)
    window.addEventListener('focusin', this.onFocus)
  }

  /** 0..1 through the page (linear mode only). */
  get progress() {
    return this.loop || this.max <= 0 ? 0 : clamp(this.current / this.max, 0, 1)
  }

  get attached() {
    return this.el !== null
  }

  attach(el: HTMLElement, opts: ScrollOptions = {}) {
    if (this.el) this.detach(this.el)
    this.el = el
    this.opts = { axis: opts.axis ?? 'auto', loop: opts.loop ?? false }
    this.target = this.current = this.velocity = 0
    this.written = ''
    this.enabled = true
    this.ro = new ResizeObserver(() => this.measure())
    this.ro.observe(el)
    this.measure()
  }

  detach(el: HTMLElement | null | undefined) {
    if (!el || el !== this.el) return
    this.ro?.disconnect()
    this.ro = null
    this.el = null
    this.max = 0
    this.loop = false
  }

  /** Called after every measure — pages that lay out their own items listen here. */
  onMeasure(cb: () => void) {
    this.measureCbs.add(cb)
    return () => this.measureCbs.delete(cb)
  }

  measure() {
    const el = this.el
    if (!el) return
    const small = window.innerWidth < GL_CONFIG.smallBreakpoint
    const axis = this.opts.axis === 'auto' ? (small ? 'y' : 'x') : this.opts.axis
    const loop = this.opts.loop && axis === 'x'

    if (axis !== this.axis || loop !== this.loop) {
      this.axis = axis
      this.loop = loop
      this.target = this.current = 0
      el.style.transform = ''
      this.written = ''
    }

    if (loop) {
      this.max = Infinity
    } else {
      const r = el.getBoundingClientRect()
      // the rect already includes our own translate, add it back
      this.max = Math.max(0, axis === 'x'
        ? r.left + this.current + r.width - window.innerWidth
        : r.top + this.current + r.height - window.innerHeight)
      this.target = clamp(this.target, 0, this.max)
      this.current = clamp(this.current, 0, this.max)
    }
    this.measureCbs.forEach((cb) => cb())
  }

  to(value: number, immediate = false) {
    this.target = this.clampT(value)
    if (immediate) this.current = this.target
  }

  update(dt: number) {
    const prev = this.current
    this.current = damp(this.current, this.target, C.lerp, dt)
    if (Math.abs(this.current - this.target) < 0.05) this.current = this.target

    const v = dt > 0 ? (this.current - prev) / dt : 0 // px/s
    this.velocity = damp(this.velocity, clamp(v / C.velocityScale, -1, 1), 10, dt)
    if (Math.abs(this.velocity) < 1e-4) this.velocity = 0

    if (this.el && !this.loop) {
      const t = this.axis === 'x'
        ? `translate3d(${(-this.current).toFixed(2)}px,0,0)`
        : `translate3d(0,${(-this.current).toFixed(2)}px,0)`
      if (t !== this.written) {
        this.el.style.transform = t
        this.written = t
      }
    }
  }

  private clampT(v: number) {
    return this.loop ? v : clamp(v, 0, this.max)
  }

  private get live() {
    return this.enabled && this.el !== null
  }

  private pos(e: PointerEvent) {
    return this.axis === 'x' ? e.clientX : e.clientY
  }

  private onWheel = (e: WheelEvent) => {
    if (!this.live) return
    if (e.ctrlKey) return // pinch-zoom gesture
    e.preventDefault()
    const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    this.target = this.clampT(this.target + d * k * C.wheel)
  }

  private onDown = (e: PointerEvent) => {
    if (!this.live || e.button !== 0) return
    // Mouse-drag only on horizontal rails; on vertical pages a mouse selects text instead.
    if (this.axis === 'y' && e.pointerType === 'mouse') return
    this.down = true
    this.dragged = false
    this.pointerId = e.pointerId
    this.start = this.last = this.pos(e)
    this.startTarget = this.target
    this.lastTime = performance.now()
    this.flick = 0
  }

  private onMove = (e: PointerEvent) => {
    if (!this.down || e.pointerId !== this.pointerId) return
    const p = this.pos(e)
    const d = this.start - p
    if (Math.abs(d) > C.clickSlop) this.dragged = true
    this.target = this.clampT(this.startTarget + d * C.drag)

    const now = performance.now()
    this.flick = (this.last - p) / Math.max(1, now - this.lastTime) // px/ms
    this.last = p
    this.lastTime = now
  }

  private onUp = () => {
    if (!this.down) return
    this.down = false
    if (performance.now() - this.lastTime < 80) {
      this.target = this.clampT(this.target + this.flick * C.flick * C.drag)
    }
    // a drag that ended outside any element produces no click — don't eat the next one
    if (this.dragged) setTimeout(() => { this.dragged = false }, 50)
  }

  private onClick = (e: MouseEvent) => {
    if (!this.dragged) return
    this.dragged = false
    e.preventDefault()
    e.stopPropagation()
  }

  private onKey = (e: KeyboardEvent) => {
    if (!this.live) return
    const t = e.target as HTMLElement | null
    if (t?.closest?.('input, textarea, select, [contenteditable]')) return
    const page = this.axis === 'x' ? window.innerWidth * 0.8 : window.innerHeight * 0.85
    const steps: Record<string, number> = {
      ArrowRight: 160, ArrowDown: 160, ArrowLeft: -160, ArrowUp: -160,
      PageDown: page, PageUp: -page, ' ': e.shiftKey ? -page : page,
    }
    if (e.key === 'Home' && !this.loop) { e.preventDefault(); this.target = 0; return }
    if (e.key === 'End' && !this.loop) { e.preventDefault(); this.target = this.max; return }
    const step = steps[e.key]
    if (step === undefined) return
    if (e.key === ' ' && t?.closest?.('a, button')) return
    e.preventDefault()
    this.target = this.clampT(this.target + step)
  }

  /** Keyboard focus: bring the focused element into view and undo any native scroll. */
  private onFocus = (e: FocusEvent) => {
    const t = e.target as HTMLElement | null
    if (!this.el || !t || !this.el.contains(t)) return
    let n: HTMLElement | null = this.el.parentElement
    while (n && n !== document.body) {
      n.scrollTop = 0
      n.scrollLeft = 0
      n = n.parentElement
    }
    const r = t.getBoundingClientRect()
    const W = window.innerWidth
    const H = window.innerHeight
    if (this.axis === 'x') {
      if (r.left < W * 0.08 || r.right > W * 0.92) this.target = this.clampT(this.target + r.left + r.width / 2 - W / 2)
    } else if (r.top < H * 0.12 || r.bottom > H * 0.88) {
      this.target = this.clampT(this.target + r.top + r.height / 2 - H / 2)
    }
  }
}
