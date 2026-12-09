import type { Core } from './Core'
import type { Textures } from './textures'
import { DomPlane, type FrameContext, type PlaneHost, type PlaneOptions } from './DomPlane'

/** Registry of DOM-mirrored planes, hover spotlight, and the card → hero handoff. */
export class Planes implements PlaneHost {
  hovered: DomPlane | null = null
  private list = new Set<DomPlane>()
  private flying: DomPlane | null = null
  private orphan = 0

  constructor(private core: Core, private textures: Textures) {}

  get hasFlight() {
    return this.flying !== null
  }

  add(el: HTMLElement, opts: PlaneOptions): DomPlane {
    if (opts.adopt && this.flying && this.flying.src === opts.src) {
      const p = this.flying
      this.flying = null
      clearTimeout(this.orphan)
      p.adopt(el, opts)
      return p
    }
    const p = new DomPlane(this.core, this.textures, this, el, opts)
    this.list.add(p)
    return p
  }

  remove(p: DomPlane) {
    if (p === this.flying) return // its element unmounted, but the plane lives on until the next page adopts it
    this.list.delete(p)
    p.dispose()
  }

  setHovered(p: DomPlane, on: boolean) {
    if (on) this.hovered = p
    else if (this.hovered === p) this.hovered = null
  }

  /**
   * Freeze the plane drawn for `el` where it is, fade every other plane, and
   * resolve when it is safe to change route. The next page's `adopt` image takes it over.
   */
  async handoff(el: HTMLElement) {
    const p = [...this.list].find((x) => x.el === el)
    if (!p) return false
    p.detach()
    this.flying = p
    clearTimeout(this.orphan)
    await Promise.all([...this.list].filter((x) => x !== p).map((x) => x.fadeOut(0.35)))
    // nobody adopted it (404, slow network…) → fade it away
    this.orphan = window.setTimeout(() => this.dropFlight(), 4000)
    return true
  }

  private async dropFlight() {
    const p = this.flying
    if (!p) return
    this.flying = null
    await p.fadeOut(0.3)
    this.list.delete(p)
    p.dispose()
  }

  update(f: FrameContext) {
    for (const p of this.list) p.update(f)
  }
}
