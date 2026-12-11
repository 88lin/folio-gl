uniform vec3  u_bg;
uniform vec3  u_glow;      // colour of the light behind the rail
uniform float u_strength;  // 0 = plain background
uniform vec2  u_center;    // uv
uniform vec2  u_aspect;    // (1, h/w)

varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 q = (vUv - u_center) * u_aspect;
  float d = length(q * vec2(0.7, 1.0));
  float g = exp(-d * d * 4.0);
  vec3 col = u_bg + u_glow * g * u_strength;

  // one step of dither: dark gradients band badly in 8 bits
  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
