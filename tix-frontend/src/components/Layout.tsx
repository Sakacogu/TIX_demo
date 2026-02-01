import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../lib/auth";

function NavItem({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        [
          "px-3 py-2 rounded-lg border",
          isActive
            ? "bg-sky-100 border-sky-200 text-sky-900"
            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50",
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
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center gap-3">
          <Link to="/" className="text-xl font-bold text-slate-900">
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

      <footer className="mx-auto max-w-5xl px-4 py-10 text-sm text-slate-500" />
    </div>
  );
}
