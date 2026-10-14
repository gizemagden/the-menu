import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { menuApi } from "../api";
import { useAuth } from "../auth";
import { ErrorBanner } from "../components/ErrorBanner";
import type { MenuItem } from "../types";

export default function Home() {
  const { user } = useAuth();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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

  const types = new Set(items.map((item) => item.type)).size;
  const preview = items.slice(0, 4);

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <p className="text-sm font-medium uppercase tracking-wide text-amber-800">
        Dashboard
      </p>
      <h1 className="mt-2 text-3xl font-semibold text-stone-900">
        Welcome back, {user?.username}
      </h1>
      <p className="mt-2 max-w-2xl text-stone-600">
        This is your The Menu workspace. Review what is live, then jump into
        the editor to add, update, or remove items.
      </p>

      <div className="mt-8">
        <ErrorBanner message={error} />
      </div>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Items on the menu" value={loading ? "…" : String(items.length)} />
        <Stat label="Categories" value={loading ? "…" : String(types)} />
        <Stat label="Workspace" value={user?.email ?? "—"} />
      </section>

      <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">The Menu</h2>
            <p className="mt-1 text-sm text-stone-600">
              Create items, edit descriptions and prices, or take items off the
              list.
            </p>
          </div>
          <Link className="btn w-auto px-5 text-center" to="/menu">
            Open menu builder
          </Link>
        </div>

        <ul className="mt-6 divide-y divide-stone-100 rounded-xl border border-stone-200">
          {loading ? (
            <li className="px-4 py-6 text-sm text-stone-500">Loading menu…</li>
          ) : preview.length === 0 ? (
            <li className="px-4 py-6 text-sm text-stone-500">
              No items yet. Open the menu builder to add your first item.
            </li>
          ) : (
            preview.map((item) => (
              <li className="px-4 py-4" key={item._id}>
                <p className="font-medium capitalize">{item.name}</p>
                <p className="text-sm text-stone-600">{item.description}</p>
                <p className="mt-1 text-xs uppercase tracking-wide text-stone-500">
                  {item.type} · {item.price}
                </p>
              </li>
            ))
          )}
        </ul>
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-2 truncate text-2xl font-semibold text-stone-900">
        {value}
      </p>
    </div>
  );
}
