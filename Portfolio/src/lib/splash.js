// How long the logo splash holds, counted from page start. The first visit in a session
// gets the full moment (the ring in index.html takes ~2.6s to draw); reloads after that
// are kept short so the splash never gets in the way.
const FIRST_VISIT_MS = 2700;
const REPEAT_VISIT_MS = 1100;
const FADE_MS = 600;
const SEEN_KEY = "esha_splash_seen";

function holdTime() {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return 600;
  try {
    if (sessionStorage.getItem(SEEN_KEY)) return REPEAT_VISIT_MS;
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    // storage blocked: just use the full hold
  }
  return FIRST_VISIT_MS;
}

/**
 * Fades out the logo splash that index.html paints before any code loads.
 * Call once the app has rendered its first frame.
 */
export function hideSplash() {
  const splash = document.getElementById("splash");
  if (!splash) return;

  const wait = Math.max(0, holdTime() - performance.now());
  setTimeout(() => {
    splash.classList.add("is-hidden");
    setTimeout(() => splash.remove(), FADE_MS);
  }, wait);
}
