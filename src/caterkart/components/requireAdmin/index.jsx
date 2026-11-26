import Seo from "../../../components/Seo";
import { Outlet } from "react-router-dom";
import LoginForm from "../adminAuth/LoginForm";
import { useAdminAuth } from "../adminAuth/context";
import "./styles.scss";

/**
 * Gate for all /admin routes. Authenticates with a phone number and a password
 * (scrypt-hashed server-side) — not an OTP, because this console reads every
 * order and vendor payout. Auth lives only in memory (refresh = re-login).
 * Both full admins and vendor-admins enter here; the UI is restricted by role.
 */
export default function RequireAdmin() {
  const { profile, setProfile } = useAdminAuth();

  if (profile?.isAdmin) {
    // No header here any more. The app's own header carries the admin nav —
    // this used to render a second one directly beneath it.
    return (
      <div className="admin-shell">
        <Outlet />
      </div>
    );
  }

  return (
    <div className="admin-gate">
      <Seo title="Admin Sign In" path="/admin" noindex />
      <LoginForm
        brand="CaterKart Admin"
        subtitle="Enter your registered admin phone number."
        onAuthed={setProfile}
        altPrompt="Are you a vendor?"
        altCta="Log in here"
        altTo="/vendor/login"
      />
    </div>
  );
}
