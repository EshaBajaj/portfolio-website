import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginAdmin } from "../../lib/portfolioApi";
import "./Admin.css";
import { usePageMeta } from "../../lib/seo";

export default function AdminLogin() {
  usePageMeta({ title: "Admin sign in", path: "/admin/login", noindex: true });
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await loginAdmin(passcode);
      navigate("/admin");
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <h2>Portfolio Admin Portal</h2>
          <p>Enter passkey to manage projects, blogs, and profile settings.</p>
        </div>

        <form onSubmit={handleLogin} className="admin-login-form">
          <div className="admin-form-group">
            <label htmlFor="admin-passcode">Passkey</label>
            <input
              id="admin-passcode"
              type="password"
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                setError("");
              }}
              placeholder="Enter admin passkey"
              required
            />
          </div>

          {error && (
            <p className="admin-error-text">
              {error}
            </p>
          )}

          <button type="submit" className="admin-btn admin-btn--primary" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign In to Dashboard"}
          </button>
        </form>

        <div className="admin-login-footer">
          <button
            type="button"
            className="admin-link-btn"
            onClick={() => navigate("/")}
          >
            ← Back to Portfolio
          </button>
        </div>
      </div>
    </div>
  );
}
