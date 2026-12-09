import * as THREE from 'three'
import { gsap } from 'gsap'

export interface Rect { x: number; y: number; w: number; h: number }

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Positive modulo. */
export const mod = (n: number, m: number) => ((n % m) + m) % m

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

/** Hex → linear-free vec3 (colour management is off, so this is the raw sRGB triple). */
export const color = (hex: string) => new THREE.Color(hex)

/** gsap.to as a real Promise. */
export const tween = (target: object, vars: gsap.TweenVars) =>
  new Promise<void>((resolve) => {
    gsap.to(target, { ...vars, onComplete: () => resolve() })
  })
