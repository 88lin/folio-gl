uniform sampler2D u_tex;
uniform sampler2D u_tex2;     // looping clip, cross-faded in while hovered
uniform vec2  u_imgSize2;
uniform float u_mix;         // 0 still → 1 clip
uniform float u_hasTex;    // 0 → placeholder tone, 1 → texture
uniform vec2  u_imgSize;   // texture px
uniform vec2  u_size;      // plane css px
uniform float u_radius;    // css px, read from the element's border-radius
uniform vec2  u_focus;     // where the subject sits in the image, 0..1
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

varying vec2 vUv;
varying float vDepth;

// Image uv inside the frame: cover-fit around the subject, then zoom and parallax.
vec2 frameUv(vec2 img) {
  vec2 uv = uvCover(vUv, u_size, img, u_focus);
  return (uv - 0.5) / max(u_zoom * (1.0 + u_hoverZoom * u_hover), 0.01) + 0.5 + u_parallax;
}

void main() {
  // Rounded rect in pixel space; the reveal collapses it vertically about its centre.
  vec2 p = (vUv - 0.5) * u_size;
  vec2 b = u_size * 0.5 * vec2(1.0, u_reveal);
  float r = min(u_radius, min(b.x, b.y));
  float d = sdRoundBox(p, b, r);
  float mask = 1.0 - smoothstep(-0.75, 0.75, d);
  if (mask <= 0.0) discard;

  vec2 uv = frameUv(u_imgSize);

  // Hover: the picture starts to drift, strongest under the cursor.
  float aspect = u_size.x / max(u_size.y, 1.0);
  float near = 1.0 - smoothstep(0.0, 0.8, length((vUv - u_mouse) * vec2(aspect, 1.0)));
  vec2 n = vec2(
    snoise(uv * 2.4 + vec2(u_time * 0.12, 0.0)),
    snoise(uv * 2.4 + vec2(3.7, u_time * 0.1))
  );
  vec2 drift = n * u_flow * u_hover * (0.35 + 0.65 * near);
  uv += drift;

  // RGB split along the scroll axis, proportional to velocity.
  vec2 dir = mix(vec2(1.0, 0.0), vec2(0.0, 1.0), u_axis) * u_vel * u_rgb;
  vec3 col = vec3(
    texture2D(u_tex, uv + dir).r,
    texture2D(u_tex, uv).g,
    texture2D(u_tex, uv - dir).b
  );

  // The clip takes over the still while the card is hovered.
  if (u_mix > 0.001) {
    vec2 uv2 = frameUv(u_imgSize2) + drift;
    vec3 clip = vec3(
      texture2D(u_tex2, uv2 + dir).r,
      texture2D(u_tex2, uv2).g,
      texture2D(u_tex2, uv2 - dir).b
    );
    col = mix(col, clip, u_mix);
  }
  col = mix(u_bg + 0.025, col, u_hasTex);

  // Depth: cards leaning away get a touch darker.
  col *= 1.0 - clamp(-vDepth / 900.0, 0.0, 0.35);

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
