uniform float u_vel;      // scroll velocity, -1..1
uniform float u_axis;     // 0 = horizontal rail, 1 = vertical
uniform float u_lean;     // 0..1, curved-screen effect
uniform float u_leanK;    // depth at the edges, share of viewport width
uniform float u_bend;     // bow at |velocity| = 1, world units
uniform float u_lift;     // hover lift, world units
uniform vec2  u_viewport; // css px
uniform vec2  u_size;     // plane css px
uniform float u_hover;
uniform float u_mirror;   // 1 = this mesh is the floor reflection
uniform float u_gap;      // css px between the card and its reflection

varying vec2 vUv;
varying float vDepth;

#define PI 3.14159265

void main() {
  vUv = uv;
  vec3 p = position;

  // The reflection is the same unit plane flipped about the card's bottom edge
  // (local y = -0.5) and pushed down by the gap. uv.y = 0 now touches the card.
  if (u_mirror > 0.5) p.y = -1.0 - p.y - u_gap / max(u_size.y, 1.0);

  vec4 w = modelMatrix * vec4(p, 1.0);

  // 1. Bow along the scroll direction — the faster you scroll, the more the sheet bends.
  float s = mix(uv.x, uv.y, u_axis);
  w.z += sin(s * PI) * u_vel * u_bend;

  // 2. Curved screen: cards recede as they approach the left/right edge.
  float ex = clamp(w.x / (u_viewport.x * 0.5), -1.6, 1.6);
  w.z -= u_lean * ex * ex * u_viewport.x * u_leanK;

  // 3. Hover lifts the card towards the camera.
  w.z += u_hover * u_lift;

  vDepth = w.z;
  gl_Position = projectionMatrix * viewMatrix * w;
}
