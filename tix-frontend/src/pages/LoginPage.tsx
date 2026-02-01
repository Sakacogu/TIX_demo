import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { ErrorBanner } from "../components/ErrorBanner";

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("seed@example.com");
  const [password, setPassword] = useState("Password123!");
  const [error, setError] = useState<unknown>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const hasError = Boolean(error);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      setIsSubmitting(true);
      await login(email, password);
      navigate("/account");
    } catch (err) {
      setError(err);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto space-y-4">
      <div className="card">
        <div className="text-2xl font-bold text-slate-900">Login</div>
        <div className="mt-2 text-sm text-slate-600">
          Use the seeded user by default, or create a new account in Register.
        </div>
      </div>

      {hasError && <ErrorBanner error={error} />}

      <form onSubmit={onSubmit} className="card space-y-3">
        <div>
          <label className="text-xs text-slate-600">Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </div>
        <div>
          <label className="text-xs text-slate-600">Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="primary w-full" disabled={isSubmitting}>
          {isSubmitting ? "Logging in..." : "Login"}
        </button>
        <div className="text-sm text-slate-600">
          No account? <Link to="/register">Register</Link>
        </div>
      </form>
    </div>
  );
}
