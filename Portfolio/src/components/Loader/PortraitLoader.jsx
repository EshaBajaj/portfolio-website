import { useEffect, useRef, useState } from "react";
import portraitLine from "../../assets/brand/portrait-line.svg?raw";
import logo from "../../assets/brand/logo.png";
import "./PortraitLoader.css";

const SEEN_KEY = "esha_loader_seen";
const DRAW_MS = 1300;
const LOGO_MS = 700;
const EXIT_MS = 500;

function alreadySeen() {
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

/** First-visit intro: line-art portrait draws itself, then resolves into the round logo. */
export default function PortraitLoader() {
  const [phase, setPhase] = useState(() => (alreadySeen() ? "done" : "draw"));
  const artRef = useRef(null);

  useEffect(() => {
    if (phase === "done") return;
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* storage unavailable: loader simply plays again next time */
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paths = artRef.current?.querySelectorAll("path") ?? [];
    paths.forEach((p, i) => {
      p.setAttribute("pathLength", "1");
      p.style.animationDelay = `${(i / paths.length) * (DRAW_MS * 0.7)}ms`;
    });

    const drawFor = reduced ? 0 : DRAW_MS;
    const timers = [
      setTimeout(() => setPhase("logo"), drawFor),
      setTimeout(() => setPhase("exit"), drawFor + LOGO_MS),
      setTimeout(() => setPhase("done"), drawFor + LOGO_MS + EXIT_MS),
    ];
    return () => timers.forEach(clearTimeout);
    // Run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className={`portrait-loader portrait-loader--${phase}`}
      onClick={() => setPhase("done")}
      role="presentation"
    >
      <div className="portrait-loader__stage">
        <div
          ref={artRef}
          className="portrait-loader__art"
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: portraitLine }}
        />
        <img src={logo} alt="Esha Bajaj" className="portrait-loader__logo" />
      </div>
    </div>
  );
}
