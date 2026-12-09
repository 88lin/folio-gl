uniform sampler2D u_texA;
uniform sampler2D u_texB;
uniform vec2  u_sizeA;    // texture px
uniform vec2  u_sizeB;
uniform vec2  u_size;     // plane css px
uniform float u_mix;      // 0 = A, 1 = B
uniform float u_alpha;
uniform float u_reveal;
uniform float u_radius;
uniform float u_time;
uniform vec2  u_vel;
uniform float u_rgb;

varying vec2 vUv;

void main() {
  vec2 p = (vUv - 0.5) * u_size;
  vec2 b = u_size * 0.5 * u_reveal;
  float r = min(u_radius, min(b.x, b.y));
  float mask = 1.0 - smoothstep(-0.75, 0.75, sdRoundBox(p, b, r));
  if (mask <= 0.0) discard;

  float zoom = 1.0 + (1.0 - u_reveal) * 0.4;
  vec2 dir = u_vel * u_rgb;

  vec2 ua = (uvCover(vUv, u_size, u_sizeA) - 0.5) / zoom + 0.5;
  vec2 ub = (uvCover(vUv, u_size, u_sizeB) - 0.5) / zoom + 0.5;
  vec3 a = vec3(texture2D(u_texA, ua + dir).r, texture2D(u_texA, ua).g, texture2D(u_texA, ua - dir).b);
  vec3 c = vec3(texture2D(u_texB, ub + dir).r, texture2D(u_texB, ub).g, texture2D(u_texB, ub - dir).b);

  // Noise dissolve between the two pictures.
  float n = snoise(vUv * 3.5 + u_time * 0.15) * 0.5 + 0.5;
  float m = smoothstep(n - 0.15, n + 0.15, u_mix * 1.3 - 0.15);

  gl_FragColor = vec4(mix(a, c, m), mask * u_alpha);
}
