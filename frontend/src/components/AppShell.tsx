import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function onLogout() {
    setBusy(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f8f5f0]">
      <header className="border-b border-amber-200 bg-white/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-8">
            <NavLink className="text-lg font-semibold text-amber-950" to="/home">
              The Menu
            </NavLink>
            <nav className="flex gap-1 text-sm font-medium">
              <NavLink
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 ${
                    isActive
                      ? "bg-amber-100 text-amber-950"
                      : "text-stone-600 hover:bg-stone-100"
                  }`
                }
                to="/home"
              >
                Home
              </NavLink>
              <NavLink
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 ${
                    isActive
                      ? "bg-amber-100 text-amber-950"
                      : "text-stone-600 hover:bg-stone-100"
                  }`
                }
                to="/menu"
              >
                Menu builder
              </NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <p className="hidden text-right text-sm sm:block">
              <span className="block font-medium text-stone-900">
                {user?.username}
              </span>
              <span className="text-stone-500">{user?.email}</span>
            </p>
            <button
              className="btn-secondary"
              disabled={busy}
              onClick={() => void onLogout()}
              type="button"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
