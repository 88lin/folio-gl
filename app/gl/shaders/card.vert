uniform float u_vel;      // scroll velocity, -1..1
uniform float u_axis;     // 0 = horizontal rail, 1 = vertical
uniform float u_lean;     // 0..1, curved-screen effect
uniform float u_leanK;    // depth at the edges, share of viewport width
uniform float u_tilt;     // radians the card turns at the viewport edge
uniform float u_bulge;    // world units the middle of the card sits in front of its edges
uniform float u_bend;     // bow at |velocity| = 1, world units
uniform float u_lift;     // hover lift, world units
uniform vec2  u_viewport; // css px
uniform float u_hover;

varying vec2 vUv;
varying float vDepth;
varying float vTurn;

#define PI 3.14159265

// Keep in sync with DomPlane.placeLabel(), which projects the DOM label with the same maths.
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec4 c = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);

  // 1. Bow along the scroll direction — the faster you scroll, the more the sheet bends.
  float s = mix(uv.x, uv.y, u_axis);
  w.z += sin(s * PI) * u_vel * u_bend;

  // 2. Curved screen: cards recede as they approach the left/right edge.
  float ex = clamp(w.x / (u_viewport.x * 0.5), -1.6, 1.6);
  w.z -= u_lean * ex * ex * u_viewport.x * u_leanK;

  // 3. The card is a slightly convex panel, so it catches the light like an object.
  float bx = (uv.x - 0.5) * 2.0;
  w.z += u_lean * u_bulge * (1.0 - bx * bx);

  // 4. …and it turns about its own vertical axis to face the middle of the room.
  float a = u_lean * u_tilt * clamp(c.x / (u_viewport.x * 0.5), -1.6, 1.6);
  vTurn = a;
  vec3 rel = w.xyz - c.xyz;
  float cs = cos(a);
  float sn = sin(a);
  w.xyz = c.xyz + vec3(rel.x * cs + rel.z * sn, rel.y, -rel.x * sn + rel.z * cs);

  // 5. Hover lifts the card towards the camera.
  w.z += u_hover * u_lift;

  vDepth = w.z;
  gl_Position = projectionMatrix * viewMatrix * w;
}
