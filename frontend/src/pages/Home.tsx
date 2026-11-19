import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { menuApi } from "../api";
import { useAuth } from "../auth";
import { Badge } from "../components/Badge";
import { ErrorBanner } from "../components/ErrorBanner";
import { EyeIcon, PlusIcon } from "../components/icons";
import { formatPrice } from "../price";
import { readProfile } from "../profile";
import type { MenuItem } from "../types";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-5 shadow-sm">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1.5 truncate font-display text-2xl font-bold tabular-nums">
        {value}
      </p>
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const profile = readProfile();

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const list = await menuApi.list();
        if (!cancelled) setItems(list);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load your menu yet.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!profile.onboarded) return <Navigate replace to="/onboarding" />;

  const categories = new Set(items.map((item) => item.type)).size;
  const recent = [...items]
    .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""))
    .slice(0, 5);

  return (
    <main className="mx-auto flex w-full max-w-295 flex-col gap-6 px-4 py-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="font-display text-4xl leading-[1.08] font-extrabold tracking-[-0.025em] md:text-[40px]">
            Welcome back, {user?.username}
          </h1>
          <p className="text-muted">
            {profile.businessName
              ? `${profile.businessName} · here’s what’s live.`
              : "Here’s what’s live on your menu."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="btn-secondary" to="/preview">
            <EyeIcon size={18} />
            Preview menu
          </Link>
          <Link className="btn w-auto" to="/menu">
            <PlusIcon />
            Manage items
          </Link>
        </div>
      </div>

      <ErrorBanner message={error} />

      <section
        aria-label="Summary"
        className="grid gap-4 sm:grid-cols-2"
      >
        <Stat
          label="Items on the menu"
          value={loading ? "…" : String(items.length)}
        />
        <Stat label="Categories" value={loading ? "…" : String(categories)} />
      </section>

      <section className="rounded-lg border border-line bg-surface p-5 shadow-sm md:p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-h3 font-bold">Recently updated</h2>
          <Link
            className="text-sm font-semibold text-accent-text hover:underline"
            to="/menu"
          >
            See all
          </Link>
        </div>

        <ul className="m-0 mt-4 list-none divide-y divide-line p-0">
          {loading ? (
            <li className="py-6 text-sm text-muted" role="status">
              Loading your menu…
            </li>
          ) : recent.length === 0 ? (
            <li className="flex flex-col items-start gap-3 py-6">
              <p className="text-[15px] text-muted">
                No items yet. Add your first one to get started.
              </p>
              <Link className="btn w-auto" to="/menu">
                <PlusIcon />
                Add your first item
              </Link>
            </li>
          ) : (
            recent.map((item) => (
              <li
                className="flex items-start justify-between gap-4 py-3.5"
                key={item._id}
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="line-clamp-1 font-semibold wrap-anywhere">
                    {item.name}
                  </p>
                  <p className="line-clamp-1 text-sm text-muted">
                    {item.description}
                  </p>
                </div>
                <div className="flex flex-none flex-col items-end gap-1">
                  <span className="font-display font-bold tabular-nums">
                    {formatPrice(item.price)}
                  </span>
                  <Badge>{item.type}</Badge>
                </div>
              </li>
            ))
          )}
        </ul>
      </section>
    </main>
  );
}
