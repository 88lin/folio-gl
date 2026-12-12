uniform vec3  u_bg;
uniform vec3  u_glow;      // colour of the light behind the rail
uniform float u_strength;  // 0 = plain background
uniform vec2  u_center;    // uv
uniform vec2  u_aspect;    // (1, h/w)

uniform vec2  u_res;       // viewport css px
uniform float u_camZ;      // camera distance
uniform float u_floor;     // grid line brightness (0 = no floor)
uniform float u_cell;      // world units between lines
uniform float u_floorY;    // world y of the ground
uniform float u_fade;      // how fast the grid dies with distance
uniform float u_horizon;

uniform vec4  u_card;      // the card in the middle of the room, css px
uniform vec3  u_cardGlow;
uniform float u_cardAlpha;

uniform vec4  u_sheet;     // x, y, w, h in css px, top-left origin
uniform float u_sheetRadius;
uniform vec3  u_sheetColor;
uniform float u_sheetAlpha;

varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 q = (vUv - u_center) * u_aspect;
  float d = length(q * vec2(0.7, 1.0));
  float g = exp(-d * d * 4.0);
  vec3 col = u_bg + u_glow * g * u_strength;

  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * u_res;                  // css px, top-left origin
  vec2 w0 = vec2(px.x - u_res.x * 0.5, u_res.y * 0.5 - px.y);  // where this pixel sits at z = 0

  // The ground: a grid in perspective, fading into the dark. No branch — derivatives
  // are undefined inside non-uniform control flow, and the grid needs fwidth.
  float t = u_floorY / min(w0.y, -0.5);
  vec2 fp = vec2(w0.x * t, u_camZ * (1.0 - t));
  vec2 cell = fp / u_cell;
  vec2 grid = abs(fract(cell - 0.5) - 0.5) / max(fwidth(cell), 1e-5);
  float line = 1.0 - min(min(grid.x, grid.y), 1.0);
  col += vec3(u_floor) * line * exp(-u_camZ * t * u_fade) * step(w0.y, -0.5);

  // Where the floor meets the dark, and the light the middle card pools on the ground.
  col += vec3(u_horizon) * exp(-abs(w0.y) * 0.02) * step(w0.y, 0.0);
  if (u_cardAlpha > 0.001) {
    vec2 cc = vec2(u_card.x + u_card.z * 0.5, u_card.y + u_card.w * 1.1);
    vec2 dd = (px - cc) / vec2(u_card.z * 0.7, u_card.w * 0.42);
    col += u_cardGlow * exp(-dot(dd, dd) * 1.5) * u_cardAlpha;
  }

  // The sheet: a light panel the pictures sit in.
  if (u_sheetAlpha > 0.001) {
    vec2 p = px - (u_sheet.xy + u_sheet.zw * 0.5);
    float m = 1.0 - smoothstep(-0.75, 0.75, sdRoundBox(p, u_sheet.zw * 0.5, u_sheetRadius));
    col = mix(col, u_sheetColor, m * u_sheetAlpha);
  }

  // one step of dither: dark gradients band badly in 8 bits
  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
