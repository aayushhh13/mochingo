// Liquid reveal for the desktop dark mode button.
//
// The new theme is revealed from the button as an organic, wobbling "liquid"
// edge that spreads across the whole window. It uses the View Transitions API,
// so the browser captures the old and new page as two layers and only the
// clip-path of the top layer is animated. All the keyframes are precomputed
// once per click, so there is no JavaScript running per frame and the
// animation stays smooth even on a busy page.
//
// It only runs on desktop widths, when the browser supports View Transitions
// and when the user has not asked for reduced motion. In every other case the
// theme is simply switched instantly, exactly like before.

const DESKTOP_QUERY = '(min-width: 1000px)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const DURATION_MS = 950;
const FRAMES = 72; // keyframes; the browser interpolates between them
const POINTS = 72; // vertices of the liquid outline

let activeTransition = null;

function canReveal() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false;
  if (typeof document.startViewTransition !== 'function') return false;
  if (typeof window.matchMedia !== 'function') return false;
  if (!window.matchMedia(DESKTOP_QUERY).matches) return false;
  if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return false;
  return true;
}

// Fast start, long soft landing, like liquid settling.
function easeOutLiquid(t) {
  return 1 - Math.pow(1 - t, 3.4);
}

// 0 -> 1 over the first part of the animation, so the edge starts as a clean drop.
function smoothstep(t) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

function buildKeyframes(cx, cy, width, height) {
  // Large enough that the (decaying) wobble still covers the farthest corner.
  const maxR = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy)) * 1.22 + 48;
  const frames = [];
  for (let f = 0; f <= FRAMES; f += 1) {
    const t = f / FRAMES;
    const radius = Math.max(0.5, maxR * easeOutLiquid(t));
    // Wobble swells quickly, then drains away so the edge ends perfectly round.
    const amp = 0.17 * smoothstep(t * 5) * Math.pow(1 - t, 1.35);
    const phase = t * 6.4;
    const pts = [];
    for (let k = 0; k < POINTS; k += 1) {
      const a = (k / POINTS) * Math.PI * 2;
      const wob =
        Math.sin(3 * a + phase) * 0.5 +
        Math.sin(5 * a - phase * 1.3) * 0.3 +
        Math.sin(2 * a + phase * 0.7) * 0.2;
      const r = radius * (1 + amp * wob);
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)}px ${(cy + r * Math.sin(a)).toFixed(1)}px`);
    }
    frames.push({ clipPath: `polygon(${pts.join(',')})` });
  }
  return frames;
}

/**
 * Run `apply` (which must switch the theme synchronously) with a liquid reveal
 * that starts at `origin` ({ x, y } in viewport pixels).
 */
export function runThemeReveal(apply, origin) {
  if (!origin || !canReveal()) {
    apply();
    return;
  }

  if (activeTransition) {
    try {
      activeTransition.skipTransition();
    } catch {
      // ignore
    }
    activeTransition = null;
  }

  const root = document.documentElement;
  const cx = origin.x;
  const cy = origin.y;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const keyframes = buildKeyframes(cx, cy, width, height);

  root.classList.add('theme-switching');

  let transition;
  try {
    transition = document.startViewTransition(() => {
      apply();
    });
  } catch {
    root.classList.remove('theme-switching');
    apply();
    return;
  }
  activeTransition = transition;

  transition.ready
    .then(() => {
      root.animate(keyframes, {
        duration: DURATION_MS,
        easing: 'linear', // easing is already baked into the keyframes
        fill: 'forwards',
        pseudoElement: '::view-transition-new(root)',
      });
    })
    .catch(() => {
      // Transition was skipped or interrupted; the theme is already applied.
    });

  transition.finished
    .catch(() => {})
    .then(() => {
      if (activeTransition === transition) {
        activeTransition = null;
        root.classList.remove('theme-switching');
      }
    });
}
