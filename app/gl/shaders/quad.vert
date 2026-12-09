varying vec2 vUv;

// Fullscreen quad: positions are already clip space.
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
