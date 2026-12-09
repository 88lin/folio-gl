import * as THREE from 'three'

/**
 * Reference-counted texture cache, keyed by URL.
 * A card and the hero it flies into share one GPU texture; a texture nobody
 * holds any more is disposed after a grace period (so back/forward is instant).
 */
interface Entry {
  promise: Promise<THREE.Texture>
  texture: THREE.Texture | null
  refs: number
  timer: number
}

const GRACE_MS = 20_000

export class Textures {
  private cache = new Map<string, Entry>()
  private loader = new THREE.TextureLoader().setCrossOrigin('anonymous')
  private anisotropy: number

  constructor(renderer: THREE.WebGLRenderer) {
    this.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  }

  private entry(url: string): Entry {
    let e = this.cache.get(url)
    if (!e) {
      const entry: Entry = { promise: Promise.resolve(null as unknown as THREE.Texture), texture: null, refs: 0, timer: 0 }
      entry.promise = this.loader.loadAsync(url).then((t) => {
        t.anisotropy = this.anisotropy
        t.minFilter = THREE.LinearMipmapLinearFilter
        t.magFilter = THREE.LinearFilter
        t.generateMipmaps = true
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
        entry.texture = t
        return t
      })
      // a failed load is forgotten so a later page can retry it
      entry.promise.catch(() => {
        if (this.cache.get(url) === entry) this.cache.delete(url)
      })
      this.cache.set(url, entry)
      e = entry
    }
    return e
  }

  /** Load without taking a reference (loader / prefetch). */
  preload(url: string) {
    return this.entry(url).promise
  }

  acquire(url: string) {
    const e = this.entry(url)
    e.refs++
    clearTimeout(e.timer)
    return e.promise
  }

  release(url: string) {
    const e = this.cache.get(url)
    if (!e) return
    e.refs = Math.max(0, e.refs - 1)
    if (e.refs > 0) return
    clearTimeout(e.timer)
    e.timer = window.setTimeout(() => {
      if (e.refs > 0 || this.cache.get(url) !== e) return
      e.texture?.dispose()
      this.cache.delete(url)
    }, GRACE_MS)
  }
}

export function textureSize(t: THREE.Texture | null | undefined): [number, number] {
  const img = t?.image as { width?: number; height?: number } | undefined
  return [img?.width || 1, img?.height || 1]
}
