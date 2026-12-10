import * as THREE from 'three'
import type { Core } from './Core'
import type { Trail } from './Trail'
import type { Afterimage } from './Afterimage'
import { FullscreenPass } from './FullscreenPass'
import { GL_CONFIG } from './config'
import quadVert from './shaders/quad.vert?raw'
import postFrag from './shaders/post.frag?raw'

/** Final pass to the screen: the afterimage, the cursor-trail warp and the page-transition hole. */
export class Post {
  readonly pass: FullscreenPass

  constructor(private core: Core, private trail: Trail, private after: Afterimage) {
    const H = GL_CONFIG.hole
    this.pass = new FullscreenPass(new THREE.ShaderMaterial({
      vertexShader: quadVert,
      fragmentShader: postFrag,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        u_scene: { value: core.target.texture },
        u_after: { value: null },
        u_afterK: { value: after.enabled ? GL_CONFIG.after.strength : 0 },
        u_trail: { value: null },
        u_trailTexel: { value: trail.texel },
        u_aspect: { value: new THREE.Vector2(1, 1) },
        u_time: { value: 0 },
        u_warp: { value: trail.enabled ? GL_CONFIG.trail.warp : 0 },
        u_shade: { value: trail.enabled ? GL_CONFIG.trail.shade : 0 },
        u_center: { value: new THREE.Vector2(0.5, 0.5) },
        u_p: { value: 0 },
        u_lens: { value: H.lens },
        u_orbit: { value: H.orbit },
        u_aberr: { value: H.aberr },
        u_wave: { value: H.wave },
        u_rim: { value: H.rim },
      },
    }))
  }

  get uniforms() {
    return this.pass.uniforms
  }

  render(time: number) {
    const u = this.uniforms
    u.u_scene.value = this.core.target.texture
    u.u_after.value = this.after.texture
    u.u_trail.value = this.trail.texture
    u.u_aspect.value.set(1, this.core.height / this.core.width)
    u.u_time.value = time
    this.pass.render(this.core.renderer, null)
  }
}
