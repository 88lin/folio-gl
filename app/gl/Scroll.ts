import { GL_CONFIG } from './config'
import { clamp } from './utils'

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
 *
 * Input model (after the reference site):
 *  - wheel/trackpad deltas × C.wheel go straight to the target;
 *  - a lone mouse-wheel notch is doubled and fed in over a few frames, so a
 *    clicky wheel glides instead of stepping;
 *  - drag pushes the target by the pointer delta × C.drag, and a quick release
 *    adds the last delta × C.flick.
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
  private layoutCbs = new Set<() => void>()

  private el: HTMLElement | null = null
  private mode: ScrollAxis = 'auto'
  private key = ''
  private saved = new Map<string, number>()
  private pending: number | null = null
  private pendingUntil = 0
  private ro: ResizeObserver | null = null
  private written = ''

  // wheel
  private boost = 0
  private lastWheel = -Infinity
  private streamAt = -Infinity
  private lastInputAt = -Infinity
  private snapPoints: number[] | null = null
  private loop = 0

  // drag
  private pressed = false
  private dragging = false
  private swallowClick = false
  private pointerId = -1
  private startX = 0
  private startY = 0
  private last = 0
  private lastDelta = 0
  private lastMoveAt = 0

  constructor() {
    window.addEventListener('wheel', this.onWheel, { passive: false })
    window.addEventListener('pointerdown', this.onDown)
    window.addEventListener('pointermove', this.onMove, { passive: false })
    window.addEventListener('pointerup', this.onUp)
    window.addEventListener('pointercancel', this.onCancel)
    window.addEventListener('blur', this.onCancel)
    window.addEventListener('click', this.onClick, true) // capture: swallow the click that ends a drag
    window.addEventListener('keydown', this.onKey)
    window.addEventListener('focusin', this.onFocus)
  }

  /** 0..1 through the attached element. */
  get progress() {
    return this.max <= 0 ? 0 : clamp(this.current / this.max, 0, 1)
  }

  /** Still easing towards the target. */
  get busy() {
    return this.boost !== 0 || Math.abs(this.target - this.current) > 0.05
  }

  /** Called whenever the attached element or its size changes (attach, detach, resize). */
  onLayout(cb: () => void) {
    this.layoutCbs.add(cb)
    return () => {
      this.layoutCbs.delete(cb)
    }
  }

  private emitLayout() {
    for (const cb of this.layoutCbs) cb()
  }

  /** Fingerprint of what this writes, for render-on-demand. */
  get sig() {
    return `${this.axis}${this.current.toFixed(2)}`
  }

  /**
   * Positions (in scroll px, ascending) the scroller settles on once input stops.
   * Pass an empty array to turn snapping off.
   */
  setSnapPoints(points: number[]) {
    this.snapPoints = points.length ? [...points].sort((a, b) => a - b) : null
  }

  /**
   * Make the content endless: the scroller travels one period and then wraps, so the
   * element must repeat itself every `length` px. 0 turns it off.
   */
  setLoop(length: number) {
    this.loop = length > 0 ? length : 0
    if (this.loop) this.max = this.loop
  }

  /** Ends clamp the scroller; an endless one keeps going in either direction. */
  private bound(v: number) {
    return this.loop > 0 ? v : clamp(v, 0, this.max)
  }

  attach(el: HTMLElement, opts: ScrollOptions = {}) {
    if (this.el) this.detach(this.el)
    this.el = el
    this.mode = opts.axis ?? 'auto'
    this.key = opts.key ?? ''
    this.target = this.current = this.velocity = this.boost = 0
    this.written = ''
    this.enabled = true
    this.snapPoints = null
    this.loop = 0
    this.endDrag()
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
    this.emitLayout()
  }

  detach(el: HTMLElement | null | undefined) {
    if (!el || el !== this.el) return
    if (this.key) this.saved.set(this.key, this.target)
    this.ro?.disconnect()
    this.ro = null
    this.el = null
    this.max = 0
    this.boost = 0
    this.pending = null
    this.snapPoints = null
    this.loop = 0
    this.endDrag()
    this.emitLayout()
  }

  measure() {
    const el = this.el
    if (!el) return
    const small = window.innerWidth < GL_CONFIG.smallBreakpoint
    const axis = this.mode === 'auto' ? (small ? 'y' : 'x') : this.mode

    if (axis !== this.axis) {
      this.axis = axis
      this.target = this.current = this.boost = 0
      el.style.transform = ''
      this.written = ''
    }

    if (this.loop > 0) {
      this.max = this.loop
    } else {
      const r = el.getBoundingClientRect()
      // the rect already includes our own translate — add it back
      this.max = Math.max(0, axis === 'x'
        ? r.left + this.current + r.width - window.innerWidth
        : r.top + this.current + r.height - window.innerHeight)
      this.target = clamp(this.target, 0, this.max)
      this.current = clamp(this.current, 0, this.max)
    }
    this.applyPending()
    this.emitLayout()
  }

  /** Layout can still grow right after attach (fonts, images) — keep trying the restore for a moment. */
  private applyPending() {
    if (this.pending === null) return
    if (performance.now() > this.pendingUntil) {
      this.pending = null
      return
    }
    this.target = this.current = this.bound(this.pending)
    if (this.loop > 0 || this.max >= this.pending) this.pending = null
  }

  to(value: number, immediate = false) {
    this.pending = null
    this.boost = 0
    this.target = this.bound(value)
    if (immediate) this.current = this.target
  }

  private push(delta: number) {
    this.pending = null
    this.target = this.bound(this.target + delta)
  }

  /** Nearest snap point to `v`, or `v` itself when snapping is off. */
  private nearestSnap(v: number) {
    const pts = this.snapPoints
    if (!pts) return v
    let best = pts[0]!
    let bestD = Infinity
    for (const p of pts) {
      const d = Math.abs(p - v)
      if (d < bestD) {
        bestD = d
        best = p
      }
    }
    if (this.loop > 0) {
      // endless: the same points one period either side are just as valid
      for (const p of pts) {
        for (const shift of [-this.loop, this.loop]) {
          const d = Math.abs(p + shift - v)
          if (d < bestD) {
            bestD = d
            best = p + shift
          }
        }
      }
      return best
    }
    return clamp(best, 0, this.max)
  }

  /** Next snap point in `dir` from the current target, or null when snapping is off. */
  private stepSnap(dir: 1 | -1) {
    const pts = this.snapPoints
    if (!pts) return null
    const eps = 1
    if (dir > 0) {
      const next = pts.find((p) => p > this.target + eps)
      // endless: past the last point comes the first one again, one period on
      if (next === undefined && this.loop > 0) return pts[0]! + this.loop
      return clamp(next ?? this.max, 0, this.max)
    }
    let prev = -1
    for (const p of pts) if (p < this.target - eps) prev = p
    if (prev < 0 && this.loop > 0) return pts[pts.length - 1]! - this.loop
    return clamp(prev < 0 ? 0 : prev, 0, this.max)
  }

  update(dt: number) {
    const frames = Math.min(dt * 60, 4)

    // a lone wheel notch, fed in over a few frames
    if (this.boost !== 0) {
      const b = this.boost * (1 - Math.pow(1 - C.notchEase, frames))
      this.boost -= b
      if (Math.abs(this.boost) < 0.05) {
        this.push(b + this.boost)
        this.boost = 0
      } else {
        this.push(b)
      }
    }

    // once the input goes quiet, settle on the nearest card
    if (this.snapPoints && this.live && !this.pressed && this.boost === 0 && this.pending === null
      && performance.now() - this.lastInputAt > C.snapDelay) {
      const snapped = this.nearestSnap(this.target)
      if (Math.abs(snapped - this.target) > 0.5) this.target = snapped
    }

    const prev = this.current
    this.current += (this.target - this.current) * (1 - Math.pow(1 - C.ease, frames))
    if (Math.abs(this.current - this.target) < 0.05) this.current = this.target

    const v = dt > 0 ? (this.current - prev) / dt : 0 // px/s
    const k = 1 - Math.exp(-10 * dt)
    this.velocity += (clamp(v / C.velocityScale, -1, 1) - this.velocity) * k
    if (Math.abs(this.velocity) < 1e-4) this.velocity = 0

    // endless: one period on looks exactly the same, so stepping back is invisible
    if (this.loop > 0) {
      if (this.current >= this.loop) {
        this.current -= this.loop
        this.target -= this.loop
      } else if (this.current < 0) {
        this.current += this.loop
        this.target += this.loop
      }
    }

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

  // ── wheel ──────────────────────────────────────────────────────────

  private onWheel = (e: WheelEvent) => {
    if (!this.live) return
    if (e.ctrlKey) return // pinch-zoom gesture: leave it to the browser
    e.preventDefault()
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1
    const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    const d = raw * unit

    const gap = e.timeStamp - this.lastWheel
    if (gap < C.streamGap) this.streamAt = e.timeStamp
    const notch = Math.abs(d) >= C.notchMin && gap >= C.streamGap && e.timeStamp - this.streamAt >= C.streamHold
    this.lastWheel = e.timeStamp
    this.lastInputAt = performance.now()

    if (notch) this.boost += d * C.wheel * C.notch
    else this.push(d * C.wheel)
  }

  // ── drag ───────────────────────────────────────────────────────────

  private pos(e: PointerEvent) {
    return this.axis === 'x' ? e.clientX : e.clientY
  }

  private onDown = (e: PointerEvent) => {
    this.swallowClick = false
    if (!this.live || e.button !== 0) return
    // Mouse-drag only on horizontal rails; on vertical pages a mouse selects text instead.
    if (this.axis === 'y' && e.pointerType === 'mouse') return
    this.pressed = true
    this.dragging = false
    this.pointerId = e.pointerId
    this.startX = e.clientX
    this.startY = e.clientY
    this.last = this.pos(e)
    this.lastDelta = 0
    this.lastMoveAt = e.timeStamp
  }

  private onMove = (e: PointerEvent) => {
    if (!this.pressed || e.pointerId !== this.pointerId) return
    if (!this.live) {
      this.endDrag()
      return
    }
    if (!this.dragging) {
      const dx = Math.abs(e.clientX - this.startX)
      const dy = Math.abs(e.clientY - this.startY)
      const along = this.axis === 'x' ? dx : dy
      const across = this.axis === 'x' ? dy : dx
      if (along <= C.dragSlop || along <= across) return
      this.dragging = true
      this.boost = 0
      this.last = this.pos(e)
      document.documentElement.classList.add('is-grabbing')
    }
    e.preventDefault()
    const p = this.pos(e)
    this.lastDelta = (this.last - p) * C.drag
    this.lastMoveAt = e.timeStamp
    this.lastInputAt = performance.now()
    this.last = p
    if (this.lastDelta) this.push(this.lastDelta)
  }

  private onUp = (e: PointerEvent) => {
    if (!this.pressed || e.pointerId !== this.pointerId) return
    if (this.dragging) {
      this.swallowClick = true // the click that ends this drag must not open a card
      if (this.lastDelta && e.timeStamp - this.lastMoveAt < C.flickWindow) this.push(this.lastDelta * C.flick)
      // a drag that ended outside any element produces no click — don't eat the next real one
      window.setTimeout(() => { this.swallowClick = false }, 80)
    }
    this.lastInputAt = performance.now()
    this.endDrag()
  }

  private onCancel = () => {
    this.endDrag()
  }

  private endDrag() {
    this.pressed = false
    this.dragging = false
    this.lastDelta = 0
    this.pointerId = -1
    document.documentElement.classList.remove('is-grabbing')
  }

  private onClick = (e: MouseEvent) => {
    if (!this.swallowClick) return
    this.swallowClick = false
    e.preventDefault()
    e.stopPropagation()
  }

  // ── keyboard ───────────────────────────────────────────────────────

  private onKey = (e: KeyboardEvent) => {
    if (!this.live || e.metaKey || e.ctrlKey || e.altKey) return
    const t = e.target as HTMLElement | null
    if (t?.closest?.('input, textarea, select, [contenteditable]')) return
    const page = (this.axis === 'x' ? window.innerWidth : window.innerHeight) * C.page
    const steps: Record<string, number> = {
      ArrowRight: C.arrow, ArrowDown: C.arrow, ArrowLeft: -C.arrow, ArrowUp: -C.arrow,
      PageDown: page, PageUp: -page, ' ': e.shiftKey ? -page : page,
    }
    if (e.key === 'Home') {
      e.preventDefault()
      this.to(this.loop > 0 ? (this.snapPoints?.[0] ?? 0) : 0)
      return
    }
    if (e.key === 'End') {
      e.preventDefault()
      const pts = this.snapPoints
      this.to(this.loop > 0 ? (pts?.[pts.length - 1] ?? this.max) : this.max)
      return
    }
    const step = steps[e.key]
    if (step === undefined) return
    if (e.key === ' ' && t?.closest?.('a, button')) return
    e.preventDefault()
    this.lastInputAt = performance.now()
    // with snap points the arrows walk card to card; PageUp / PageDown still jump a screen
    const isArrow = e.key.startsWith('Arrow')
    const snapped = isArrow ? this.stepSnap(step > 0 ? 1 : -1) : null
    if (snapped !== null) this.to(snapped)
    else this.push(step)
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
