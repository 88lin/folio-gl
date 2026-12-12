uniform sampler2D u_tex;
uniform float u_hasTex;    // 0 → placeholder tone, 1 → texture
uniform vec2  u_imgSize;   // texture px
uniform vec2  u_size;      // plane css px
uniform float u_radius;    // css px, read from the element's border-radius
uniform float u_alpha;
uniform float u_reveal;    // 0 closed → 1 open
uniform float u_zoom;      // image scale inside the frame
uniform float u_hoverZoom;
uniform float u_hover;
uniform float u_vel;
uniform float u_axis;
uniform float u_time;
uniform vec2  u_mouse;     // pointer in this plane's uv
uniform float u_flow;      // hover noise drift
uniform float u_rgb;       // RGB split per unit velocity
uniform vec2  u_parallax;  // uv offset of the image inside its frame
uniform float u_dim;       // 0..1 — another card is hovered
uniform float u_dimK;
uniform float u_edge;     // hairline on the rim, added light
uniform vec3  u_bg;
uniform vec4  u_clip;      // x, y, w, h in css px, top-left origin — the sheet the picture lives in
uniform float u_clipRadius;
uniform float u_clipOn;
uniform vec2  u_res;       // viewport css px
uniform float u_dpr;
uniform float u_lit;       // 0..1 — the card is on the rail and lit
uniform float u_curve;     // how convex the panel is
uniform float u_diffK;     // how much the unlit side darkens
uniform float u_specK;     // sheen strength
uniform float u_gloss;     // sheen tightness

varying vec2 vUv;
varying float vDepth;
varying float vTurn;

const vec3 LIGHT = vec3(-0.3714, 0.5571, 0.7428); // normalize(-0.4, 0.6, 0.8)

void main() {
  // Pictures inside a sheet are clipped to it, so nothing spills past the panel's edge.
  if (u_clipOn > 0.5) {
    vec2 sp = vec2(gl_FragCoord.x / u_dpr, u_res.y - gl_FragCoord.y / u_dpr);
    vec2 q = sp - (u_clip.xy + u_clip.zw * 0.5);
    if (sdRoundBox(q, u_clip.zw * 0.5, u_clipRadius) > 0.0) discard;
  }

  // Rounded rect in pixel space; the reveal collapses it vertically about its centre.
  vec2 p = (vUv - 0.5) * u_size;
  vec2 b = u_size * 0.5 * vec2(1.0, u_reveal);
  float r = min(u_radius, min(b.x, b.y));
  float d = sdRoundBox(p, b, r);
  float mask = 1.0 - smoothstep(-0.75, 0.75, d);
  if (mask <= 0.0) discard;

  vec2 uv = uvCover(vUv, u_size, u_imgSize);
  uv = (uv - 0.5) / max(u_zoom * (1.0 + u_hoverZoom * u_hover), 0.01) + 0.5 + u_parallax;

  // Hover: the picture starts to drift, strongest under the cursor.
  float aspect = u_size.x / max(u_size.y, 1.0);
  float near = 1.0 - smoothstep(0.0, 0.8, length((vUv - u_mouse) * vec2(aspect, 1.0)));
  vec2 n = vec2(
    snoise(uv * 2.4 + vec2(u_time * 0.12, 0.0)),
    snoise(uv * 2.4 + vec2(3.7, u_time * 0.1))
  );
  uv += n * u_flow * u_hover * (0.35 + 0.65 * near);

  // RGB split along the scroll axis, proportional to velocity.
  vec2 dir = mix(vec2(1.0, 0.0), vec2(0.0, 1.0), u_axis) * u_vel * u_rgb;
  vec3 col = vec3(
    texture2D(u_tex, uv + dir).r,
    texture2D(u_tex, uv).g,
    texture2D(u_tex, uv - dir).b
  );
  col = mix(u_bg + 0.025, col, u_hasTex);

  // Depth: cards leaning away get a touch darker.
  col *= 1.0 - clamp(-vDepth / 900.0, 0.0, 0.35);

  // Light. The panel is convex and turned towards the middle of the room, so the side
  // that faces the lamp brightens and a soft sheen runs across it.
  vec3 nrm = normalize(vec3(-(vUv.x - 0.5) * 2.0 * u_curve, 0.0, 1.0));
  float cs = cos(vTurn);
  float sn = sin(vTurn);
  nrm = vec3(nrm.x * cs + nrm.z * sn, nrm.y, -nrm.x * sn + nrm.z * cs);
  float lit = dot(nrm, LIGHT) * 0.5 + 0.5;       // wrapped: nothing falls to black
  vec3 h = normalize(LIGHT + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(nrm, h), 0.0), u_gloss);
  col *= 1.0 - u_lit * u_diffK * (1.0 - lit);
  col += vec3(u_specK * u_lit * spec);

  // Spotlight: when another card is hovered this one sinks into the dark.
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, vec3(lum) * 0.4, u_dim * u_dimK);

  // A faint sheen follows the cursor across the hovered card.
  col += u_hover * near * 0.03;

  // Hairline just inside the rim: the pictures are low-key, and without it a
  // dark corner melts into the black page and the card loses its shape.
  float rim = 1.0 - smoothstep(0.0, 0.9, abs(d + 0.9));
  col += rim * u_edge * (1.0 + u_hover);

  gl_FragColor = vec4(col, mask * u_alpha);
}
