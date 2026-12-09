import * as THREE from 'three'
import { gsap } from 'gsap'

export interface Rect { x: number; y: number; w: number; h: number }

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Frame-rate independent exponential smoothing. lambda ≈ "how fast", 4–12 is typical. */
export const damp = (a: number, b: number, lambda: number, dt: number) => lerp(a, b, 1 - Math.exp(-lambda * dt))

export const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  w: lerp(a.w, b.w, t),
  h: lerp(a.h, b.h, t),
})

export const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect()
  return { x: r.left, y: r.top, w: r.width, h: r.height }
}

export const radiusOf = (el: Element) => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0

export const reducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const finePointer = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches

/** Colour management is off, so this is the raw sRGB triple the CSS uses. */
export const color = (hex: string) => new THREE.Color(hex)

/** gsap.to as a Promise that always settles — even when the ticker is paused (hidden tab). */
export const tween = (target: object, vars: gsap.TweenVars) =>
  new Promise<void>((resolve) => {
    const seconds = Number(vars.duration ?? 0.5) + Number(vars.delay ?? 0)
    const timer = window.setTimeout(resolve, seconds * 1000 + 400)
    gsap.to(target, {
      ...vars,
      onComplete: () => {
        clearTimeout(timer)
        resolve()
      },
    })
  })
