import type * as THREE from 'three'
import { gsap } from 'gsap'
import type { Post } from './Post'
import { GL_CONFIG } from './config'
import { reducedMotion, tween } from './utils'

const page = () => document.querySelector<HTMLElement>('[data-page]')

/**
 * The hole: opens from the cursor, swallows the page, then closes over the new one.
 * DOM text is not part of the canvas, so the page element fades alongside it.
 * Every step settles on a timer as well, so the screen can never stay covered.
 */
export class Transition {
  covered = false

  constructor(private post: Post) {}

  get busy() {
    return gsap.isTweening(this.post.uniforms.u_p)
  }

  get sig() {
    return this.post.uniforms.u_p.value.toFixed(4)
  }

  async cover(center: THREE.Vector2) {
    const u = this.post.uniforms
    u.u_center.value.set(
      Math.min(1, Math.max(0, center.x)),
      Math.min(1, Math.max(0, center.y)),
    )
    const d = reducedMotion() ? 0.01 : GL_CONFIG.hole.cover
    const el = page()
    if (el) {
      gsap.killTweensOf(el)
      gsap.to(el, { opacity: 0, duration: d * 0.6, ease: 'power2.in' })
    }
    this.covered = true
    await tween(u.u_p, { value: 1, duration: d, ease: 'power3.in', overwrite: true })
  }

  reveal() {
    if (!this.covered) return
    this.covered = false
    const u = this.post.uniforms
    const d = reducedMotion() ? 0.01 : GL_CONFIG.hole.reveal
    const el = page()
    if (el) {
      gsap.killTweensOf(el)
      gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: d * 0.6, delay: d * 0.2, ease: 'power2.out', clearProps: 'opacity' })
    }
    gsap.to(u.u_p, { value: 0, duration: d, ease: 'expo.out', overwrite: true })
  }

  /** Immediately show whatever page is there (used when a navigation is cancelled). */
  reset() {
    this.covered = false
    const u = this.post.uniforms
    gsap.killTweensOf(u.u_p)
    gsap.to(u.u_p, { value: 0, duration: 0.4, ease: 'power2.out' })
    const el = page()
    if (el) {
      gsap.killTweensOf(el)
      gsap.to(el, { opacity: 1, duration: 0.3, clearProps: 'opacity' })
    }
  }
}
