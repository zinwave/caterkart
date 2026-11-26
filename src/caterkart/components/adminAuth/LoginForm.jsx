import { useState } from "react";
import { Link } from "react-router-dom";
import { adminLogin } from "../../services/staffAuth";
import { clearToken } from "../../services/authToken";
import "../requireAdmin/styles.scss";

/**
 * Shared password login form for admins and vendors.
 *
 * This was an OTP form. The console can read every customer's order and every
 * vendor payout, so it no longer rides on phone verification — a password is a
 * stronger gate, and it is unaffected while customer OTP is bypassed.
 *
 * Props:
 *  - brand: heading text under the card (e.g. "CaterKart Admin")
 *  - subtitle: small line under the title
 *  - onAuthed(profile): called with the verified staff profile on success
 *  - requireType: optional 'vendor' | 'admin' — restrict who may log in here
 */
export default function LoginForm({ brand, subtitle, onAuthed, requireType, altPrompt, altCta, altTo }) {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const num = phone.trim();
    if (!/^\d{10}$/.test(num)) { setError("Enter a valid 10-digit phone number."); return; }
    if (!password) { setError("Enter your password."); return; }

    setError(""); setBusy(true);
    try {
      const res = await adminLogin(num, password);
      // adminLogin stored the JWT; the profile it returns carries the role/scope.
      const profile = res?.profile;
      if (!profile?.isAdmin) {
        clearToken();
        setError("This number isn't registered. Contact CaterKart to get access.");
        return;
      }
      if (requireType && profile.type !== requireType) {
        clearToken();
        setError(requireType === "vendor"
          ? "This is the vendor login. Please use the admin login."
          : "This is the admin login. Please use the vendor login.");
        return;
      }
      onAuthed(profile);
    } catch (err) {
      // The server answers every credential failure identically on purpose, so
      // there is nothing more specific to show than what it sends back.
      setError(err?.response?.data?.message || "Incorrect phone number or password.");
      setPassword("");
    } finally { setBusy(false); }
  };

  return (
    <div className="admin-gate__card">
      <div className="admin-gate__brand">{brand}</div>

      <form onSubmit={submit} className="admin-gate__form">
        <h1 className="admin-gate__title">Sign in to continue</h1>
        <p className="admin-gate__sub">{subtitle}</p>

        <label className="admin-gate__label">
          Phone number
          <div className="admin-gate__phone">
            <span className="admin-gate__cc">+91</span>
            <input
              type="tel" inputMode="numeric" autoComplete="username" maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              placeholder="10-digit number" autoFocus
            />
          </div>
        </label>

        <label className="admin-gate__label">
          Password
          <div className="admin-gate__password">
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); if (error) setError(""); }}
              placeholder="Your password"
            />
            <button
              type="button"
              className="admin-gate__reveal"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </label>

        {error && <div className="admin-gate__error">{error}</div>}
        <button type="submit" className="admin-gate__btn" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <p className="admin-gate__hint">
          Forgotten your password? Ask a CaterKart admin to set a new one for you.
        </p>
      </form>

      {altPrompt && altTo && (
        <div className="admin-gate__alt">
          {altPrompt} <Link to={altTo} className="admin-gate__altLink">{altCta || "Log in here"}</Link>
        </div>
      )}
    </div>
  );
}
