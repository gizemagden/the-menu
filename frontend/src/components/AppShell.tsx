import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { applyMode, getStoredMode, type ThemeMode } from "../theme";
import { HomeIcon, ListIcon, MoonIcon, SunIcon } from "./icons";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center gap-3 rounded-md px-3 text-[15px] font-semibold ${
    isActive
      ? "bg-accent-soft text-accent-text"
      : "text-muted hover:bg-surface-2"
  }`;

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<ThemeMode>(getStoredMode);

  useEffect(() => {
    applyMode(mode);
  }, [mode]);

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
    <div className="flex min-h-screen flex-col bg-canvas text-ink md:flex-row">
      <nav
        aria-label="Main"
        className="flex flex-col gap-3 border-b border-line bg-surface p-4 md:w-62 md:flex-none md:gap-6 md:border-r md:border-b-0 md:px-4 md:py-5"
      >
        <NavLink className="flex items-center gap-2.5 px-2 py-1" to="/home">
          <span
            aria-hidden="true"
            className="inline-flex size-9 flex-none items-center justify-center rounded-md bg-accent font-display text-lg font-extrabold text-on-accent"
          >
            M
          </span>
          <span className="font-display text-[15px] font-bold">The Menu</span>
        </NavLink>
        <div className="flex gap-1 md:flex-col md:gap-0.5">
          <NavLink className={navClass} to="/home">
            <HomeIcon />
            Home
          </NavLink>
          <NavLink className={navClass} to="/menu">
            <ListIcon />
            Items
          </NavLink>
        </div>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-end gap-3 border-b border-line px-4 py-3 md:px-8">
          <p className="text-right text-sm leading-tight">
            <span className="block font-semibold">{user?.username}</span>
            <span className="hidden text-subtle sm:block">{user?.email}</span>
          </p>
          <button
            aria-label={
              mode === "dark" ? "Switch to light theme" : "Switch to dark theme"
            }
            className="btn-icon"
            onClick={() => setMode(mode === "dark" ? "light" : "dark")}
            type="button"
          >
            {mode === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>
          <button
            className="btn-secondary"
            disabled={busy}
            onClick={() => void onLogout()}
            type="button"
          >
            Log out
          </button>
        </header>
        <Outlet />
      </div>
    </div>
  );
}
