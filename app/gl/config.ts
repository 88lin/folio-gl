/**
 * Every tunable number of the WebGL layer lives here.
 * Colours mirror the CSS tokens in app/assets/css/main.css — change both together.
 */
export const GL_CONFIG = {
  colors: {
    bg: '#070707',
  },

  /** Device-pixel-ratio cap — the biggest single performance lever. */
  dpr: 1.75,
  /** Below this width (px) the rail turns vertical. */
  smallBreakpoint: 768,

  scroll: {
    lerp: 7,             // how fast `current` chases `target` (higher = snappier)
    wheel: 1,            // wheel multiplier
    drag: 1.6,           // drag multiplier
    flick: 260,          // ms of momentum added on release
    clickSlop: 6,        // px — beyond this a pointerup is a drag, not a click
    velocityScale: 3200, // px/s that maps to |velocity| = 1
  },

  card: {
    bend: 120,           // world units of bow at |velocity| = 1
    lean: 0.085,         // curved-screen depth at the viewport edges (share of width)
    hoverLift: 22,       // world units towards the camera on hover
    hoverZoom: 0.045,    // image scale-up inside the frame on hover
    rgbShift: 0.009,     // uv offset per unit velocity
    flow: 0.011,         // hover: noise drift inside the image
    parallax: 0.035,     // image travel inside its frame
    dim: 0.55,           // how far the other cards sink when one is hovered
  },

  trail: {
    radius: 0.05,        // splat radius, share of viewport width
    decay: 0.94,         // per 60 fps frame
    diffusion: 0.25,     // per 60 fps frame
    maxAmp: 0.06,
    warp: 0.02,          // how hard the slope pushes the page
    shade: 0.16,         // how hard the slope is lit
  },

  hole: {
    lens: 0.3,
    orbit: 1.2,
    aberr: 0.2,
    wave: 0.07,
    rim: 0.3,
    cover: 0.75,         // s
    reveal: 1.0,         // s
  },

  /** Ambient light behind the rail, tinted by the project in the centre. */
  backdrop: {
    strength: 0.12,
    follow: 2.5,         // colour damping
  },

  reveal: {
    duration: 1.4,
    zoomFrom: 1.3,
    stagger: 0.07,
  },

  flight: {
    duration: 1.2,
    ease: 'expo.inOut',
  },

  /** Hard limits so nothing can ever leave the screen covered. */
  failsafe: {
    ready: 5000,         // ms — planes reveal even if the loader never finishes
    reveal: 2500,        // ms — the hole reopens even if the page never reports in
    orphan: 3000,        // ms — a flying card nobody adopted fades away
  },
} as const
