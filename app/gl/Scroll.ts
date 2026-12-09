import { GL_CONFIG } from './config'
import { clamp, damp } from './utils'

export type ScrollAxis = 'x' | 'y' | 'auto'

export interface ScrollOptions {
  /** 'auto' = horizontal from the small breakpoint up, vertical below it. */
  axis?: ScrollAxis
  /** Remember the position under this key, restored on browser back/forward. */
  key?: string
}

const C = GL_CONFIG.scroll

/**
 * Custom scroller. The page never scrolls natively: we keep a `target`, ease
 * `current` toward it and write a transform on the attached element. The DOM
 * moves (so hit-testing stays correct) and the GL planes follow the DOM.
 */
export class Scroll {
  target = 0
  current = 0
  /** Smoothed, normalised -1..1 — drives bending and RGB split in the shaders. */
  velocity = 0
  max = 0
  axis: 'x' | 'y' = 'y'
  enabled = true
  /** Set on popstate; an attach within the next few seconds restores its saved position. */
  restoreAt = -Infinity

  private el: HTMLElement | null = null
  private mode: ScrollAxis = 'auto'
  private key = ''
  private saved = new Map<string, number>()
  private pending: number | null = null
  private pendingUntil = 0
  private ro: ResizeObserver | null = null
  private written = ''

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

  /** 0..1 through the attached element. */
  get progress() {
    return this.max <= 0 ? 0 : clamp(this.current / this.max, 0, 1)
  }

  attach(el: HTMLElement, opts: ScrollOptions = {}) {
    if (this.el) this.detach(this.el)
    this.el = el
    this.mode = opts.axis ?? 'auto'
    this.key = opts.key ?? ''
    this.target = this.current = this.velocity = 0
    this.written = ''
    this.enabled = true
    this.down = false
    this.ro = new ResizeObserver(() => this.measure())
    this.ro.observe(el)
    this.measure()

    // back/forward: put the page back where the visitor left it
    const restore = this.key && performance.now() - this.restoreAt < 3000 ? this.saved.get(this.key) : undefined
    this.restoreAt = -Infinity
    if (restore !== undefined && restore > 0) {
      this.pending = restore
      this.pendingUntil = performance.now() + 1500
      this.applyPending()
    }
  }

  detach(el: HTMLElement | null | undefined) {
    if (!el || el !== this.el) return
    if (this.key) this.saved.set(this.key, this.target)
    this.ro?.disconnect()
    this.ro = null
    this.el = null
    this.max = 0
    this.pending = null
    this.down = false
  }

  measure() {
    const el = this.el
    if (!el) return
    const small = window.innerWidth < GL_CONFIG.smallBreakpoint
    const axis = this.mode === 'auto' ? (small ? 'y' : 'x') : this.mode

    if (axis !== this.axis) {
      this.axis = axis
      this.target = this.current = 0
      el.style.transform = ''
      this.written = ''
    }

    const r = el.getBoundingClientRect()
    // the rect already includes our own translate — add it back
    this.max = Math.max(0, axis === 'x'
      ? r.left + this.current + r.width - window.innerWidth
      : r.top + this.current + r.height - window.innerHeight)
    this.target = clamp(this.target, 0, this.max)
    this.current = clamp(this.current, 0, this.max)
    this.applyPending()
  }

  /** Layout can still grow right after attach (fonts) — keep trying the restore for a moment. */
  private applyPending() {
    if (this.pending === null) return
    if (performance.now() > this.pendingUntil) {
      this.pending = null
      return
    }
    this.target = this.current = clamp(this.pending, 0, this.max)
    if (this.max >= this.pending) this.pending = null
  }

  to(value: number, immediate = false) {
    this.pending = null
    this.target = clamp(value, 0, this.max)
    if (immediate) this.current = this.target
  }

  update(dt: number) {
    const prev = this.current
    this.current = damp(this.current, this.target, C.lerp, dt)
    if (Math.abs(this.current - this.target) < 0.05) this.current = this.target

    const v = dt > 0 ? (this.current - prev) / dt : 0 // px/s
    this.velocity = damp(this.velocity, clamp(v / C.velocityScale, -1, 1), 10, dt)
    if (Math.abs(this.velocity) < 1e-4) this.velocity = 0

    if (this.el) {
      const t = this.axis === 'x'
        ? `translate3d(${(-this.current).toFixed(2)}px,0,0)`
        : `translate3d(0,${(-this.current).toFixed(2)}px,0)`
      if (t !== this.written) {
        this.el.style.transform = t
        this.written = t
      }
    }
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
    this.pending = null
    const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    this.target = clamp(this.target + d * k * C.wheel, 0, this.max)
  }

  private onDown = (e: PointerEvent) => {
    if (!this.live || e.button !== 0) return
    // Mouse-drag only on horizontal rails; on vertical pages a mouse selects text instead.
    if (this.axis === 'y' && e.pointerType === 'mouse') return
    this.down = true
    this.dragged = false
    this.pending = null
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
    this.target = clamp(this.startTarget + d * C.drag, 0, this.max)

    const now = performance.now()
    this.flick = (this.last - p) / Math.max(1, now - this.lastTime) // px/ms
    this.last = p
    this.lastTime = now
  }

  private onUp = () => {
    if (!this.down) return
    this.down = false
    if (performance.now() - this.lastTime < 80) {
      this.target = clamp(this.target + this.flick * C.flick * C.drag, 0, this.max)
    }
    // a drag that ended outside any element produces no click — don't eat the next real one
    if (this.dragged) window.setTimeout(() => { this.dragged = false }, 60)
  }

  private onClick = (e: MouseEvent) => {
    if (!this.dragged) return
    this.dragged = false
    e.preventDefault()
    e.stopPropagation()
  }

  private onKey = (e: KeyboardEvent) => {
    if (!this.live || e.metaKey || e.ctrlKey || e.altKey) return
    const t = e.target as HTMLElement | null
    if (t?.closest?.('input, textarea, select, [contenteditable]')) return
    const page = this.axis === 'x' ? window.innerWidth * 0.8 : window.innerHeight * 0.85
    const steps: Record<string, number> = {
      ArrowRight: 160, ArrowDown: 160, ArrowLeft: -160, ArrowUp: -160,
      PageDown: page, PageUp: -page, ' ': e.shiftKey ? -page : page,
    }
    if (e.key === 'Home') { e.preventDefault(); this.to(0); return }
    if (e.key === 'End') { e.preventDefault(); this.to(this.max); return }
    const step = steps[e.key]
    if (step === undefined) return
    if (e.key === ' ' && t?.closest?.('a, button')) return
    e.preventDefault()
    this.to(this.target + step)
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
      if (r.left < W * 0.08 || r.right > W * 0.92) this.to(this.target + r.left + r.width / 2 - W / 2)
    } else if (r.top < H * 0.12 || r.bottom > H * 0.88) {
      this.to(this.target + r.top + r.height / 2 - H / 2)
    }
  }
}
