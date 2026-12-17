import { useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";

// Inline sign-in for the AI Guide. It stays inside the guide panel instead
// of sending the user to /login, so the itinerary they're editing (which
// may not be saved yet) is still on screen when they come back.
export default function GuideSignIn({ message }) {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState("login"); // login | signup
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "signup") {
        await signup(email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err.message || "That didn't work. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="guide-signin" data-testid="guide-signin">
      <p className="guide-signin__lead">
        {message || "Sign in to chat with the AI guide. It's free, and your plan stays right here."}
      </p>
      <div className="save-plan__tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          className={mode === "login" ? "is-active" : ""}
          onClick={() => setMode("login")}
        >
          Log in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          className={mode === "signup" ? "is-active" : ""}
          onClick={() => setMode("signup")}
        >
          Sign up
        </button>
      </div>
      <form className="save-plan__form" onSubmit={handleSubmit}>
        <input
          type="email"
          required
          aria-label="Email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          required
          aria-label="Password"
          minLength={mode === "signup" ? 8 : undefined}
          placeholder="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit" disabled={busy}>
          {busy ? "Signing in…" : mode === "signup" ? "Sign up & chat" : "Log in & chat"}
        </button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
