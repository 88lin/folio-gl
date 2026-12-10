uniform sampler2D u_prev;   // last frame's memory
uniform sampler2D u_scene;  // this frame
uniform vec2  u_texel;
uniform float u_decay;     // survival factor this frame
uniform float u_diff;      // softening mix this frame

varying vec2 vUv;

void main() {
  vec3 prev = texture2D(u_prev, vUv).rgb;
  // soften the memory a little every frame: the trail has to read as light, not as a copy
  vec3 soft = (
    texture2D(u_prev, vUv + vec2(u_texel.x, 0.0)).rgb +
    texture2D(u_prev, vUv - vec2(u_texel.x, 0.0)).rgb +
    texture2D(u_prev, vUv + vec2(0.0, u_texel.y)).rgb +
    texture2D(u_prev, vUv - vec2(0.0, u_texel.y)).rgb
  ) * 0.25;
  vec3 memory = mix(prev, soft, u_diff) * u_decay;

  // brightest wins: what moved leaves a trail, what is still never doubles itself
  gl_FragColor = vec4(max(memory, texture2D(u_scene, vUv).rgb), 1.0);
}
