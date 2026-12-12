/**
 * Every tunable number of the WebGL layer lives here.
 * Colours mirror the CSS tokens in app/assets/css/main.css — change both together.
 *
 * The scroll numbers follow the reference site's hand-tuned feel
 * (jesperlandberg.com): a 0.1-per-frame lerp, wheel × 1.25, single mouse-wheel
 * notches doubled and eased in, drag × 1.5 with a ×12 flick on release.
 */
export const GL_CONFIG = {
  colors: {
    bg: '#000000',
  },

  /** Device-pixel-ratio cap — the biggest single performance lever. */
  dpr: 1.75,
  /** Below this width (px) the rail turns vertical. Matches the CSS breakpoint. */
  smallBreakpoint: 650,

  scroll: {
    ease: 0.1,           // share of the remaining distance covered per 60 fps frame
    wheel: 1.25,         // wheel / trackpad multiplier
    notch: 2,            // extra multiplier for a lone mouse-wheel notch…
    notchEase: 0.22,     // …which is fed in over a few frames instead of at once
    notchMin: 40,        // px — a delta this big, alone, is a notch
    streamGap: 30,       // ms — events closer than this are a trackpad stream
    streamHold: 500,     // ms — no notch boost this soon after a stream
    drag: 1.5,           // drag multiplier
    flick: 12,           // the last drag delta × this is added on a quick release
    flickWindow: 100,    // ms — "quick release"
    dragSlop: 10,        // px along the axis before a press becomes a drag
    snapDelay: 140,      // ms of quiet input before the scroller settles on a snap point
    arrow: 100,          // px per arrow key
    page: 0.9,           // share of the viewport per PageUp / PageDown / Space
    velocityScale: 3000, // px/s that maps to |velocity| = 1
  },

  card: {
    bend: 110,           // world units of bow at |velocity| = 1
    lean: 0.08,          // curved-screen depth at the viewport edges (share of width)
    tilt: 0.24,          // radians a card turns about its own vertical axis at the viewport edge
    bulge: 26,           // world units the middle of a card sits in front of its edges
    curve: 0.55,         // how convex the panel is — what the light slides across
    diffuse: 0.42,       // how much the side turned away from the lamp darkens
    specular: 0.1,       // sheen strength
    gloss: 18,           // sheen tightness
    hoverLift: 18,       // world units towards the camera on hover
    hoverZoom: 0.035,    // image scale-up inside the frame on hover
    rgbShift: 0.008,     // uv offset per unit velocity
    flow: 0.009,         // hover: noise drift inside the image
    parallax: 0.03,      // image travel inside its frame
    dim: 0.5,            // how far the other cards sink when one is hovered
    edge: 0.07,          // hairline on the card's rim — keeps dark pictures from melting into the black
  },

  /** The ground the rail stands on: a grid in perspective, fading to the horizon. */
  floor: {
    cell: 170,           // world units between lines
    strength: 0.2,       // line brightness
    fade: 0.0006,        // how fast the grid dies with distance
    depth: 0.47,         // how far below the centre the floor sits, share of the viewport height
    horizon: 0.05,       // faint band where the floor meets the dark
    pool: 0.16,          // light pooled on the floor under the card in the middle
  },

  /** The panel a project opens into. */
  sheet: {
    color: '#f3f2ee',
  },

  trail: {
    radius: 0.05,        // splat radius, share of viewport width
    decay: 0.94,         // per 60 fps frame
    diffusion: 0.25,     // per 60 fps frame
    maxAmp: 0.05,
    warp: 0.018,         // how hard the slope pushes the page
    shade: 0.12,         // how hard the slope is lit
  },

  hole: {
    lens: 0.3,
    orbit: 1.1,
    aberr: 0.18,
    wave: 0.06,
    rim: 0.22,
    cover: 0.7,          // s
    reveal: 1.25,        // s
  },

  /** Ambient light behind the rail, tinted by the project in the centre. */
  backdrop: {
    strength: 0.13,
    follow: 2.2,         // colour damping
  },

  reveal: {
    duration: 1.6,
    zoomFrom: 1.25,
    stagger: 0.08,
  },

  flight: {
    duration: 1.25,
    ease: 'expo.inOut',
  },

  /** Hard limits so nothing can ever leave the screen covered. */
  failsafe: {
    ready: 5000,         // ms — planes reveal even if the loader never finishes
    reveal: 2500,        // ms — the hole reopens even if the page never reports in
    orphan: 3000,        // ms — a flying card nobody adopted fades away
  },
} as const
