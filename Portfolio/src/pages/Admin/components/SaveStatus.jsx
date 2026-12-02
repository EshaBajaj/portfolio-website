export function SaveMessage({ status }) {
  if (status.state === "idle") return null;
  return (
    <p className={`admin-save-msg admin-save-msg--${status.state}`} role={status.state === "error" ? "alert" : "status"}>
      {status.message}
    </p>
  );
}
