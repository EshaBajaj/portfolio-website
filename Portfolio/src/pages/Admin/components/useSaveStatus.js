import { useRef, useState } from "react";

/** Tracks one form's save so the button and message reflect what really happened. */
export function useSaveStatus() {
  const [status, setStatus] = useState({ state: "idle", message: "" });
  const timer = useRef(0);

  const run = async (save) => {
    clearTimeout(timer.current);
    setStatus({ state: "saving", message: "Saving…" });
    const ok = await save();
    if (ok) {
      setStatus({ state: "saved", message: "Saved. It's live on the site now." });
      timer.current = setTimeout(() => setStatus({ state: "idle", message: "" }), 4000);
    } else {
      setStatus({ state: "error", message: "Not saved. See the message at the top of the page, then try again." });
    }
    return ok;
  };
  return [status, run];
}
