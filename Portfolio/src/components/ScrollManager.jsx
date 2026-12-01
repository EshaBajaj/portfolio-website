import { useEffect, useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const STORE_KEY = "esha_scroll_positions";

function readPositions() {
  try {
    return JSON.parse(sessionStorage.getItem(STORE_KEY)) || {};
  } catch {
    return {};
  }
}

function savePosition(path, y) {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify({ ...readPositions(), [path]: y }));
  } catch {
    // storage blocked: scroll restore just won't remember
  }
}

/** Retries a scroll for a short while, since data, images and lazy pages load after navigation. */
function scrollWhenReady(attempt) {
  let frame;
  const started = performance.now();
  const tick = () => {
    if (attempt() || performance.now() - started > 1500) return;
    frame = requestAnimationFrame(tick);
  };
  tick();
  return () => cancelAnimationFrame(frame);
}

/**
 * Site-wide scroll behaviour:
 * - a new page (link click) opens at the top;
 * - going back (browser Back, or a link with state.restoreScroll) returns to where you were;
 * - links with a #hash scroll to that section.
 */
export default function ScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const key = location.pathname;

  useEffect(() => {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
  }, []);

  // Remember how far down each page the reader is.
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => savePosition(key, window.scrollY));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [key]);

  useLayoutEffect(() => {
    const restoring = navigationType === "POP" || location.state?.restoreScroll;
    const saved = readPositions()[key];

    if (restoring && typeof saved === "number" && saved > 0) {
      return scrollWhenReady(() => {
        const maxY = document.documentElement.scrollHeight - window.innerHeight;
        window.scrollTo(0, Math.min(saved, maxY));
        return maxY >= saved;
      });
    }

    if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1));
      return scrollWhenReady(() => {
        const target = document.getElementById(id);
        if (target) target.scrollIntoView();
        return Boolean(target);
      });
    }

    window.scrollTo(0, 0);
    return undefined;
    // location.key changes on every navigation, even to the same path.
  }, [location.key]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
