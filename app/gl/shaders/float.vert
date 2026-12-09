uniform vec2  u_vel;   // pointer velocity, normalised -1..1
uniform float u_bendK; // share of size

varying vec2 vUv;

#define PI 3.14159265

void main() {
  vUv = uv;
  vec3 p = position;
  // The middle of the sheet lags behind the cursor — it reads as cloth on a string.
  p.x -= sin(uv.y * PI) * u_vel.x * u_bendK;
  p.y += sin(uv.x * PI) * u_vel.y * u_bendK;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
