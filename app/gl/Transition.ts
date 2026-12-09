import type * as THREE from 'three'
import { gsap } from 'gsap'
import type { Post } from './Post'
import { GL_CONFIG } from './config'
import { reducedMotion, tween } from './utils'

/** The hole: opens from the click point, swallows the page, then closes over the new one. */
export class Transition {
  covered = false

  constructor(private post: Post) {}

  private page() {
    return document.querySelector<HTMLElement>('[data-page]')
  }

  async cover(center: THREE.Vector2) {
    const u = this.post.uniforms
    u.u_center.value.copy(center)
    const d = reducedMotion() ? 0.01 : GL_CONFIG.hole.cover
    const page = this.page()
    // DOM text is not part of the canvas, so it fades instead of warping.
    if (page) gsap.to(page, { opacity: 0, duration: d * 0.6, ease: 'power2.in' })
    gsap.killTweensOf(u.u_p)
    await tween(u.u_p, { value: 1, duration: d, ease: 'power3.in' })
    this.covered = true
  }

  reveal() {
    if (!this.covered) return
    this.covered = false
    const u = this.post.uniforms
    const d = reducedMotion() ? 0.01 : GL_CONFIG.hole.reveal
    const page = this.page()
    if (page) gsap.fromTo(page, { opacity: 0 }, { opacity: 1, duration: d * 0.6, delay: d * 0.25, ease: 'power2.out' })
    gsap.to(u.u_p, { value: 0, duration: d, ease: 'expo.out' })
  }
}
