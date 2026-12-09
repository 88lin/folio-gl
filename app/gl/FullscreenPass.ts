import * as THREE from 'three'

/** A clip-space quad with its own scene — for simulation and post passes. */
export class FullscreenPass {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  readonly mesh: THREE.Mesh

  constructor(readonly material: THREE.ShaderMaterial) {
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
    this.mesh.frustumCulled = false
    this.scene.add(this.mesh)
  }

  get uniforms() {
    return this.material.uniforms
  }

  render(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget | null) {
    renderer.setRenderTarget(target)
    renderer.render(this.scene, this.camera)
  }
}
