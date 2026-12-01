import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./BackButton.css";

/**
 * A floating "back to the list" button for long reads. It appears once the reader has
 * scrolled past the page's own back link, and returns them to the exact spot in the list.
 */
export default function BackButton({ to, label }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 280);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <Link
      to={to}
      state={{ restoreScroll: true }}
      className={`back-fab ${visible ? "is-visible" : ""}`}
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
    >
      <span className="back-fab__arrow" aria-hidden="true">←</span>
      {label}
    </Link>
  );
}
