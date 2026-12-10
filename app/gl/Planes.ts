import type { Core } from './Core'
import type { Textures } from './textures'
import type { Scroll } from './Scroll'
import { GL_CONFIG } from './config'
import { DomPlane, type FrameContext, type PlaneHost, type PlaneOptions } from './DomPlane'

/** Registry of DOM-mirrored planes: hover spotlight and the card → hero handoff. */
export class Planes implements PlaneHost {
  hovered: DomPlane | null = null
  private list = new Set<DomPlane>()
  private flying: DomPlane | null = null
  private flyingFrom: { el: HTMLElement; label: HTMLElement | null } | null = null
  private orphan = 0

  constructor(private core: Core, private textures: Textures, private scroll: Scroll) {
    core.onResize(() => this.invalidate())
  }

  get hasFlight() {
    return this.flying !== null
  }

  /** The plane mirroring `el`, if there is one. */
  get(el: Element) {
    for (const p of this.list) if (p.el === el) return p
    return undefined
  }

  /** Layout may have moved: every plane re-reads its element on the next frame. */
  invalidate() {
    for (const p of this.list) p.invalidate()
  }

  get busy() {
    for (const p of this.list) if (p.busy) return true
    return false
  }

  get sig() {
    let s = ''
    for (const p of this.list) s += `${p.sig}|`
    return s
  }

  add(el: HTMLElement, opts: PlaneOptions): DomPlane {
    if (opts.adopt && this.flying && this.flying.src === opts.src) {
      const p = this.flying
      this.flying = null
      this.flyingFrom = null
      clearTimeout(this.orphan)
      p.adopt(el, opts)
      return p
    }
    const p = new DomPlane(this.core, this.textures, this, this.scroll, el, opts)
    this.list.add(p)
    return p
  }

  remove(p: DomPlane) {
    if (p === this.flying) return // its element unmounted, but the plane lives on until the next page adopts it
    this.list.delete(p)
    if (this.hovered === p) this.hovered = null
    p.dispose()
  }

  /**
   * Freeze the plane drawn for `el` where it is, fade every other plane, and
   * resolve when it is safe to change route. The next page's `adopt` image takes it over.
   */
  async handoff(el: HTMLElement, label: HTMLElement | null = null) {
    const p = [...this.list].find((x) => x.el === el)
    if (!p) return false
    this.dropFlightNow() // a previous, unfinished handoff
    p.detach()
    this.flying = p
    this.flyingFrom = { el, label }
    clearTimeout(this.orphan)
    this.orphan = window.setTimeout(() => this.dropFlight(), GL_CONFIG.failsafe.orphan)
    await Promise.all([...this.list].filter((x) => x !== p).map((x) => x.fade(0, 0.35)))
    return true
  }

  /** The navigation was cancelled: put the card back and bring the others back. */
  cancelFlight() {
    const p = this.flying
    const from = this.flyingFrom
    this.flying = null
    this.flyingFrom = null
    clearTimeout(this.orphan)
    if (p && from && from.el.isConnected) p.reattach(from.el, from.label)
    else if (p) this.disposeLater(p)
    for (const x of this.list) if (x !== p && x.el) x.fade(1, 0.4)
  }

  private dropFlightNow() {
    const p = this.flying
    if (!p) return
    this.flying = null
    this.flyingFrom = null
    clearTimeout(this.orphan)
    this.list.delete(p)
    p.dispose()
  }

  private dropFlight() {
    const p = this.flying
    if (!p) return
    this.flying = null
    this.flyingFrom = null
    this.disposeLater(p)
  }

  private async disposeLater(p: DomPlane) {
    await p.fade(0, 0.3)
    this.list.delete(p)
    p.dispose()
  }

  update(f: FrameContext) {
    let hovered: DomPlane | null = null
    if (f.target) {
      for (const p of this.list) {
        if (p.el && !p.isFlying && p.el.contains(f.target)) {
          hovered = p
          break
        }
      }
    }
    this.hovered = hovered
    for (const p of this.list) p.update(f)
  }
}
