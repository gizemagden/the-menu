import { useEffect, useState, useSyncExternalStore } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { readProfile } from "../profile";
import {
  applyAccent,
  applyMode,
  getStoredMode,
  type ThemeMode,
} from "../theme";
import { Alert } from "./Alert";
import { CommandPalette, type Command } from "./CommandPalette";
import {
  EyeIcon,
  HomeIcon,
  ListIcon,
  MoonIcon,
  PaletteIcon,
  SearchIcon,
  SettingsIcon,
  SunIcon,
} from "./icons";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center gap-3 rounded-md px-3 text-[15px] font-semibold md:justify-center lg:justify-start ${
    isActive
      ? "bg-accent-soft text-accent-text"
      : "text-muted hover:bg-surface-2"
  }`;

const NAV = [
  { to: "/home", label: "Home", icon: <HomeIcon /> },
  { to: "/menu", label: "Items", icon: <ListIcon /> },
  { to: "/preview", label: "Preview", icon: <EyeIcon /> },
  { to: "/themes", label: "Themes", icon: <PaletteIcon /> },
  { to: "/settings", label: "Settings", icon: <SettingsIcon /> },
];

const COMMANDS: Command[] = [
  ...NAV.map(({ to, label }) => ({ to, label: `Go to ${label}` })),
  { to: "/menu", label: "Add or edit items" },
  { to: "/themes/studio", label: "Open theme studio" },
  { to: "/share", label: "Print & share your menu" },
];

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<ThemeMode>(getStoredMode);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );

  useEffect(() => {
    applyMode(mode);
  }, [mode]);

  useEffect(() => {
    applyAccent(readProfile().accent);
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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
        className="flex flex-col gap-3 border-b border-line bg-surface p-4 print:hidden md:w-16 md:flex-none md:gap-6 md:border-r md:border-b-0 md:px-2 md:py-5 lg:w-62 lg:px-4"
      >
        <NavLink
          className="flex items-center gap-2.5 px-2 py-1 md:justify-center lg:justify-start"
          to="/home"
        >
          <span
            aria-hidden="true"
            className="inline-flex size-9 flex-none items-center justify-center rounded-md bg-accent font-display text-lg font-extrabold text-on-accent"
          >
            M
          </span>
          <span className="font-display text-[15px] font-bold md:sr-only lg:not-sr-only">
            The Menu
          </span>
        </NavLink>
        <div className="flex flex-wrap gap-1 md:flex-col md:gap-0.5">
          {NAV.map((entry) => (
            <NavLink
              aria-label={entry.label}
              className={navClass}
              key={entry.to}
              to={entry.to}
            >
              {entry.icon}
              <span className="md:sr-only lg:not-sr-only">{entry.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        {!online ? (
          <div className="px-4 pt-3 md:px-8">
            <Alert title="You’re offline" tone="warning">
              Changes can’t be saved until your connection is back.
            </Alert>
          </div>
        ) : null}
        <header className="flex items-center justify-end gap-3 border-b border-line px-4 py-3 print:hidden md:px-8">
          <button
            aria-label="Open command palette"
            className="btn-icon"
            onClick={() => setPaletteOpen(true)}
            title="Quick navigation (⌘K)"
            type="button"
          >
            <SearchIcon />
          </button>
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

      <CommandPalette
        commands={COMMANDS}
        onClose={() => setPaletteOpen(false)}
        open={paletteOpen}
      />
    </div>
  );
}
