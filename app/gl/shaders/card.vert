uniform float u_vel;      // scroll velocity, -1..1
uniform float u_axis;     // 0 = horizontal rail, 1 = vertical
uniform float u_lean;     // 0..1, curved-screen effect
uniform float u_leanK;    // depth at the edges, share of viewport width
uniform float u_bend;     // bow at |velocity| = 1, world units
uniform float u_lift;     // hover lift, world units
uniform vec2  u_viewport; // css px
uniform float u_hover;

varying vec2 vUv;
varying float vDepth;

#define PI 3.14159265

// Keep in sync with DomPlane.placeLabel(), which projects the DOM label with the same maths.
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);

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
