uniform sampler2D u_scene;
uniform sampler2D u_trail;
uniform vec2  u_trailTexel;
uniform vec2  u_aspect;   // (1, h/w): distances below are in viewport WIDTHS
uniform vec2  u_res;      // drawing-buffer px
uniform float u_time;

// cursor trail
uniform float u_warp;
uniform float u_shade;

// page-transition hole
uniform vec2  u_center;   // uv
uniform float u_p;        // 0 untouched → 1 screen swallowed
uniform float u_lens;
uniform float u_orbit;
uniform float u_aberr;
uniform float u_wave;
uniform float u_rim;
uniform vec3  u_accent;

// finish
uniform float u_grain;
uniform float u_vignette;

varying vec2 vUv;

#define PI 3.14159265

vec2 rot(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c) * v;
}

// Three soft lobes beating against five — the rim never reads as a perfect circle.
float lobes(float a) {
  return sin(a * 3.0 + u_time * 0.7) * 0.6 + sin(a * 5.0 - u_time * 0.45) * 0.4;
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 uv = vUv;

  // 1. Trail: read the height field's slope and push the page "uphill".
  float hl = texture2D(u_trail, uv - vec2(u_trailTexel.x, 0.0)).r;
  float hr = texture2D(u_trail, uv + vec2(u_trailTexel.x, 0.0)).r;
  float hd = texture2D(u_trail, uv - vec2(0.0, u_trailTexel.y)).r;
  float hu = texture2D(u_trail, uv + vec2(0.0, u_trailTexel.y)).r;
  vec2 grad = vec2(hr - hl, hu - hd);
  uv -= grad * u_warp;
  float light = dot(grad, normalize(vec2(-0.4, 0.5))) * u_shade;

  vec3 col;

  if (u_p > 0.0001) {
    // 2. Hole: a growing dark disc that lenses and swirls the page around its rim.
    vec2 q = (uv - u_center) * u_aspect;
    float r = length(q) + 1e-5;
    float a = atan(q.y, q.x);

    float full = length(u_aspect) * 1.1; // reaches the farthest corner from anywhere
    float R = u_p * full * (1.0 + u_wave * sin(PI * u_p) * lobes(a));

    float k = clamp(R / r, 0.0, 1.0);
    vec2 qs = rot(q, u_orbit * k * k);            // frame dragging
    float defl = (R * u_lens) * (R * u_lens) / r; // 1/r deflection, Einstein-ring style
    vec2 dir = qs / r;
    vec2 base = qs + dir * defl;
    vec2 ab = dir * defl * u_aberr;

    col.r = texture2D(u_scene, u_center + (base + ab) / u_aspect).r;
    col.g = texture2D(u_scene, u_center + base / u_aspect).g;
    col.b = texture2D(u_scene, u_center + (base - ab) / u_aspect).b;

    float inside = 1.0 - smoothstep(R - 0.003, R + 0.003, r);
    float dr = (r - R) / 0.012; // pow() is undefined for a negative base in GLSL
    float rim = exp(-dr * dr) * sin(PI * u_p);
    col = mix(col, vec3(0.0), inside) + rim * u_rim * u_accent;
  } else {
    col = texture2D(u_scene, uv).rgb;
  }

  col += light;

  // 3. Finish: vignette + animated film grain (also hides 8-bit banding).
  vec2 v = vUv - 0.5;
  col *= 1.0 - u_vignette * dot(v, v) * 2.0;
  float g = hash(floor(vUv * u_res) + fract(u_time * 7.0) * 100.0) - 0.5;
  col += g * u_grain;

  gl_FragColor = vec4(col, 1.0);
}
