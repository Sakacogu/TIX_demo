import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../lib/auth";

function NavItem({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        [
          "px-3 py-2 rounded-lg border",
          isActive ? "bg-slate-800 border-slate-600 text-white" : "bg-slate-900/40 border-slate-800 text-slate-200 hover:bg-slate-800/40",
        ].join(" ")
      }
    >
      {label}
    </NavLink>
  );
}

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-800 bg-slate-950/60 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center gap-3">
          <Link to="/" className="text-xl font-bold text-white">
            🎫 Tix
          </Link>
          <div className="ml-2 flex gap-2">
            <NavItem to="/events" label="Events" />
            <NavItem to="/venues" label="Venues" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <>
                <NavItem to="/account" label="Account" />
                <button className="secondary" onClick={logout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavItem to="/login" label="Login" />
                <NavItem to="/register" label="Register" />
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>

      <footer className="mx-auto max-w-5xl px-4 py-10 text-sm text-slate-400">
        Frontend demo for the Tix API • Runs on Vite + React + Tailwind
      </footer>
    </div>
  );
}
