import { Link } from "react-router-dom";
import { useAuth } from "../auth";

export default function NotFound() {
  const { user, loading } = useAuth();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas px-6 text-center text-ink">
      <p className="font-display text-display font-extrabold text-accent">404</p>
      <h1 className="font-display text-h2 font-bold">
        We can’t find that page
      </h1>
      <p className="max-w-90 text-muted">
        The link may be old or mistyped. Nothing on your menu has changed.
      </p>
      {/* Hidden while the session restores, so it never flashes the wrong target. */}
      {!loading && (
        <Link className="btn w-auto" to={user ? "/home" : "/login"}>
          {user ? "Back to Home" : "Back to log in"}
        </Link>
      )}
    </main>
  );
}
