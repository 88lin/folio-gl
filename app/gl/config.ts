/**
 * Every tunable number of the WebGL layer lives here.
 * Colours and curves mirror the CSS tokens in assets/css/main.css.
 */
export const GL_CONFIG = {
  colors: {
    bg: '#0b0b0c',
    accent: '#ff5a1f',
  },

  /** Device-pixel-ratio caps — the biggest single performance lever. */
  dpr: { max: 1.75, small: 1.5 },
  /** Below this width (px) the site uses the vertical / lighter layout. */
  smallBreakpoint: 768,

  scroll: {
    lerp: 7,          // how fast `current` chases `target` (higher = snappier)
    wheel: 1,         // wheel multiplier
    drag: 1.7,        // drag multiplier
    flick: 280,       // ms of momentum added on release
    clickSlop: 6,     // px — beyond this a pointerup is a drag, not a click
    velocityScale: 3200, // px/s that maps to |velocity| = 1
  },

  card: {
    bend: 150,         // world units of bow at |velocity| = 1
    lean: 0.11,        // curved-screen depth at the viewport edges (share of width)
    hoverLift: 26,     // world units towards the camera on hover
    rgbShift: 0.012,   // uv offset per unit velocity
    flow: 0.016,       // hover: noise displacement inside the image
    parallax: 0.045,   // image travel inside its frame
    dim: 0.55,         // how far the other cards fade when one is hovered
    reflect: 0.3,      // floor reflection opacity
    reflectGap: 18,    // px between card and its reflection
  },

  floating: {
    width: 0.22,       // share of viewport width
    minWidth: 220,
    maxWidth: 420,
    aspect: 4 / 5,
    follow: 9,         // damping of the cursor follow
    bend: 0.18,        // velocity bend, share of size
    tilt: 0.00007,     // rad per px/s
  },

  trail: {
    radius: 0.055,     // splat radius, share of viewport width
    decay: 0.94,       // per 60 fps frame
    diffusion: 0.25,   // per 60 fps frame
    maxAmp: 0.08,
    warp: 0.028,       // how hard the slope pushes the page
    shade: 0.35,       // how hard the slope is lit
  },

  post: {
    grain: 0.05,
    vignette: 0.22,
  },

  hole: {
    lens: 0.35,
    orbit: 1.6,
    aberr: 0.25,
    wave: 0.08,
    rim: 0.5,          // ember glow on the rim
    cover: 0.85,       // s
    reveal: 1.15,      // s
  },

  reveal: {
    duration: 1.5,
    zoomFrom: 1.35,
    stagger: 0.08,
  },

  flight: {
    duration: 1.3,
    ease: 'expo.inOut',
  },
} as const
