uniform sampler2D u_prev;
uniform vec2  u_texel;    // one texel of this buffer, in uv
uniform float u_decay;    // survival factor this frame
uniform float u_diff;     // diffusion mix this frame
uniform vec2  u_pos;      // cursor now, uv
uniform vec2  u_lastPos;  // cursor last frame, uv
uniform float u_amp;      // stroke strength (driven by cursor speed)
uniform float u_rad;      // stroke radius, viewport widths
uniform float u_aspect;   // width / height

varying vec2 vUv;

// Not a fluid on purpose: no velocity, no pressure. Decay + diffusion is a sheet
// that remembers the path and relaxes in place, which reads as fabric, not water.
void main() {
  float c = texture2D(u_prev, vUv).r;
  float n = (
    texture2D(u_prev, vUv + vec2(u_texel.x, 0.0)).r +
    texture2D(u_prev, vUv - vec2(u_texel.x, 0.0)).r +
    texture2D(u_prev, vUv + vec2(0.0, u_texel.y)).r +
    texture2D(u_prev, vUv - vec2(0.0, u_texel.y)).r
  ) * 0.25;
  float h = mix(c, n, u_diff) * u_decay;

  // Distance to the segment last → now, in width units so the splat stays round.
  vec2 k  = vec2(1.0, 1.0 / max(u_aspect, 0.01));
  vec2 pa = (vUv - u_lastPos) * k;
  vec2 ba = (u_pos - u_lastPos) * k;
  float t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0);
  vec2 d  = pa - ba * t;

  h += exp(-dot(d, d) / max(u_rad * u_rad, 1e-6)) * u_amp;
  gl_FragColor = vec4(clamp(h, 0.0, 1.0), 0.0, 0.0, 1.0);
}
