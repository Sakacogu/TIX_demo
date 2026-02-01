import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <div className="card">
      <div className="text-xl font-bold">404</div>
      <div className="mt-2 text-slate-300">Page not found.</div>
      <div className="mt-4">
        <Link to="/events">Go to events</Link>
      </div>
    </div>
  );
}
