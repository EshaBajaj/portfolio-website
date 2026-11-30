/** Minimum time (from page start) the logo splash stays up, so it never just flashes. */
const MIN_VISIBLE_MS = 900;
const FADE_MS = 500;

/**
 * Fades out the logo splash that index.html paints before any code loads.
 * Call once the app has rendered its first frame.
 */
export function hideSplash() {
  const splash = document.getElementById("splash");
  if (!splash) return;

  const wait = Math.max(0, MIN_VISIBLE_MS - performance.now());
  setTimeout(() => {
    splash.classList.add("is-hidden");
    setTimeout(() => splash.remove(), FADE_MS);
  }, wait);
}
