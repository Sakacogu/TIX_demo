import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { ErrorBanner } from "../components/ErrorBanner";

export function RegisterPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("New User");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("Password123!");
  const [error, setError] = useState<unknown>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const hasError = Boolean(error);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    try {
      setIsSubmitting(true);
      await api.register({ fullName, email, password });
      setMessage("✅ Registration successful. Please log in.");
      setTimeout(() => navigate("/login"), 600);
    } catch (err) {
      setError(err);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto space-y-4">
      <div className="card">
        <div className="text-2xl font-bold text-slate-900">Register</div>
        <div className="mt-2 text-sm text-slate-600">Create an account to buy tickets and manage bookings.</div>
      </div>

      {hasError && <ErrorBanner error={error} />}

      <form onSubmit={onSubmit} className="card space-y-3">
        <div>
          <label className="text-xs text-slate-600">Full name</label>
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        <div>
          <label className="text-xs text-slate-600">Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </div>
        <div>
          <label className="text-xs text-slate-600">Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>

        <button className="primary w-full" disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Register"}
        </button>

        {message && <div className="text-sm text-slate-700">{message}</div>}

        <div className="text-sm text-slate-600">
          Already have an account? <Link to="/login">Login</Link>
        </div>
      </form>
    </div>
  );
}
